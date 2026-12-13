using System.Text.Json;
using PlayerPerformance.Infrastructure.Persistence;

namespace PlayerPerformance.IntegrationTests.Configuration;

// Spec 0003 AC-2: validation rejects ambiguity before any connection is opened.
public sealed class PostgresTargetGuardTests : IDisposable
{
    private const string TargetConnection = "Host=127.0.0.1;Port=5433;Database=player_performance;Username=app_user";
    private static readonly PostgresTarget Target = new(
        "player-performance", "engine", "container", "network", "volume",
        "127.0.0.1", 5433, "player_performance", "app_user", "12345", 123);
    private readonly DirectoryInfo _directory = Directory.CreateTempSubdirectory("pp-target-guard-");

    [Fact]
    public void AcceptsQuotedPasswordContainingConnectionDelimiters()
    {
        var guard = new PostgresTargetGuard(WriteTarget(JsonSerializer.Serialize(Target)));

        guard.ValidateConnectionText(TargetConnection + """;Password="synthetic;Host=elsewhere;Password=still-secret" """,
            requirePassword: true);
    }

    [Theory]
    [InlineData(";User ID=app_user", "ambiguous connection settings")]
    [InlineData(";host=127.0.0.1", "ambiguous connection settings")]
    [InlineData(";Options=-crole=other_user", "connection endpoint mismatch")]
    [InlineData(";Search Path=other_schema", "connection endpoint mismatch")]
    public void RejectsCompetingAliasesAndAlternateRoutes(string suffix, string category)
    {
        var guard = new PostgresTargetGuard(WriteTarget(JsonSerializer.Serialize(Target)));

        var error = Assert.Throws<InvalidOperationException>(() =>
            guard.ValidateConnectionText(TargetConnection + ";Password=synthetic-private-value" + suffix, requirePassword: true));

        Assert.Equal($"PostgreSQL target rejected: {category}.", error.Message);
    }

    [Theory]
    [InlineData("127.0.0.1", "localhost")]
    [InlineData("5433", "5432")]
    [InlineData("player_performance", "other_database")]
    [InlineData("app_user", "other_user")]
    public void RejectsMismatchedEffectiveTarget(string original, string replacement)
    {
        var guard = new PostgresTargetGuard(WriteTarget(JsonSerializer.Serialize(Target)));
        var connection = TargetConnection.Replace(original, replacement, StringComparison.Ordinal);

        var error = Assert.Throws<InvalidOperationException>(() => guard.ValidateConnectionText(connection));

        Assert.Equal("PostgreSQL target rejected: connection endpoint mismatch.", error.Message);
    }

    [Fact]
    public void RejectsCaseVariantDuplicateTargetMetadata()
    {
        var json = JsonSerializer.Serialize(Target);
        var path = WriteTarget("{\"port\":5433," + json[1..]);

        var error = Assert.Throws<InvalidOperationException>(() => new PostgresTargetGuard(path));

        Assert.Equal("PostgreSQL target rejected: ambiguous target metadata.", error.Message);
    }

    [Fact]
    public void RejectsMissingTargetMetadata()
    {
        var path = Path.Combine(_directory.FullName, "missing.json");

        var error = Assert.Throws<InvalidOperationException>(() => new PostgresTargetGuard(path));

        Assert.Equal("PostgreSQL target rejected: missing target metadata.", error.Message);
    }

    private string WriteTarget(string json)
    {
        var path = Path.Combine(_directory.FullName, "target.json");
        File.WriteAllText(path, json);
        return path;
    }

    public void Dispose() => _directory.Delete(recursive: true);
}
