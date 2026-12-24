using System.Text.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using PlayerPerformance.Application.Auth;
using PlayerPerformance.Infrastructure.Identity;

namespace PlayerPerformance.IntegrationTests.Api;

public sealed class StaffSessionEndpointsTests : IDisposable
{
    private const string Password = "Temporary!Pass123";
    private const string AuthCookie = "player-performance.auth";
    private const string BrowserPrefix = "player-performance.browser.";
    private const string Ana = "ana-session@example.test";
    private const string Boris = "boris-session@example.test";
    private static readonly Uri Origin = new("https://localhost");
    private readonly ManualTimeProvider clock = new();
    private readonly SessionTestApplicationFactory host;
    private readonly HttpClient http;

    public StaffSessionEndpointsTests()
    {
        host = new SessionTestApplicationFactory(clock);
        http = host.CreateClient(new WebApplicationFactoryClientOptions
        {
            BaseAddress = Origin,
            HandleCookies = false,
            AllowAutoRedirect = false
        });
    }

    private InMemoryStaffSessionStore Store => host.Services.GetRequiredService<InMemoryStaffSessionStore>();
    private ISecureDataFormat<AuthenticationTicket> TicketFormat => host.Services
        .GetRequiredService<IOptionsMonitor<CookieAuthenticationOptions>>().Get("Identity.Application").TicketDataFormat;

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task LateRenewalIsRefusedAfterLogoutOrReplacement(bool logoutFirst)
    {
        await host.CreateUserAsync(Ana, Password);
        await host.CreateUserAsync(Boris, Password);
        var browser = new CookieContainer();
        await SignInAsync(browser, Ana);
        clock.Advance(TimeSpan.FromHours(5));
        using var renewal = await SendAsync(HttpMethod.Get, "/_test/protected", browser, applyCookies: false);
        var lateCookie = AuthCookieValue(renewal);

        if (logoutFirst)
        {
            using var logout = await PostAsync(browser, "logout");
            Assert.Equal(HttpStatusCode.NoContent, logout.StatusCode);
            await AssertSignedOutAsync(browser, lateCookie);
        }

        await SignInAsync(browser, Boris);
        await AssertSignedOutAsync(browser, lateCookie);

        // Even a refused cookie that triggers a sliding refresh stays refused afterwards.
        clock.Advance(TimeSpan.FromHours(5));
        SetAuthCookie(browser, lateCookie);
        using var rejected = await SendAsync(HttpMethod.Get, "/_test/protected", browser);
        Assert.Equal(HttpStatusCode.Unauthorized, rejected.StatusCode);
        Assert.Equal(SessionId(lateCookie), SessionId(AuthCookieValue(rejected)));
        await AssertSignedOutAsync(browser, AuthCookieValue(rejected));
    }

    [Fact]
    public async Task RenewalExtendsOnlyThisDeviceAndServerExpiryWinsOverTicketExpiry()
    {
        await host.CreateUserAsync(Ana, Password);
        var first = new CookieContainer();
        var second = new CookieContainer();
        await SignInAsync(first, Ana);
        await SignInAsync(second, Ana);
        var id = SessionId(first);
        var originalExpiry = Store.Get(id).ExpiresUtc;
        clock.Advance(TimeSpan.FromHours(5));

        using var renewed = await SendAsync(HttpMethod.Get, "/_test/protected", first);
        Assert.Equal(HttpStatusCode.NoContent, renewed.StatusCode);
        var renewedTicket = TicketFormat.Unprotect(AuthCookieValue(renewed))!;
        Assert.Equal(id, SessionId(first));
        Assert.Equal(originalExpiry.AddHours(5), Store.Get(id).ExpiresUtc);
        Assert.Equal(Store.Get(id).ExpiresUtc, renewedTicket.Properties.ExpiresUtc);

        clock.Advance(TimeSpan.FromHours(4));
        using var stillProtected = await SendAsync(HttpMethod.Get, "/_test/protected", first);
        Assert.Equal(HttpStatusCode.NoContent, stillProtected.StatusCode);
        using var secondExpired = await SendAsync(HttpMethod.Get, "/_test/protected", second);
        Assert.Equal(HttpStatusCode.Unauthorized, secondExpired.StatusCode);

        var expiry = Store.Get(id).ExpiresUtc;
        clock.Advance(expiry - clock.GetUtcNow());
        var renewedAgain = TicketFormat.Unprotect(first.GetCookies(Origin)[AuthCookie]!.Value)!;
        renewedAgain.Properties.ExpiresUtc = expiry.AddHours(1);
        await AssertSignedOutAsync(first, TicketFormat.Protect(renewedAgain));
    }

    [Fact]
    public async Task LogoutEndsOnlyTheAcceptedRecordAndKeepsTheCookieIfTheStoreFails()
    {
        await host.CreateUserAsync(Ana, Password, requiresPasswordChange: true);
        var first = new CookieContainer();
        var other = new CookieContainer();
        var sessionKey = await SignInAsync(first, Ana);
        var otherKey = await SignInAsync(other, Ana);
        Assert.NotEqual(sessionKey, otherKey);
        clock.Advance(TimeSpan.FromHours(5));
        var csrf = await CsrfAsync(first);
        var cookie = first.GetCookies(Origin)[AuthCookie]!.Value;
        Store.FailEnd = true;
        using var failure = await SendAsync(HttpMethod.Post, "/api/auth/logout", first, token: csrf);
        Assert.Equal(HttpStatusCode.InternalServerError, failure.StatusCode);
        Assert.False(failure.Headers.Contains("Set-Cookie"));
        Assert.Equal(cookie, first.GetCookies(Origin)[AuthCookie]!.Value);
        Assert.Equal(sessionKey, await ReadSessionKeyAsync(first));

        Store.FailEnd = false;
        using var logout = await PostAsync(first, "logout");
        Assert.Equal(HttpStatusCode.NoContent, logout.StatusCode);
        Assert.Equal(otherKey, await ReadSessionKeyAsync(other));
        SetAuthCookie(first, cookie);
        using var rejectedLogout = await SendAsync(HttpMethod.Post, "/api/auth/logout", first, token: csrf);
        Assert.Equal(HttpStatusCode.Unauthorized, rejectedLogout.StatusCode);
    }

    [Fact]
    public async Task OldAndMissingRecordsAreRefusedAndCsrfCannotCrossSessionsOfTheSameUser()
    {
        await host.CreateUserAsync(Ana, Password);
        var browser = new CookieContainer();
        var firstKey = await SignInAsync(browser, Ana);
        var firstCookie = browser.GetCookies(Origin)[AuthCookie]!.Value;
        var oldToken = await CsrfAsync(browser);
        clock.Advance(TimeSpan.FromSeconds(1));
        var secondKey = await SignInAsync(browser, Ana);
        Assert.NotEqual(firstKey, secondKey);
        using var rejected = await SendAsync(HttpMethod.Post, "/api/auth/logout", browser, token: oldToken);
        Assert.Equal(HttpStatusCode.BadRequest, rejected.StatusCode);
        Assert.Equal(secondKey, await ReadSessionKeyAsync(browser));

        Store.Remove(SessionId(browser));
        await AssertSignedOutAsync(browser, browser.GetCookies(Origin)[AuthCookie]!.Value);

        var legacy = TicketFormat.Unprotect(firstCookie)!;
        legacy.Properties.Items.Remove("staff_session_id");
        await AssertSignedOutAsync(browser, TicketFormat.Protect(legacy));
    }

    [Fact]
    public async Task PasswordChangeKeepsItsSessionKeyAndExpiryEvenWhenItsReplyArrivesAfterReplacement()
    {
        await host.CreateUserAsync(Ana, Password, requiresPasswordChange: true);
        await host.CreateUserAsync(Boris, Password);
        var browser = new CookieContainer();
        var key = await SignInAsync(browser, Ana);
        var id = SessionId(browser);
        var expiresUtc = Store.Get(id).ExpiresUtc;
        using var change = await SendAsync(HttpMethod.Post, "/api/auth/change-password", browser,
            new { currentPassword = Password, newPassword = "Replacement!Pass123", confirmPassword = "Replacement!Pass123" },
            await CsrfAsync(browser), applyCookies: false);
        Assert.Equal(HttpStatusCode.OK, change.StatusCode);
        Assert.Equal(key, (await change.Content.ReadFromJsonAsync<SessionResponse>())!.SessionKey);
        var changedCookie = AuthCookieValue(change);
        Assert.Equal(id, SessionId(changedCookie));
        Assert.Equal(expiresUtc, TicketFormat.Unprotect(changedCookie)!.Properties.ExpiresUtc);
        Assert.Equal(expiresUtc, Store.Get(id).ExpiresUtc);

        // The original cookie has an outdated stamp, but the replacement must still end its row.
        clock.Advance(TimeSpan.FromSeconds(1));
        await SignInAsync(browser, Boris);
        await AssertSignedOutAsync(browser, changedCookie);
    }

    [Fact]
    public async Task OlderOverlappingOrOverAgeSignInsReturnConflictWithoutSettingCookies()
    {
        var ana = await host.CreateUserAsync(Ana, Password);
        await host.CreateUserAsync(Boris, Password);
        var browser = new CookieContainer();
        var token = await CsrfAsync(browser);

        foreach (var letLaterSignInWin in new[] { true, false })
        {
            var entered = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
            var release = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
            Store.BeforeCreateAsync = session =>
            {
                if (session.UserId != ana.Id)
                    return Task.CompletedTask;
                entered.SetResult();
                return release.Task.WaitAsync(TimeSpan.FromSeconds(15));
            };

            var earlier = SendAsync(HttpMethod.Post, "/api/auth/login", browser, new { email = Ana, password = Password }, token);
            await entered.Task.WaitAsync(TimeSpan.FromSeconds(15));
            try
            {
                if (letLaterSignInWin)
                {
                    // Both requests read the same wall time, and the later receipt still wins.
                    await SignInAsync(browser, Boris);
                    clock.Advance(TimeSpan.FromSeconds(1));
                    using var logout = await PostAsync(browser, "logout");
                    Assert.Equal(HttpStatusCode.NoContent, logout.StatusCode);
                }
                else
                {
                    clock.Advance(TimeSpan.FromMinutes(5) + TimeSpan.FromSeconds(1));
                }
            }
            finally
            {
                release.SetResult();
            }

            using var refused = await earlier;
            await AssertCodeAsync(refused, HttpStatusCode.Conflict, "sign_in_superseded");
            Assert.False(refused.Headers.Contains("Set-Cookie"));
        }
    }

    [Fact]
    public async Task MissingOrExcessBrowserIdsDoNotCountAsFailedPasswordsAndCleanupFailureIsBestEffort()
    {
        var user = await host.CreateUserAsync(Ana, Password);
        var first = new CookieContainer();
        var token = await CsrfAsync(first);
        first.GetCookies(Origin).Cast<Cookie>().Single(cookie => cookie.Name.StartsWith(BrowserPrefix)).Expired = true;
        using var missing = await SendAsync(HttpMethod.Post, "/api/auth/login", first,
            new { email = Ana, password = "Incorrect-password" }, token);
        await AssertCodeAsync(missing, HttpStatusCode.BadRequest, "browser_unrecognized");

        for (var i = 0; i < 17; i++)
        {
            first.Add(Origin, new Cookie($"{BrowserPrefix}{Guid.NewGuid():D}", "1", "/"));
        }
        using var excess = await SendAsync(HttpMethod.Post, "/api/auth/login", first,
            new { email = Ana, password = "Incorrect-password" }, token);
        await AssertCodeAsync(excess, HttpStatusCode.BadRequest, "browser_unrecognized");
        await using var scope = host.Services.CreateAsyncScope();
        var users = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
        Assert.Equal(0, (await users.FindByIdAsync(user.Id.ToString()))!.AccessFailedCount);

        Store.FailCleanUp = true;
        Assert.NotEmpty(await SignInAsync(new CookieContainer(), Ana));
    }

    [Fact]
    public async Task MultipleBrowserCookiesAreKeptAndTheirSessionsAreBothReplaced()
    {
        await host.CreateUserAsync(Ana, Password);
        await host.CreateUserAsync(Boris, Password);
        var first = new CookieContainer();
        var second = new CookieContainer();
        var unrelated = new CookieContainer();
        await SignInAsync(first, Ana);
        await SignInAsync(second, Ana);
        var unrelatedKey = await SignInAsync(unrelated, Ana);
        var firstCookie = first.GetCookies(Origin)[AuthCookie]!.Value;
        var secondCookie = second.GetCookies(Origin)[AuthCookie]!.Value;
        var secondId = Assert.Single(second.GetCookies(Origin).Cast<Cookie>(),
            cookie => cookie.Name.StartsWith(BrowserPrefix, StringComparison.Ordinal));

        first.Add(Origin, new Cookie(secondId.Name, secondId.Value, "/") { Secure = true, HttpOnly = true });
        using var replacement = await PostAsync(first, "login", new { email = Boris, password = Password });
        replacement.EnsureSuccessStatusCode();
        var browserCookies = replacement.Headers.GetValues("Set-Cookie")
            .Where(cookie => cookie.StartsWith(BrowserPrefix, StringComparison.Ordinal)).ToArray();
        Assert.Equal(2, browserCookies.Length);
        Assert.All(browserCookies, cookie =>
        {
            Assert.Contains("max-age=34560000", cookie, StringComparison.OrdinalIgnoreCase);
            Assert.Contains("path=/", cookie, StringComparison.OrdinalIgnoreCase);
            Assert.Contains("httponly", cookie, StringComparison.OrdinalIgnoreCase);
            Assert.Contains("secure", cookie, StringComparison.OrdinalIgnoreCase);
            Assert.Contains("samesite=lax", cookie, StringComparison.OrdinalIgnoreCase);
        });
        Assert.Equal(2, Store.Get(SessionId(first)).BrowserIds.Length);
        await AssertSignedOutAsync(first, firstCookie);
        await AssertSignedOutAsync(second, secondCookie);
        Assert.Equal(unrelatedKey, await ReadSessionKeyAsync(unrelated));
    }

    [Fact]
    public async Task ASignInWithAnEarlierCsrfTokenDoesNotReplaceTheSessionThatJustArrived()
    {
        await host.CreateUserAsync(Ana, Password);
        await host.CreateUserAsync(Boris, Password);
        var browser = new CookieContainer();
        var anonymousToken = await CsrfAsync(browser);
        using var first = await SendAsync(HttpMethod.Post, "/api/auth/login", browser,
            new { email = Ana, password = Password }, anonymousToken, applyCookies: false);
        first.EnsureSuccessStatusCode();
        var staleToken = await CsrfAsync(browser);
        SetAuthCookie(browser, AuthCookieValue(first));

        using var stale = await SendAsync(HttpMethod.Post, "/api/auth/login", browser,
            new { email = Boris, password = Password }, staleToken);
        Assert.Equal(HttpStatusCode.BadRequest, stale.StatusCode);
        Assert.False(stale.Headers.Contains("Set-Cookie"));
        Assert.Equal((await first.Content.ReadFromJsonAsync<SessionResponse>())!.SessionKey, await ReadSessionKeyAsync(browser));
        Assert.NotEmpty(await SignInAsync(browser, Boris));
    }

    private async Task<string> SignInAsync(CookieContainer browser, string email)
    {
        using var response = await PostAsync(browser, "login", new { email, password = Password });
        response.EnsureSuccessStatusCode();
        var session = (await response.Content.ReadFromJsonAsync<SessionResponse>())!;
        Assert.True(session.IsAuthenticated);
        Assert.Equal(email, session.User?.Email);
        Assert.Matches("^[0-9a-f]{64}$", session.SessionKey!);
        return session.SessionKey!;
    }

    private async Task<string?> ReadSessionKeyAsync(CookieContainer browser)
    {
        using var response = await SendAsync(HttpMethod.Get, "/api/auth/session", browser);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<SessionResponse>())!.SessionKey;
    }

    private async Task<string> CsrfAsync(CookieContainer browser)
    {
        using var response = await SendAsync(HttpMethod.Get, "/api/auth/csrf", browser);
        response.EnsureSuccessStatusCode();
        using var payload = await JsonDocument.ParseAsync(await response.Content.ReadAsStreamAsync());
        return payload.RootElement.GetProperty("requestToken").GetString()!;
    }

    private async Task<HttpResponseMessage> PostAsync(CookieContainer browser, string action, object? body = null) =>
        await SendAsync(HttpMethod.Post, $"/api/auth/{action}", browser, body, await CsrfAsync(browser));

    private async Task<HttpResponseMessage> SendAsync(HttpMethod method, string path, CookieContainer browser,
        object? body = null, string? token = null, bool applyCookies = true)
    {
        using var request = new HttpRequestMessage(method, path);
        request.Headers.TryAddWithoutValidation("Cookie", browser.GetCookieHeader(new Uri(Origin, path)));
        if (token is not null)
            request.Headers.Add("X-CSRF-TOKEN", token);
        if (body is not null)
            request.Content = JsonContent.Create(body);
        var response = await http.SendAsync(request);
        if (applyCookies && response.Headers.TryGetValues("Set-Cookie", out var cookies))
        {
            foreach (var cookie in cookies)
                browser.SetCookies(Origin, cookie);
        }
        return response;
    }

    private async Task AssertSignedOutAsync(CookieContainer browser, string cookie)
    {
        SetAuthCookie(browser, cookie);
        using var protectedResponse = await SendAsync(HttpMethod.Get, "/_test/protected", browser);
        Assert.Equal(HttpStatusCode.Unauthorized, protectedResponse.StatusCode);
        using var sessionResponse = await SendAsync(HttpMethod.Get, "/api/auth/session", browser);
        var session = (await sessionResponse.Content.ReadFromJsonAsync<SessionResponse>())!;
        Assert.False(session.IsAuthenticated);
        Assert.Null(session.User);
        Assert.Null(session.SessionKey);
    }

    private static async Task AssertCodeAsync(HttpResponseMessage response, HttpStatusCode status, string code)
    {
        Assert.Equal(status, response.StatusCode);
        using var problem = await JsonDocument.ParseAsync(await response.Content.ReadAsStreamAsync());
        Assert.Equal(code, problem.RootElement.GetProperty("code").GetString());
    }

    private Guid SessionId(CookieContainer browser) => SessionId(browser.GetCookies(Origin)[AuthCookie]!.Value);
    private Guid SessionId(string cookie) => Guid.Parse(TicketFormat.Unprotect(cookie)!.Properties.Items["staff_session_id"]!);
    private static string AuthCookieValue(HttpResponseMessage response) =>
        Assert.Single(response.Headers.GetValues("Set-Cookie"), cookie => cookie.StartsWith($"{AuthCookie}=", StringComparison.Ordinal))
            .Split(';')[0][(AuthCookie.Length + 1)..];
    private static void SetAuthCookie(CookieContainer browser, string cookie) =>
        browser.SetCookies(Origin, $"{AuthCookie}={cookie}; Path=/; Secure; HttpOnly");

    public void Dispose()
    {
        http.Dispose();
        host.Dispose();
    }

    private sealed class SessionTestApplicationFactory(TimeProvider clock) : TestApplicationFactory
    {
        protected override bool UseInMemoryDatabase => true;

        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            base.ConfigureWebHost(builder);
            builder.ConfigureServices(services => services.AddSingleton(clock));
        }
    }
}
