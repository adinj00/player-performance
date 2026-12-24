using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;

namespace PlayerPerformance.Api.Authentication;

internal sealed class StaffBrowserCookies(IOptionsMonitor<CookieAuthenticationOptions> authenticationOptions)
{
    private const string Prefix = "player-performance.browser.";
    private const int MaximumIds = 16;

    public static Guid[] ReadIds(HttpContext context) => ReadIds(context.Request.Cookies).Take(MaximumIds + 1).ToArray();

    public static bool IsRecognized(Guid[] ids) => ids.Length is > 0 and <= MaximumIds;

    public void EnsureCookie(HttpContext context)
    {
        if (!ReadIds(context.Request.Cookies).Any())
        {
            WriteCookies(context, [Guid.NewGuid()]);
        }
    }

    public void WriteCookies(HttpContext context, Guid[] ids)
    {
        var options = authenticationOptions.Get(IdentityConstants.ApplicationScheme).Cookie.Build(context);
        options.MaxAge = TimeSpan.FromDays(400);
        foreach (var id in ids)
        {
            context.Response.Cookies.Append($"{Prefix}{id:D}", "1", options);
        }
    }

    private static IEnumerable<Guid> ReadIds(IRequestCookieCollection cookies)
    {
        var ids = new HashSet<Guid>();
        foreach (var (name, value) in cookies)
        {
            if (value == "1" && name.StartsWith(Prefix, StringComparison.Ordinal) &&
                Guid.TryParseExact(name.AsSpan(Prefix.Length), "D", out var id) && ids.Add(id))
            {
                yield return id;
            }
        }
    }
}
