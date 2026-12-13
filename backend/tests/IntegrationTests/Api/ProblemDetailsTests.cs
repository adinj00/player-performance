using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;

namespace PlayerPerformance.IntegrationTests.Api;

// Spec 0003 AC-5: the real HTTP pipeline returns safe, traceable failures.
public sealed class ProblemDetailsTests(TestApplicationFactory factory) : IClassFixture<TestApplicationFactory>
{
    [Theory]
    [InlineData("{\"password\":\"synthetic-private-value\"", "application/json", HttpStatusCode.BadRequest, "Bad request")]
    [InlineData("{\"email\":123,\"password\":\"synthetic-private-value\"}", "application/json", HttpStatusCode.BadRequest, "Bad request")]
    [InlineData("", "application/json", HttpStatusCode.BadRequest, "Bad request")]
    [InlineData("null", "application/json", HttpStatusCode.BadRequest, "Bad request")]
    [InlineData("synthetic-private-value", "text/plain", HttpStatusCode.UnsupportedMediaType, "Unsupported media type")]
    public async Task LoginRejectsUnreadableBodiesWithSafeProblemDetails(
        string body, string contentType, HttpStatusCode status, string title)
    {
        using var client = CreateClient();
        using var response = await PostLoginAsync(client, body, contentType);

        await AssertSafeProblemAsync(response, status, title);
    }

    [Fact]
    public async Task LoginReturnsSafeProblemDetailsWhenIdentityCannotReachPostgres()
    {
        using var client = CreateClient();
        using var response = await PostLoginAsync(client,
            """{"email":"person@example.test","password":"synthetic-private-value"}""", "application/json");

        await AssertSafeProblemAsync(response, HttpStatusCode.InternalServerError, "Unexpected server error");
    }

    [Fact]
    public async Task LoginUsingGetReturnsMethodNotAllowedAndPreservesAllowHeader()
    {
        using var client = CreateClient();
        using var response = await client.GetAsync("/api/auth/login");

        await AssertSafeProblemAsync(response, HttpStatusCode.MethodNotAllowed, "Method not allowed");
        Assert.Contains("POST", response.Content.Headers.Allow);
    }

    private HttpClient CreateClient() => factory.CreateClient(new WebApplicationFactoryClientOptions
    {
        BaseAddress = new Uri("https://localhost")
    });

    private static async Task<HttpResponseMessage> PostLoginAsync(HttpClient client, string body, string contentType)
    {
        using var csrf = await client.GetAsync("/api/auth/csrf");
        csrf.EnsureSuccessStatusCode();
        using var payload = JsonDocument.Parse(await csrf.Content.ReadAsStringAsync());
        using var request = new HttpRequestMessage(HttpMethod.Post, "/api/auth/login")
        {
            Content = new StringContent(body, System.Text.Encoding.UTF8, contentType)
        };
        request.Headers.Add("X-CSRF-TOKEN", payload.RootElement.GetProperty("requestToken").GetString());
        return await client.SendAsync(request);
    }

    private static async Task AssertSafeProblemAsync(HttpResponseMessage response, HttpStatusCode status, string title)
    {
        Assert.Equal(status, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        var body = await response.Content.ReadAsStringAsync();
        using var document = JsonDocument.Parse(body);
        var problem = document.RootElement;
        Assert.Equal((int)status, problem.GetProperty("status").GetInt32());
        Assert.Equal(title, problem.GetProperty("title").GetString());
        Assert.False(string.IsNullOrWhiteSpace(problem.GetProperty("traceId").GetString()));
        Assert.False(problem.TryGetProperty("detail", out _));
        Assert.DoesNotContain("synthetic-private-value", body, StringComparison.Ordinal);
        Assert.DoesNotContain("player_performance_tests", body, StringComparison.Ordinal);
        Assert.DoesNotContain("Npgsql", body, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("stackTrace", body, StringComparison.OrdinalIgnoreCase);
    }
}
