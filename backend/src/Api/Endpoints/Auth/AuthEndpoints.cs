using System.Security.Claims;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Mvc;
using PlayerPerformance.Api.Authentication;
using PlayerPerformance.Api.Configuration;
using PlayerPerformance.Application.Auth;
using PlayerPerformance.Domain.Common.Errors;

namespace PlayerPerformance.Api.Endpoints;

internal static class AuthEndpoints
{
    public static IEndpointRouteBuilder MapAuthEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/api/auth").WithTags("Auth");

        group.MapGet("/csrf", (HttpContext httpContext, IAntiforgery antiforgery, StaffBrowserCookies browserCookies) =>
            {
                browserCookies.EnsureCookie(httpContext);
                var tokens = antiforgery.GetAndStoreTokens(httpContext);
                var userId = httpContext.User.FindFirstValue(ClaimTypes.NameIdentifier);
                return TypedResults.Ok(new CsrfTokenResponse(ApiAntiforgeryConstants.HeaderName, tokens.RequestToken,
                    userId, StaffSessionCookieEvents.GetSessionKey(httpContext)));
            })
            .AllowAnonymous();

        group.MapGet("/session", GetSessionAsync)
            .AllowAnonymous();

        group.MapPost("/login", LoginAsync)
            .AllowAnonymous()
            .RequireRateLimiting(ProductionServiceCollectionExtensions.AuthSensitivePolicy);

        group.MapPost("/change-password", ChangePasswordAsync)
            .RequireAuthorization()
            .WithMetadata(new AllowPasswordChangeRequiredAttribute());

        group.MapPost("/logout", LogoutAsync)
            .RequireAuthorization()
            .WithMetadata(new AllowPasswordChangeRequiredAttribute())
            .RequireRateLimiting(ProductionServiceCollectionExtensions.TokenSetupPolicy);

        return endpoints;
    }

    private static async Task<IResult> GetSessionAsync(
        HttpContext httpContext,
        StaffBrowserCookies browserCookies,
        IAuthenticationService authenticationService,
        CancellationToken cancellationToken)
    {
        httpContext.Response.Headers.CacheControl = "no-store";
        var session = await authenticationService.GetCurrentSessionAsync(cancellationToken);
        browserCookies.EnsureCookie(httpContext);
        return TypedResults.Ok(WithSessionKey(session, httpContext));
    }

    private static async Task<IResult> LoginAsync(
        HttpContext httpContext,
        IAntiforgery antiforgery,
        LoginRequest request,
        IAuthenticationService authenticationService,
        CancellationToken cancellationToken)
    {
        var antiforgeryFailure = await AntiforgeryValidation.ValidateRequestAsync(httpContext, antiforgery);
        if (antiforgeryFailure is not null)
        {
            return antiforgeryFailure;
        }

        if (!StaffBrowserCookies.IsRecognized(StaffBrowserCookies.ReadIds(httpContext)))
        {
            return ToProblem(AuthenticationErrors.BrowserUnrecognized, httpContext);
        }

        var result = await authenticationService.LoginAsync(request, cancellationToken);
        return result.IsSuccess
            ? TypedResults.Ok(WithSessionKey(result.Value, httpContext))
            : ToProblem(result.Error, httpContext);
    }

    private static async Task<IResult> ChangePasswordAsync(
        HttpContext httpContext,
        IAntiforgery antiforgery,
        ChangePasswordRequest request,
        IAuthenticationService authenticationService,
        CancellationToken cancellationToken)
    {
        var antiforgeryFailure = await AntiforgeryValidation.ValidateRequestAsync(httpContext, antiforgery);
        if (antiforgeryFailure is not null)
        {
            return antiforgeryFailure;
        }

        var result = await authenticationService.ChangePasswordAsync(request, cancellationToken);
        return result.IsSuccess
            ? TypedResults.Ok(WithSessionKey(result.Value, httpContext))
            : ToProblem(result.Error, httpContext);
    }

    private static async Task<IResult> LogoutAsync(
        HttpContext httpContext,
        IAntiforgery antiforgery,
        IAuthenticationService authenticationService,
        CancellationToken cancellationToken)
    {
        var antiforgeryFailure = await AntiforgeryValidation.ValidateRequestAsync(httpContext, antiforgery);
        if (antiforgeryFailure is not null)
        {
            return antiforgeryFailure;
        }

        await authenticationService.LogoutAsync(cancellationToken);
        return TypedResults.NoContent();
    }

    private static IResult ToProblem(Error error, HttpContext context)
    {
        var status = error.Code switch
        {
            "invalid_credentials" => StatusCodes.Status401Unauthorized,
            "account_unavailable" => StatusCodes.Status403Forbidden,
            "invalid_request" or "password_confirmation_mismatch" or "browser_unrecognized" => StatusCodes.Status400BadRequest,
            "sign_in_superseded" => StatusCodes.Status409Conflict,
            _ => StatusCodes.Status422UnprocessableEntity
        };

        return TypedResults.Problem(new ProblemDetails
        {
            Status = status,
            Title = status == StatusCodes.Status401Unauthorized ? "Unauthorized" : "Request could not be completed",
            Detail = error.Message,
            Extensions = { ["code"] = error.Code, ["traceId"] = context.TraceIdentifier }
        });
    }

    private static SessionResponse WithSessionKey(SessionResponse session, HttpContext context) =>
        session.IsAuthenticated ? session with { SessionKey = StaffSessionCookieEvents.GetSessionKey(context) } : session;

    private sealed record CsrfTokenResponse(string CsrfTokenHeaderName, string? RequestToken, string? UserId, string? SessionKey);
}
