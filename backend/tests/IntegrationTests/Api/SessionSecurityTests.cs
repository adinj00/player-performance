using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using PlayerPerformance.Domain.Staff;

namespace PlayerPerformance.IntegrationTests.Api;

// Feature 2 regression coverage for how password changes, lockout and disabling affect live sessions.
// Each test owns its host so users and login rate limit counts are not shared.
public sealed class SessionSecurityTests
{
    private const string Temporary = "Temporary!Pass123";
    private const string Replacement = "Replacement!Pass123";
    private const string Incorrect = "Incorrect!Pass123";

    [Fact]
    public async Task PasswordChange_ShouldEndOtherSessionsAndKeepTheChangingSession()
    {
        const string email = "two-sessions@example.com";
        await using var factory = new IdentityTestApplicationFactory();
        await factory.CreateUserAsync(email, Temporary, requiresPasswordChange: true);
        using var other = CreateClient(factory);
        using var owner = CreateClient(factory);
        await AssertLoginAsync(other, email, Temporary, HttpStatusCode.OK);
        await AssertLoginAsync(owner, email, Temporary, HttpStatusCode.OK);

        using var change = await ChangePasswordAsync(owner, Temporary, Replacement);
        Assert.Equal(HttpStatusCode.OK, change.StatusCode);

        using var otherRead = await other.GetAsync("/_test/protected");
        Assert.Equal(HttpStatusCode.Unauthorized, otherRead.StatusCode);
        Assert.False(await IsAuthenticatedAsync(other));
        using var ownerRead = await owner.GetAsync("/_test/protected");
        Assert.Equal(HttpStatusCode.NoContent, ownerRead.StatusCode);
        // Checking the security stamp must not reissue the cookie on every request.
        Assert.False(ownerRead.Headers.Contains("Set-Cookie"));
        Assert.True(await IsAuthenticatedAsync(owner));
    }

    [Fact]
    public async Task RequiredPasswordChange_ShouldRejectTheCurrentPasswordAsTheNewOne()
    {
        const string email = "same-password@example.com";
        await using var factory = new IdentityTestApplicationFactory();
        await factory.CreateUserAsync(email, Temporary, requiresPasswordChange: true);
        using var client = CreateClient(factory);
        await AssertLoginAsync(client, email, Temporary, HttpStatusCode.OK);

        using var change = await ChangePasswordAsync(client, Temporary, Temporary);

        Assert.Equal(HttpStatusCode.UnprocessableEntity, change.StatusCode);
        var problem = await change.Content.ReadFromJsonAsync<ProblemDetails>();
        Assert.Equal("password_unchanged", problem!.Extensions["code"]?.ToString());
        using var blocked = await client.GetAsync("/_test/protected");
        Assert.Equal(HttpStatusCode.Forbidden, blocked.StatusCode);
        using var accepted = await ChangePasswordAsync(client, Temporary, Replacement);
        Assert.Equal(HttpStatusCode.OK, accepted.StatusCode);
    }

    [Fact]
    public async Task FailedLoginLockout_ShouldBlockNewSignInsAndKeepExistingSessions()
    {
        const string email = "lockout-session@example.com";
        await using var factory = new IdentityTestApplicationFactory();
        var user = await factory.CreateUserAsync(email, Temporary);
        await factory.CreateAccessProfileAsync(user.Id, StaffRole.ADMIN);
        using var signedIn = CreateClient(factory);
        using var anonymous = CreateClient(factory);
        await AssertLoginAsync(signedIn, email, Temporary, HttpStatusCode.OK);

        await LockOutAsync(anonymous, email);

        // An administrator read runs the staff access check, not only the cookie check.
        using var read = await signedIn.GetAsync("/api/users");
        Assert.Equal(HttpStatusCode.OK, read.StatusCode);
        Assert.True(await IsAuthenticatedAsync(signedIn));
        using var readAfterSessionCheck = await signedIn.GetAsync("/api/users");
        Assert.Equal(HttpStatusCode.OK, readAfterSessionCheck.StatusCode);
        await AssertLoginAsync(anonymous, email, Temporary, HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task FailedLoginLockout_ShouldNotBlockARequiredPasswordChangeInAnExistingSession()
    {
        const string email = "lockout-change@example.com";
        await using var factory = new IdentityTestApplicationFactory();
        await factory.CreateUserAsync(email, Temporary, requiresPasswordChange: true);
        using var signedIn = CreateClient(factory);
        using var anonymous = CreateClient(factory);
        await AssertLoginAsync(signedIn, email, Temporary, HttpStatusCode.OK);
        await LockOutAsync(anonymous, email);

        using var change = await ChangePasswordAsync(signedIn, Temporary, Replacement);

        Assert.Equal(HttpStatusCode.OK, change.StatusCode);
        using var read = await signedIn.GetAsync("/_test/protected");
        Assert.Equal(HttpStatusCode.NoContent, read.StatusCode);
        await AssertLoginAsync(anonymous, email, Replacement, HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task DisabledAccount_ShouldLoseItsSessionAndNotRegainItAfterReactivation()
    {
        const string adminEmail = "disabling-admin@example.com";
        const string email = "disabled-session@example.com";
        await using var factory = new IdentityTestApplicationFactory();
        var admin = await factory.CreateUserAsync(adminEmail, Temporary);
        await factory.CreateAccessProfileAsync(admin.Id, StaffRole.ADMIN);
        var user = await factory.CreateUserAsync(email, Temporary);
        await factory.CreateAccessProfileAsync(user.Id, StaffRole.DATA_OPERATOR);
        using var adminClient = CreateClient(factory);
        using var client = CreateClient(factory);
        await AssertLoginAsync(adminClient, adminEmail, Temporary, HttpStatusCode.OK);
        await AssertLoginAsync(client, email, Temporary, HttpStatusCode.OK);

        using var disable = await PostAsync(adminClient, $"/api/users/{user.Id}/disable", new { });
        Assert.Equal(HttpStatusCode.OK, disable.StatusCode);
        using var disabledRead = await client.GetAsync("/_test/protected");
        Assert.Equal(HttpStatusCode.Unauthorized, disabledRead.StatusCode);

        using var reactivate = await PostAsync(adminClient, $"/api/users/{user.Id}/reactivate", new { });
        Assert.Equal(HttpStatusCode.OK, reactivate.StatusCode);
        using var reactivatedRead = await client.GetAsync("/_test/protected");
        Assert.Equal(HttpStatusCode.Unauthorized, reactivatedRead.StatusCode);
        Assert.False(await IsAuthenticatedAsync(client));
    }

    [Fact]
    public async Task CsrfToken_ShouldNameAndOnlyServeTheAccountItWasIssuedFor()
    {
        const string firstEmail = "token-owner@example.com";
        const string secondEmail = "next-owner@example.com";
        await using var factory = new IdentityTestApplicationFactory();
        var first = await factory.CreateUserAsync(firstEmail, Temporary, requiresPasswordChange: true);
        var second = await factory.CreateUserAsync(secondEmail, Temporary, requiresPasswordChange: true);
        using var client = CreateClient(factory);

        Assert.Null((await GetCsrfAsync(client)).UserId);
        await AssertLoginAsync(client, firstEmail, Temporary, HttpStatusCode.OK);
        var issuedToFirst = await GetCsrfAsync(client);
        Assert.Equal(first.Id.ToString(), issuedToFirst.UserId);
        // The client compares these as text, so both endpoints must write the id the same way.
        using var session = await client.GetAsync("/api/auth/session");
        using var sessionBody = await JsonDocument.ParseAsync(await session.Content.ReadAsStreamAsync());
        Assert.Equal(
            sessionBody.RootElement.GetProperty("user").GetProperty("id").GetString(),
            issuedToFirst.UserId);

        // Same browser, so the cookie now belongs to the second account.
        await AssertLoginAsync(client, secondEmail, Temporary, HttpStatusCode.OK);
        Assert.Equal(second.Id.ToString(), (await GetCsrfAsync(client)).UserId);
        using var request = new HttpRequestMessage(HttpMethod.Post, "/api/auth/change-password")
        {
            Content = JsonContent.Create(new
            {
                currentPassword = Temporary,
                newPassword = Replacement,
                confirmPassword = Replacement
            })
        };
        request.Headers.Add("X-CSRF-TOKEN", issuedToFirst.Token);
        using var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<ProblemDetails>();
        Assert.Equal("Invalid CSRF token", problem!.Title);
    }

    private static HttpClient CreateClient(TestApplicationFactory factory) =>
        factory.CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri("https://localhost") });

    private static async Task AssertLoginAsync(HttpClient client, string email, string password, HttpStatusCode expected)
    {
        using var response = await PostAsync(client, "/api/auth/login", new { email, password });
        Assert.Equal(expected, response.StatusCode);
    }

    private static async Task LockOutAsync(HttpClient client, string email)
    {
        for (var attempt = 1; attempt <= 5; attempt++)
        {
            await AssertLoginAsync(
                client,
                email,
                Incorrect,
                attempt < 5 ? HttpStatusCode.Unauthorized : HttpStatusCode.Forbidden);
        }
    }

    private static Task<HttpResponseMessage> ChangePasswordAsync(HttpClient client, string current, string next) =>
        PostAsync(client, "/api/auth/change-password", new
        {
            currentPassword = current,
            newPassword = next,
            confirmPassword = next
        });

    private static async Task<HttpResponseMessage> PostAsync(HttpClient client, string path, object body)
    {
        using var csrf = await client.GetAsync("/api/auth/csrf");
        csrf.EnsureSuccessStatusCode();
        using var payload = await JsonDocument.ParseAsync(await csrf.Content.ReadAsStreamAsync());
        using var request = new HttpRequestMessage(HttpMethod.Post, path) { Content = JsonContent.Create(body) };
        request.Headers.Add("X-CSRF-TOKEN", payload.RootElement.GetProperty("requestToken").GetString());
        return await client.SendAsync(request);
    }

    private static async Task<(string? Token, string? UserId)> GetCsrfAsync(HttpClient client)
    {
        using var response = await client.GetAsync("/api/auth/csrf");
        response.EnsureSuccessStatusCode();
        using var payload = await JsonDocument.ParseAsync(await response.Content.ReadAsStreamAsync());
        return (
            payload.RootElement.GetProperty("requestToken").GetString(),
            payload.RootElement.GetProperty("userId").GetString());
    }

    private static async Task<bool> IsAuthenticatedAsync(HttpClient client)
    {
        using var response = await client.GetAsync("/api/auth/session");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        using var payload = await JsonDocument.ParseAsync(await response.Content.ReadAsStreamAsync());
        return payload.RootElement.GetProperty("isAuthenticated").GetBoolean();
    }
}
