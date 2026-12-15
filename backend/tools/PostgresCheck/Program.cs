using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Configuration.Json;
using Npgsql;
using PlayerPerformance.Api.Configuration;
using PlayerPerformance.Infrastructure.Persistence;
using System.Text.Json;

try
{
    if (args is ["connection"])
    {
        if (!Console.IsInputRedirected || !Console.IsOutputRedirected)
            return 1;
        var input = JsonSerializer.Deserialize<ConnectionInput>(await Console.In.ReadToEndAsync());
        if (input is null || input.Port is < 1 or > 65535 || string.IsNullOrEmpty(input.Password))
            return 1;
        Console.WriteLine(new NpgsqlConnectionStringBuilder
        {
            Host = "127.0.0.1", Port = input.Port, Database = "player_performance",
            Username = "app_user", Password = input.Password
        }.ConnectionString);
        return 0;
    }

    var builder = WebApplication.CreateBuilder(new WebApplicationOptions
    {
        ApplicationName = typeof(LocalConfiguration).Assembly.GetName().Name,
        EnvironmentName = "Development"
    });
    LocalConfiguration.ValidateEnvironmentSelectors(builder.Environment);
    LocalConfiguration.ValidateBootstrapProviders(builder.Configuration);
    if (args is ["read-user-connection"])
    {
        if (!Console.IsOutputRedirected)
            return 1;
        var saved = builder.Configuration[LocalConfiguration.ConnectionKey];
        if (saved is null)
            return 0;
        var providers = ((IConfigurationRoot)builder.Configuration).Providers
            .Where(provider => provider.TryGet(LocalConfiguration.ConnectionKey, out _)).ToArray();
        if (providers is not [JsonConfigurationProvider { Source.Path: "secrets.json" }])
            return 1;
        var connectionString = new NpgsqlConnectionStringBuilder(saved);
        if (connectionString.Host != "127.0.0.1" || connectionString.Port != 5433 ||
            connectionString.Database != "player_performance" || connectionString.Username != "app_user" ||
            string.IsNullOrWhiteSpace(connectionString.Password))
            return 1;
        Console.WriteLine(JsonSerializer.Serialize(connectionString.Password));
        return 0;
    }
    var guard = LocalConfiguration.ValidateDatabase(builder.Configuration);
    var text = builder.Configuration[LocalConfiguration.ConnectionKey]!;
    await using var connection = new NpgsqlConnection(text);
    await connection.OpenAsync();
    guard.Probe(connection);
    // Fixture SQL comes through stdin, never a command line carrying credentials.
    var sql = Console.IsInputRedirected ? await Console.In.ReadToEndAsync() : "";
    if (string.IsNullOrWhiteSpace(sql))
        sql = "SELECT version(), current_database(), session_user";
    await using var command = new NpgsqlCommand(sql, connection);
    await using var reader = await command.ExecuteReaderAsync();
    do
    {
        while (await reader.ReadAsync())
            Console.WriteLine(JsonSerializer.Serialize(Enumerable.Range(0, reader.FieldCount)
                .Select(index => reader.IsDBNull(index) ? null : reader.GetDataTypeName(index) switch
                {
                    // Keep the launcher's JSON line contract when Npgsql defaults to DateOnly and TimeOnly.
                    "date" => (object)reader.GetDateTime(index),
                    "time without time zone" => reader.GetTimeSpan(index),
                    _ => reader.GetValue(index)
                }).ToArray()));
    } while (await reader.NextResultAsync());
}
catch (Exception)
{
    Console.Error.WriteLine("PostgreSQL check failed. Check the private inputs, endpoint, and instance identity.");
    return 1;
}
return 0;

internal sealed record ConnectionInput(int Port, string Password);
