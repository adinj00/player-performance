using PlayerPerformance.Application;
using PlayerPerformance.Api.Authentication;
using PlayerPerformance.Infrastructure;
using PlayerPerformance.Api.Configuration;
using PlayerPerformance.Api.Cors;
using PlayerPerformance.Api.Endpoints;
using PlayerPerformance.Api.ErrorHandling;
using PlayerPerformance.Infrastructure.Identity;
using PlayerPerformance.Api.Authorization;
using PlayerPerformance.Infrastructure.Teams;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using PlayerPerformance.Infrastructure.Persistence;

var bootstrapFromStdin = args.Contains(LocalBootstrap.Switch, StringComparer.Ordinal);
var builder = WebApplication.CreateBuilder(args.Where(arg => arg != LocalBootstrap.Switch).ToArray());

LocalConfiguration.ValidateEnvironmentSelectors(builder.Environment);
LocalConfiguration.ValidateProtectedArguments(args, builder.Environment);
LocalConfiguration.ValidateBootstrapProviders(builder.Configuration);
if (builder.Environment.IsDevelopment())
    LocalConfiguration.ValidateDatabase(builder.Configuration);
else if (bootstrapFromStdin)
    throw new InvalidOperationException("Local bootstrap requires Development.");
var localBootstrap = bootstrapFromStdin ? new LocalBootstrap() : null;
builder.Logging.ClearProviders();
builder.Logging.AddConsole();
builder.Logging.AddDebug();
builder.Logging.AddEventSourceLogger();

builder.Services
    .AddOptions<PlayerPerformanceOptions>()
    .Bind(builder.Configuration.GetSection(PlayerPerformanceOptions.SectionName))
    .Validate(
        static options => !string.IsNullOrWhiteSpace(options.ServiceName),
        $"{PlayerPerformanceOptions.SectionName}:{nameof(PlayerPerformanceOptions.ServiceName)} is required.")
    .Validate(
        static options => PlayerPerformanceOptions.IsValidFrontendOrigin(options.FrontendOrigin),
        $"{PlayerPerformanceOptions.SectionName}:{nameof(PlayerPerformanceOptions.FrontendOrigin)} must be an absolute HTTP or HTTPS URL when provided.")
    .ValidateOnStart();

builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration, builder.Environment);
if (localBootstrap is not null)
    builder.Services.AddSingleton<Microsoft.Extensions.Options.IOptions<FirstAdminBootstrapOptions>>(localBootstrap);
builder.Services.AddProductionConfiguration(builder.Configuration, builder.Environment);
builder.Services.AddApiAuthentication(builder.Environment);
builder.Services.AddApiCors(builder.Configuration, builder.Environment);
builder.Services.AddStaffAuthorization();
builder.Services.AddApiProblemDetails();
builder.Services.ConfigureHttpJsonOptions(options => options.SerializerOptions.Converters.Add(new JsonStringEnumConverter()));

var app = builder.Build();

var deployment = app.Services.GetRequiredService<Microsoft.Extensions.Options.IOptions<DeploymentOptions>>().Value;
app.UseForwardedHeaders(ProductionServiceCollectionExtensions.CreateForwardedHeadersOptions(deployment));
if (!app.Environment.IsDevelopment())
{
    app.UseHsts();
    app.UseHttpsRedirection();
}

if (app.Environment.IsDevelopment() || (app.Environment.IsEnvironment("Testing") && builder.Configuration.GetValue<bool>("PostgresDevelopment:Enabled")))
{
    await using var targetScope = app.Services.CreateAsyncScope();
    var targetContext = targetScope.ServiceProvider.GetRequiredService<AppDbContext>();
    await targetContext.Database.OpenConnectionAsync();
    if (app.Environment.IsDevelopment() && (await targetContext.Database.GetPendingMigrationsAsync()).Any())
        throw new InvalidOperationException("Apply explicit PostgreSQL migrations before starting the API.");
    await targetContext.Database.CloseConnectionAsync();
}

if (localBootstrap is not null)
    await localBootstrap.ReadAsync();

await app.Services.BootstrapFirstAdminAsync(app.Environment);
await app.Services.InitializeTeamsAsync(app.Environment);

app.UseApiExceptionHandling();
app.UseApiStatusCodeProblemDetails();
app.UseMiddleware<SecurityHeadersMiddleware>();
if ((!app.Environment.IsDevelopment() && !app.Environment.IsEnvironment("Testing") && deployment.IsSplitOrigin) ||
    (app.Environment.IsEnvironment("Testing") && !string.IsNullOrWhiteSpace(builder.Configuration["PlayerPerformance:FrontendOrigin"])))
    app.UseCors(ApiCorsConstants.FrontendPolicyName);
var signInClock = app.Services.GetRequiredService<SignInReceiptClock>();
app.Use(async (context, next) =>
{
    StaffSessionCookieEvents.RecordSignInTime(context, signInClock);
    await next(context);
});
app.UseRateLimiter();
app.UseAuthentication();
app.UseMiddleware<PasswordChangeRequiredMiddleware>();
app.UseAuthorization();

app.MapApiEndpoints(app.Environment);

app.Run();

public partial class Program;
