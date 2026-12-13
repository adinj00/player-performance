using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using PlayerPerformance.Domain.Settings;
using PlayerPerformance.Infrastructure.Persistence;

namespace PlayerPerformance.IntegrationTests;

public sealed class PostgreSqlFactAttribute : FactAttribute
{
    public PostgreSqlFactAttribute()
    {
        if (Environment.GetEnvironmentVariable("PLAYER_PERFORMANCE_POSTGRES_TEST") != "1")
            Skip = "Requires the owned disposable PostgreSQL entry point.";
    }
}

public sealed class PostgreSqlApplicationFactory : TestApplicationFactory
{
    protected override string DatabaseConnection => Environment.GetEnvironmentVariable("ConnectionStrings__DefaultConnection")
        ?? throw new InvalidOperationException("Missing PostgreSQL test connection.");
    protected override string PostgresTargetFile => Environment.GetEnvironmentVariable("PLAYER_PERFORMANCE_POSTGRES_TARGET_FILE")
        ?? throw new InvalidOperationException("Missing PostgreSQL test target.");
}

public sealed class PostgreSqlTests
{
    [PostgreSqlFact]
    [Trait("Category", "PostgreSql")]
    public async Task OwnedPostgres_HasMigrationHistoryAndPersistsVenueThroughHost()
    {
        using var factory = new PostgreSqlApplicationFactory();
        using var client = factory.CreateClient();
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        Assert.Equal("Npgsql.EntityFrameworkCore.PostgreSQL", db.Database.ProviderName);
        var migrations = db.Database.GetMigrations().ToArray();
        Assert.Equal(22, migrations.Length);
        Assert.Equal(migrations, (await db.Database.GetAppliedMigrationsAsync()).ToArray());
        Assert.Empty(await db.Database.GetPendingMigrationsAsync());
        var id = Guid.NewGuid();
        var name = $"Synthetic PostgreSQL {id:N}";
        db.Venues.Add(Venue.Create(id, name, name.ToUpperInvariant(), DateTime.UtcNow));
        await db.SaveChangesAsync();
        db.ChangeTracker.Clear();
        var saved = await db.Venues.SingleAsync(value => value.Id == id);
        Assert.Equal(name, saved.Name);
        db.Venues.Remove(saved);
        await db.SaveChangesAsync();
        Assert.False(await db.Venues.AnyAsync(value => value.Id == id));
        Assert.Equal(System.Net.HttpStatusCode.OK, (await client.GetAsync("/health/ready")).StatusCode);
    }
}
