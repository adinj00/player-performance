using Microsoft.AspNetCore.Hosting;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.DependencyInjection;
using PlayerPerformance.Domain.Settings;
using PlayerPerformance.Infrastructure.Persistence;
using Npgsql;

namespace PlayerPerformance.IntegrationTests;

public sealed class PostgreSqlFactAttribute : FactAttribute
{
    public PostgreSqlFactAttribute()
    {
        if (Environment.GetEnvironmentVariable("PLAYER_PERFORMANCE_POSTGRES_TEST") != "1")
            Skip = "Requires the owned disposable PostgreSQL entry point.";
    }
}

public sealed class PostgreSqlApplicationFactory(TimeProvider? clock = null, DbCommandInterceptor? interceptor = null) : TestApplicationFactory
{
    protected override string DatabaseConnection => Environment.GetEnvironmentVariable("ConnectionStrings__DefaultConnection")
        ?? throw new InvalidOperationException("Missing PostgreSQL test connection.");
    protected override string PostgresTargetFile => Environment.GetEnvironmentVariable("PLAYER_PERFORMANCE_POSTGRES_TARGET_FILE")
        ?? throw new InvalidOperationException("Missing PostgreSQL test target.");

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        base.ConfigureWebHost(builder);
        if (clock is not null)
        {
            builder.ConfigureServices(services => services.AddSingleton(clock));
        }
        if (interceptor is not null)
        {
            builder.ConfigureServices(services =>
                services.AddDbContext<AppDbContext>(options => options.AddInterceptors(interceptor)));
        }
    }
}

public sealed class PostgreSqlTests
{
    [PostgreSqlFact]
    [Trait("Category", "PostgreSql")]
    public async Task OwnedPostgres_PreservesTypedReadsAndAtomicUniqueConstraintFailure()
    {
        using var factory = new PostgreSqlApplicationFactory();
        using var client = factory.CreateClient();
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var originalId = Guid.NewGuid();
        var validId = Guid.NewGuid();
        var duplicateId = Guid.NewGuid();
        var name = $"Čelik {originalId:N}";
        var normalized = name.ToUpperInvariant();
        db.Venues.Add(Venue.Create(originalId, name, normalized, DateTime.UtcNow));
        await db.SaveChangesAsync();
        try
        {
            db.Venues.Add(Venue.Create(duplicateId, name, normalized, DateTime.UtcNow));
            var rejection = await Assert.ThrowsAsync<DbUpdateException>(() => db.SaveChangesAsync());
            var postgres = Assert.IsType<PostgresException>(rejection.InnerException);
            Assert.Equal("23505", postgres.SqlState);
            Assert.Equal("IX_venues_normalized_name", postgres.ConstraintName);
            db.ChangeTracker.Clear();

            db.Venues.Add(Venue.Create(validId, "Unique", $"UNIQUE {validId:N}", DateTime.UtcNow));
            db.Venues.Add(Venue.Create(duplicateId, name, normalized, DateTime.UtcNow));
            rejection = await Assert.ThrowsAsync<DbUpdateException>(() => db.SaveChangesAsync());
            postgres = Assert.IsType<PostgresException>(rejection.InnerException);
            Assert.Equal("23505", postgres.SqlState);
            Assert.Equal("IX_venues_normalized_name", postgres.ConstraintName);

            await using var freshScope = factory.Services.CreateAsyncScope();
            var fresh = freshScope.ServiceProvider.GetRequiredService<AppDbContext>();
            Guid[] ids = [originalId, validId, duplicateId];
            var rows = await fresh.Venues.Where(value => ids.Contains(value.Id)).ToArrayAsync();
            var original = Assert.Single(rows);
            Assert.Equal(originalId, original.Id);
            Assert.Equal(name, original.Name);
            Assert.Equal(normalized, original.NormalizedName);

            await fresh.Database.OpenConnectionAsync();
            await using var command = fresh.Database.GetDbConnection().CreateCommand();
            command.CommandText = "SELECT DATE '2026-07-01', TIME '07:08:09', TIMESTAMPTZ '2026-08-15 17:30:00+00', 'Čelik Željezničar', NULL::integer";
            await using var reader = await command.ExecuteReaderAsync();
            Assert.True(await reader.ReadAsync());
            Assert.Equal(new DateOnly(2026, 7, 1), reader.GetFieldValue<DateOnly>(0));
            Assert.Equal(new TimeOnly(7, 8, 9), reader.GetFieldValue<TimeOnly>(1));
            Assert.Equal(new DateTime(2026, 8, 15, 17, 30, 0, DateTimeKind.Utc), reader.GetDateTime(2));
            Assert.Equal("Čelik Željezničar", reader.GetString(3));
            Assert.True(reader.IsDBNull(4));
        }
        finally
        {
            db.ChangeTracker.Clear();
            await db.Venues.Where(value => value.Id == originalId || value.Id == validId || value.Id == duplicateId).ExecuteDeleteAsync();
        }
    }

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
        Assert.Contains(migrations, migration => migration.EndsWith("_AddStaffSessions", StringComparison.Ordinal));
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
