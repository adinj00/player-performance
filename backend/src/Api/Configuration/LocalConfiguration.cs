using System.Collections;
using Microsoft.Extensions.Configuration.EnvironmentVariables;
using Microsoft.Extensions.Configuration.Json;
using PlayerPerformance.Infrastructure.Identity;
using PlayerPerformance.Infrastructure.Persistence;

namespace PlayerPerformance.Api.Configuration;

public static class LocalConfiguration
{
    public const string ConnectionKey = "ConnectionStrings:DefaultConnection";
    public const string TargetKey = "PLAYER_PERFORMANCE_POSTGRES_TARGET_FILE";

    public static void ValidateProtectedArguments(IEnumerable<string> args, IHostEnvironment environment)
    {
        foreach (var argument in args)
        {
            var key = argument.TrimStart('-', '/').Split('=', 2)[0].Replace("__", ":");
            if (key.Equals(FirstAdminBootstrapOptions.SectionName, StringComparison.OrdinalIgnoreCase) ||
                key.StartsWith(FirstAdminBootstrapOptions.SectionName + ":", StringComparison.OrdinalIgnoreCase))
                throw new InvalidOperationException("Bootstrap:FirstAdmin is reserved for the local bootstrap pipe.");
            if (environment.IsDevelopment() && (key.Equals(ConnectionKey, StringComparison.OrdinalIgnoreCase) ||
                key.Equals(TargetKey, StringComparison.OrdinalIgnoreCase)))
                throw new InvalidOperationException("Overriding local PostgreSQL configuration is not permitted.");
        }
    }

    public static void ValidateBootstrapProviders(IConfiguration configuration)
    {
        var section = configuration.GetSection(FirstAdminBootstrapOptions.SectionName);
        if (section.Exists() || (configuration is IConfigurationRoot root &&
            root.Providers.Any(provider => provider.TryGet(FirstAdminBootstrapOptions.SectionName, out _))))
            throw new InvalidOperationException("Bootstrap:FirstAdmin is reserved for the local bootstrap pipe.");
    }

    public static void ValidateEnvironmentSelectors(IHostEnvironment environment)
    {
        var dotnet = Environment.GetEnvironmentVariable("DOTNET_ENVIRONMENT");
        var aspnet = Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT");
        if (dotnet is not null && aspnet is not null && !string.Equals(dotnet, aspnet, StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException("Conflicting .NET environment selectors.");

        if (string.Equals(dotnet ?? aspnet, "Development", StringComparison.OrdinalIgnoreCase) &&
            !environment.IsDevelopment())
            throw new InvalidOperationException("Development environment override rejected.");
    }

    public static PostgresTargetGuard ValidateDatabase(IConfigurationRoot configuration)
    {
        PostgresTargetGuard.RejectClientEnvironment();
        var targetPath = Environment.GetEnvironmentVariable(TargetKey);
        if (string.IsNullOrWhiteSpace(targetPath))
            throw new InvalidOperationException("Missing local PostgreSQL target metadata.");

        var guard = new PostgresTargetGuard(targetPath);
        var connectionFound = false;
        foreach (var provider in configuration.Providers)
        {
            if (provider.TryGet(TargetKey, out var targetValue) &&
                (provider is not EnvironmentVariablesConfigurationProvider || targetValue != targetPath))
                throw new InvalidOperationException("Overriding the local PostgreSQL target is not permitted.");

            if (!provider.TryGet(ConnectionKey, out var connection))
                continue;

            var expectedProvider = guard.IsScratch
                ? provider is EnvironmentVariablesConfigurationProvider
                : provider is JsonConfigurationProvider json && json.Source.Path == "secrets.json";
            if (connectionFound || !expectedProvider || string.IsNullOrWhiteSpace(connection))
                throw new InvalidOperationException("Conflicting local PostgreSQL connection providers.");
            connectionFound = true;
            guard.ValidateConnectionText(connection, requirePassword: true);
        }

        foreach (DictionaryEntry variable in Environment.GetEnvironmentVariables())
        {
            var key = ((string)variable.Key).Replace("__", ":");
            if (key.EndsWith(TargetKey, StringComparison.OrdinalIgnoreCase) &&
                !key.Equals(TargetKey, StringComparison.OrdinalIgnoreCase))
                throw new InvalidOperationException("Local PostgreSQL target alias rejected.");

            if ((key.EndsWith(ConnectionKey, StringComparison.OrdinalIgnoreCase) ||
                 key.EndsWith("CONNSTR_DefaultConnection", StringComparison.OrdinalIgnoreCase)) &&
                (!guard.IsScratch || !((string)variable.Key).Equals("ConnectionStrings__DefaultConnection", StringComparison.OrdinalIgnoreCase)))
                throw new InvalidOperationException("Local PostgreSQL connection alias rejected.");
        }

        if (!connectionFound)
            throw new InvalidOperationException("Missing local PostgreSQL connection setting.");
        return guard;
    }
}
