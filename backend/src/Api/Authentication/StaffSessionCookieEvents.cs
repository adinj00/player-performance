using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Identity;
using PlayerPerformance.Application.Auth;
using PlayerPerformance.Infrastructure.Identity;

namespace PlayerPerformance.Api.Authentication;

internal sealed class StaffSessionCookieEvents
{
    private const string SessionIdItem = "staff_session_id";
    private static readonly object AcceptedSessionId = new();
    private static readonly object SignInReceivedUtc = new();
    private static readonly object RenewSession = new();

    public static void RecordSignInTime(HttpContext context, SignInReceiptClock clock)
    {
        if (HttpMethods.IsPost(context.Request.Method) &&
            (context.Request.Path.Equals("/api/auth/login") || context.Request.Path.Equals("/api/auth/login/")))
        {
            context.Items[SignInReceivedUtc] = clock.GetReceivedUtc();
        }
    }

    public static string? GetSessionKey(HttpContext context) =>
        context.Items.TryGetValue(AcceptedSessionId, out var accepted) && accepted is Guid id
            ? Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(id.ToString("D"))))
            : null;

    public static Task CheckSlidingExpirationAsync(CookieSlidingExpirationContext context)
    {
        if (context.ShouldRenew)
        {
            context.HttpContext.Items[RenewSession] = true;
        }

        return Task.CompletedTask;
    }

    public static async Task ValidatePrincipalAsync(CookieValidatePrincipalContext context)
    {
        var httpContext = context.HttpContext;
        var services = httpContext.RequestServices;
        var signInManager = services.GetRequiredService<SignInManager<ApplicationUser>>();

        // Check the stamp on every request, without the framework validator's periodic cookie refresh.
        if (await signInManager.ValidateSecurityStampAsync(context.Principal) is null)
        {
            context.RejectPrincipal();
            return;
        }

        var userId = ReadUserId(context.Principal);
        var store = services.GetRequiredService<IStaffSessionStore>();
        if (userId is not Guid user ||
            !context.Properties.Items.TryGetValue(SessionIdItem, out var value) || !Guid.TryParse(value, out var id) ||
            !await (httpContext.Items.ContainsKey(RenewSession)
                ? store.RenewAsync(id, user, context.Options.ExpireTimeSpan, httpContext.RequestAborted)
                : store.IsLiveAsync(id, user, httpContext.RequestAborted)))
        {
            services.GetRequiredService<ILogger<StaffSessionCookieEvents>>()
                .LogInformation("Refused staff session for account {UserId}", userId);
            context.RejectPrincipal();
            return;
        }

        httpContext.Items[AcceptedSessionId] = id;
    }

    public static async Task SigningInAsync(CookieSigningInContext context)
    {
        if (context.Properties.Items.ContainsKey(SessionIdItem))
        {
            // Identity keeps the existing properties when refreshing the cookie after a password change.
            return;
        }

        var httpContext = context.HttpContext;
        var ids = StaffBrowserCookies.ReadIds(httpContext);
        if (!StaffBrowserCookies.IsRecognized(ids) || ReadUserId(context.Principal) is not Guid userId ||
            !httpContext.Items.TryGetValue(SignInReceivedUtc, out var received) || received is not DateTimeOffset createdUtc ||
            context.Properties.ExpiresUtc is not DateTimeOffset expiresUtc)
        {
            throw new StaffSignInSupersededException();
        }

        var services = httpContext.RequestServices;
        var store = services.GetRequiredService<IStaffSessionStore>();
        var id = Guid.NewGuid();
        if (!await store.CreateAsync(new NewStaffSession(id, userId, ids, createdUtc, expiresUtc), httpContext.RequestAborted))
        {
            throw new StaffSignInSupersededException();
        }

        try
        {
            await store.CleanUpAsync(userId, httpContext.RequestAborted);
        }
        catch (Exception exception)
        {
            services.GetRequiredService<ILogger<StaffSessionCookieEvents>>()
                .LogWarning("Staff session cleanup failed for account {UserId} ({ExceptionType})", userId, exception.GetType().Name);
        }

        context.Properties.Items[SessionIdItem] = id.ToString("D");
        httpContext.Items[AcceptedSessionId] = id;
        services.GetRequiredService<StaffBrowserCookies>().WriteCookies(httpContext, ids);
    }

    public static async Task SigningOutAsync(CookieSigningOutContext context)
    {
        var httpContext = context.HttpContext;
        if (httpContext.Items.TryGetValue(AcceptedSessionId, out var accepted) && accepted is Guid id)
        {
            var store = httpContext.RequestServices.GetRequiredService<IStaffSessionStore>();
            await store.EndAsync(id, httpContext.RequestAborted);
            httpContext.Items.Remove(AcceptedSessionId);
        }
    }

    private static Guid? ReadUserId(ClaimsPrincipal? principal) =>
        Guid.TryParse(principal?.FindFirstValue(ClaimTypes.NameIdentifier), out var userId) ? userId : null;
}

internal sealed class SignInReceiptClock(TimeProvider clock)
{
    private const int TicksPerMicrosecond = 10;
    private readonly Lock gate = new();
    private long previousTicks;

    public DateTimeOffset GetReceivedUtc()
    {
        lock (gate)
        {
            var ticks = clock.GetUtcNow().UtcTicks;
            // PostgreSQL keeps microseconds. Preserve receipt order when two reads land in the same microsecond.
            previousTicks = Math.Max(ticks - ticks % TicksPerMicrosecond, previousTicks + TicksPerMicrosecond);
            return new DateTimeOffset(previousTicks, TimeSpan.Zero);
        }
    }
}

internal sealed class StaffSessionAntiforgeryDataProvider : IAntiforgeryAdditionalDataProvider
{
    public string GetAdditionalData(HttpContext context) => StaffSessionCookieEvents.GetSessionKey(context) ?? string.Empty;

    public bool ValidateAdditionalData(HttpContext context, string additionalData) =>
        string.Equals(GetAdditionalData(context), additionalData, StringComparison.Ordinal);
}
