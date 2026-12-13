using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace PlayerPerformance.Api.ErrorHandling;

internal static class ProblemDetailsExtensions
{
    public static IServiceCollection AddApiProblemDetails(this IServiceCollection services)
    {
        services.AddProblemDetails(options =>
        {
            options.CustomizeProblemDetails = context =>
            {
                context.ProblemDetails.Extensions["traceId"] = context.HttpContext.TraceIdentifier;
                context.ProblemDetails.Status ??= context.HttpContext.Response.StatusCode;

                if (string.IsNullOrWhiteSpace(context.ProblemDetails.Title))
                {
                    context.ProblemDetails.Title = GetDefaultTitle(context.ProblemDetails.Status);
                }
            };
        });

        return services;
    }

    public static IApplicationBuilder UseApiExceptionHandling(this IApplicationBuilder app)
    {
        app.UseExceptionHandler(exceptionHandlerApp =>
        {
            exceptionHandlerApp.Run(async context =>
            {
                var error = context.Features.Get<IExceptionHandlerFeature>()?.Error;
                var status = error is BadHttpRequestException { StatusCode: >= 400 and < 500 } badRequest
                    ? badRequest.StatusCode
                    : StatusCodes.Status500InternalServerError;

                if (status == StatusCodes.Status500InternalServerError && error is not null)
                {
                    var loggerFactory = context.RequestServices.GetRequiredService<ILoggerFactory>();
                    var logger = loggerFactory.CreateLogger("PlayerPerformance.Api.ErrorHandling");
                    logger.LogError(
                        error,
                        "Unhandled exception while processing request {Method} {Path}. TraceId: {TraceId}",
                        context.Request.Method,
                        context.Request.Path,
                        context.TraceIdentifier);
                }

                context.Response.StatusCode = status;

                var problemDetailsService = context.RequestServices.GetRequiredService<IProblemDetailsService>();
                await problemDetailsService.TryWriteAsync(new ProblemDetailsContext
                {
                    HttpContext = context,
                    ProblemDetails = new ProblemDetails
                    {
                        Status = status,
                        Title = GetDefaultTitle(status)
                    }
                });
            });
        });

        return app;
    }

    public static IApplicationBuilder UseApiStatusCodeProblemDetails(this IApplicationBuilder app)
    {
        app.UseStatusCodePages(async statusCodeContext =>
        {
            var response = statusCodeContext.HttpContext.Response;
            if (response.HasStarted)
            {
                return;
            }

            if (!ShouldWriteProblemDetails(response.StatusCode))
            {
                return;
            }

            var problemDetailsService =
                statusCodeContext.HttpContext.RequestServices.GetRequiredService<IProblemDetailsService>();

            await problemDetailsService.TryWriteAsync(new ProblemDetailsContext
            {
                HttpContext = statusCodeContext.HttpContext,
                ProblemDetails = new ProblemDetails
                {
                    Status = response.StatusCode,
                    Title = GetDefaultTitle(response.StatusCode)
                }
            });
        });

        return app;
    }

    private static bool ShouldWriteProblemDetails(int statusCode)
    {
        return statusCode is StatusCodes.Status400BadRequest
            or StatusCodes.Status404NotFound
            or StatusCodes.Status405MethodNotAllowed
            or StatusCodes.Status415UnsupportedMediaType;
    }

    private static string GetDefaultTitle(int? statusCode)
    {
        return statusCode switch
        {
            StatusCodes.Status400BadRequest => "Bad request",
            StatusCodes.Status404NotFound => "Resource not found",
            StatusCodes.Status405MethodNotAllowed => "Method not allowed",
            StatusCodes.Status415UnsupportedMediaType => "Unsupported media type",
            StatusCodes.Status500InternalServerError => "Unexpected server error",
            _ => "Request could not be completed"
        };
    }
}
