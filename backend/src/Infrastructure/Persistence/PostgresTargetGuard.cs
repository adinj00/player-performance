using System.Data.Common;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Npgsql;

namespace PlayerPerformance.Infrastructure.Persistence;

// This local contract comes from inspection inside the owned Docker container.
public sealed record PostgresTarget(
    string Project, string EngineId, string ContainerId, string NetworkId, string Volume,
    string Host, int Port, string Database, string User, string SystemIdentifier, uint DatabaseOid);

public sealed class PostgresTargetGuard : DbConnectionInterceptor
{
    private readonly PostgresTarget target;
    public bool IsScratch => Regex.IsMatch(target.Project, @"\Aplayer-performance-pgtest-[0-9a-f]{32}\z", RegexOptions.CultureInvariant);

    public PostgresTargetGuard(string targetFile)
    {
        if (!Path.IsPathFullyQualified(targetFile) || !File.Exists(targetFile))
            throw Failure("missing target metadata");
        try
        {
            var json = File.ReadAllText(targetFile);
            using var document = JsonDocument.Parse(json);
            var names = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            if (document.RootElement.ValueKind != JsonValueKind.Object ||
                document.RootElement.EnumerateObject().Any(property => !names.Add(property.Name)))
                throw Failure("ambiguous target metadata");
            target = JsonSerializer.Deserialize<PostgresTarget>(json,
                new JsonSerializerOptions { PropertyNameCaseInsensitive = true, UnmappedMemberHandling = System.Text.Json.Serialization.JsonUnmappedMemberHandling.Disallow })
                ?? throw Failure("missing target metadata");
        }
        catch (Exception error) when (error is JsonException or IOException or UnauthorizedAccessException)
        {
            throw Failure("invalid target metadata");
        }
        if (string.IsNullOrWhiteSpace(target.Project) ||
            (!IsScratch && (target.Project != "player-performance" || target.Port != 5433)) ||
            target.Host != "127.0.0.1" || target.Port is < 1 or > 65535 ||
            target.Database != "player_performance" || target.User != "app_user" ||
            string.IsNullOrWhiteSpace(target.SystemIdentifier) || target.DatabaseOid == 0 ||
            new[] { target.Project, target.EngineId, target.ContainerId, target.NetworkId, target.Volume }.Any(string.IsNullOrWhiteSpace))
            throw Failure("invalid target metadata");
    }

    public static void RejectClientEnvironment()
    {
        string[] fallbackKeys = ["PGHOST", "PGHOSTADDR", "PGPORT", "PGDATABASE", "PGUSER", "PGPASSWORD",
            "PGPASSFILE", "PGSERVICE", "PGSERVICEFILE", "PGSYSCONFDIR", "PGOPTIONS", "PGSSLMODE",
            "PGSSLCERT", "PGSSLKEY", "PGSSLROOTCERT", "PGSSLPASSWORD", "PGGSSENCMODE", "PGKRBSRVNAME",
            "PGREQUIREAUTH", "PGTARGETSESSIONATTRS", "PGLOADBALANCEHOSTS", "PGCHANNELBINDING"];
        if (Environment.GetEnvironmentVariables().Keys.Cast<string>()
            .Any(key => fallbackKeys.Contains(key, StringComparer.OrdinalIgnoreCase)))
            throw Failure("inherited PostgreSQL client settings");
    }

    public void ValidateConnectionText(string connectionString, bool requirePassword = false)
    {
        try
        {
            // Parse each pair separately as well, so aliases cannot hide duplicate fields.
            var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            // DbConnectionStringBuilder collapses exact duplicates. Count pairs with a quote aware scanner.
            var quote = '\0';
            var start = 0;
            var valueStart = false;
            var inValue = false;
            for (var i = 0; i <= connectionString.Length; i++)
            {
                var c = i == connectionString.Length ? ';' : connectionString[i];
                if (quote != '\0')
                {
                    if (c == quote && i + 1 < connectionString.Length && connectionString[i + 1] == quote)
                        i++;
                    else if (c == quote)
                        quote = '\0';
                }
                else if (valueStart && c is '\'' or '"')
                {
                    quote = c;
                    valueStart = false;
                }
                else if (c == ';')
                {
                    var pair = connectionString[start..i].Trim();
                    start = i + 1;
                    inValue = false;
                    valueStart = false;
                    if (pair.Length == 0)
                        continue;
                    var single = new NpgsqlConnectionStringBuilder(pair);
                    foreach (string key in single.Keys)
                        if (!seen.Add(key))
                            throw Failure("ambiguous connection settings");
                }
                else if (!inValue && c == '=')
                {
                    inValue = true;
                    valueStart = true;
                }
                else if (valueStart && !char.IsWhiteSpace(c))
                    valueStart = false;
            }
            var value = new NpgsqlConnectionStringBuilder(connectionString);
            if (!seen.Contains("Host") || !seen.Contains("Port") || !seen.Contains("Database") || !seen.Contains("Username") ||
                value.Host != target.Host || value.Port != target.Port || value.Database != target.Database || value.Username != target.User ||
                (requirePassword && (!seen.Contains("Password") || string.IsNullOrEmpty(value.Password))) ||
                value.TargetSessionAttributes is not (null or "any") || value.LoadBalanceHosts || value.Multiplexing ||
                !string.IsNullOrEmpty(value.Passfile) || !string.IsNullOrEmpty(value.Options) || !string.IsNullOrEmpty(value.SearchPath))
                throw Failure("connection endpoint mismatch");
        }
        catch (InvalidOperationException) { throw; }
        catch (Exception) { throw Failure("invalid connection settings"); }
    }

    public override InterceptionResult ConnectionOpening(DbConnection connection, ConnectionEventData eventData, InterceptionResult result)
    {
        if (eventData.Context?.Database.GetConnectionString() is { } effectiveConnection)
            ValidateConnectionText(effectiveConnection);
        ValidateConnectionText(connection.ConnectionString);
        return result;
    }

    public override ValueTask<InterceptionResult> ConnectionOpeningAsync(DbConnection connection, ConnectionEventData eventData,
        InterceptionResult result, CancellationToken cancellationToken = default)
        => ValueTask.FromResult(ConnectionOpening(connection, eventData, result));

    public void Probe(DbConnection connection)
    {
        using var command = connection.CreateCommand();
        command.CommandText = "SELECT current_database(), session_user, current_user, d.oid, c.system_identifier::text FROM pg_catalog.pg_database d CROSS JOIN pg_catalog.pg_control_system() c WHERE d.datname = current_database()";
        using var reader = command.ExecuteReader();
        if (!reader.Read() || reader.GetString(0) != target.Database || reader.GetString(1) != target.User ||
            reader.GetString(2) != target.User || reader.GetFieldValue<uint>(3) != target.DatabaseOid || reader.GetString(4) != target.SystemIdentifier)
            throw Failure("database identity mismatch");
    }

    public override void ConnectionOpened(DbConnection connection, ConnectionEndEventData eventData)
    {
        try
        { Probe(connection); }
        catch { connection.Close(); throw; }
    }

    public override Task ConnectionOpenedAsync(DbConnection connection, ConnectionEndEventData eventData, CancellationToken cancellationToken = default)
    {
        ConnectionOpened(connection, eventData);
        return Task.CompletedTask;
    }

    private static InvalidOperationException Failure(string category) => new($"PostgreSQL target rejected: {category}.");
}
