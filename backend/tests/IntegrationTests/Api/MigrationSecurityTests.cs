using System.Collections.Concurrent;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using PlayerPerformance.Api.ErrorHandling;
using PlayerPerformance.Domain.Staff;

namespace PlayerPerformance.IntegrationTests.Api;

public sealed class MigrationSecurityTests
{
    [Fact]
    public async Task CookieDenialsAndLogout_PreserveExactProblemDetailsWithoutRedirects()
    {
        await using var factory = new IdentityTestApplicationFactory();
        using var client = factory.CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri("https://localhost") });
        var user = await factory.CreateUserAsync("migration-security@example.test", "Synthetic!Password123");
        await factory.CreateAccessProfileAsync(user.Id, StaffRole.VIEWER);
        var route = $"/api/matches/{Guid.NewGuid()}";
        await AssertDenial(await client.GetAsync(route), HttpStatusCode.Unauthorized);
        async Task<HttpResponseMessage> Post(string path, object? body)
        {
            var token = await client.GetFromJsonAsync<JsonElement>("/api/auth/csrf");
            using var request = new HttpRequestMessage(HttpMethod.Post, path) { Content = body is null ? null : JsonContent.Create(body) };
            request.Headers.Add("X-CSRF-TOKEN", token.GetProperty("requestToken").GetString());
            return await client.SendAsync(request);
        }
        using var login = await Post("/api/auth/login", new { email = user.Email, password = "Synthetic!Password123" });
        Assert.Equal(HttpStatusCode.OK, login.StatusCode);
        await AssertDenial(await client.GetAsync("/api/users"), HttpStatusCode.Forbidden);
        var cookie = Assert.Single(login.Headers.GetValues("Set-Cookie"), value => value.StartsWith("player-performance.auth="));
        var encoded = cookie.Split(';')[0].Split('=', 2)[1];
        var options = factory.Services.GetRequiredService<IOptionsMonitor<CookieAuthenticationOptions>>().Get(IdentityConstants.ApplicationScheme);
        var ticket = options.TicketDataFormat.Unprotect(encoded)!;
        Assert.NotNull(ticket);
        ticket.Properties.IssuedUtc = DateTimeOffset.UtcNow.AddHours(-10);
        ticket.Properties.ExpiresUtc = DateTimeOffset.UtcNow.AddHours(-2);
        using var expiredClient = factory.CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri("https://localhost"), HandleCookies = false });
        expiredClient.DefaultRequestHeaders.Add("Cookie", "player-performance.auth=" + options.TicketDataFormat.Protect(ticket));
        await AssertDenial(await expiredClient.GetAsync(route), HttpStatusCode.Unauthorized);
        using var logout = await Post("/api/auth/logout", null);
        Assert.Equal(HttpStatusCode.NoContent, logout.StatusCode);
        Assert.Contains(logout.Headers.GetValues("Set-Cookie"), value => value.StartsWith("player-performance.auth=;") && value.Contains("expires=", StringComparison.OrdinalIgnoreCase));
        await AssertDenial(await client.GetAsync(route), HttpStatusCode.Unauthorized);
    }

    private static async Task AssertDenial(HttpResponseMessage response, HttpStatusCode status)
    {
        using (response)
        {
            Assert.Equal(status, response.StatusCode);
            Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
            Assert.Null(response.Headers.Location);
            var problem = await response.Content.ReadFromJsonAsync<JsonElement>();
            Assert.Equal((int)status, problem.GetProperty("status").GetInt32());
            Assert.Equal(status == HttpStatusCode.Unauthorized ? "Unauthorized" : "Forbidden", problem.GetProperty("title").GetString());
            Assert.Equal(status == HttpStatusCode.Unauthorized ? "Authentication is required to access this resource." : "You do not have permission to access this resource.", problem.GetProperty("detail").GetString());
            Assert.False(string.IsNullOrWhiteSpace(problem.GetProperty("traceId").GetString()));
        }
    }

    [Fact]
    public async Task HandledFailure_StillEmitsExplicitCorrelatedLogAndSafeProblem()
    {
        var logs = new CapturedLogs();
        var builder = WebApplication.CreateBuilder();
        builder.WebHost.UseTestServer();
        builder.Logging.ClearProviders();
        builder.Logging.AddProvider(logs);
        builder.Services.AddApiProblemDetails();
        await using var app = builder.Build();
        app.UseApiExceptionHandling();
        app.Run(_ => Task.FromException(new InvalidOperationException("synthetic-private-value")));
        await app.StartAsync();
        using var client = app.GetTestClient();
        using var response = await client.GetAsync("/failure");
        Assert.Equal(HttpStatusCode.InternalServerError, response.StatusCode);
        var body = await response.Content.ReadAsStringAsync();
        using var json = JsonDocument.Parse(body);
        var trace = json.RootElement.GetProperty("traceId").GetString();
        Assert.False(string.IsNullOrWhiteSpace(trace));
        Assert.DoesNotContain("synthetic-private-value", body);
        Assert.DoesNotContain("InvalidOperationException", body);
        Assert.Contains(logs.Entries, entry => entry.Category == "PlayerPerformance.Api.ErrorHandling" && entry.Level == LogLevel.Error && entry.Message.Contains(trace!, StringComparison.Ordinal));
    }

    private sealed class CapturedLogs : ILoggerProvider
    {
        public ConcurrentBag<(string Category, LogLevel Level, string Message)> Entries { get; } = [];
        public ILogger CreateLogger(string categoryName) => new CapturedLogger(categoryName, Entries);
        public void Dispose() { }
        private sealed class CapturedLogger(string category, ConcurrentBag<(string Category, LogLevel Level, string Message)> entries) : ILogger
        {
            public IDisposable? BeginScope<TState>(TState state) where TState : notnull => null;
            public bool IsEnabled(LogLevel logLevel) => true;
            public void Log<TState>(LogLevel logLevel, EventId eventId, TState state, Exception? exception, Func<TState, Exception?, string> formatter) => entries.Add((category, logLevel, formatter(state, exception)));
        }
    }
}
