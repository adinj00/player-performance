using System.Data;
using System.Data.Common;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.DependencyInjection;
using PlayerPerformance.Application.Auth;
using PlayerPerformance.Infrastructure.Persistence;

namespace PlayerPerformance.IntegrationTests;

[Trait("Category", "PostgreSql")]
public sealed class PostgreSqlStaffSessionTests
{
    private static readonly TimeSpan Lifetime = TimeSpan.FromHours(8);
    private static readonly CancellationToken Token = CancellationToken.None;

    [PostgreSqlFact]
    public async Task UnendedSessionIsLiveBeforeExpiryAndRefusedAtAndAfterExpiry()
    {
        // Covers AC-4 and AC-11.
        var clock = new ManualTimeProvider();
        using var factory = new PostgreSqlApplicationFactory(clock);
        var user = await CreateUserAsync(factory);
        await using var connection = new Connection(factory.Services);
        var session = NewSession(user, clock.GetUtcNow(), [Guid.NewGuid()]);
        Assert.True(await connection.Store.CreateAsync(session, Token));

        var step = TimeSpan.FromMicroseconds(1);
        clock.Advance(Lifetime - step);
        Assert.True(await connection.Store.IsLiveAsync(session.Id, user, Token));

        clock.Advance(step);
        Assert.False(await connection.Store.IsLiveAsync(session.Id, user, Token));
        Assert.False(await connection.Store.RenewAsync(session.Id, user, Lifetime, Token));

        clock.Advance(step);
        Assert.False(await connection.Store.IsLiveAsync(session.Id, user, Token));
        Assert.False(await connection.Store.RenewAsync(session.Id, user, Lifetime, Token));
        Assert.Equal(new StoredSession(session.ExpiresUtc, null), await ReadAsync(connection.Db, session.Id));
    }

    [PostgreSqlFact]
    public async Task OnlyTheOwningAccountCanValidateAndRenewALiveSession()
    {
        // Covers the account match required by spec 0006 for validation and renewal (AC-4).
        var clock = new ManualTimeProvider();
        using var factory = new PostgreSqlApplicationFactory(clock);
        var owner = await CreateUserAsync(factory);
        var otherUser = await CreateUserAsync(factory);
        await using var connection = new Connection(factory.Services);
        var session = NewSession(owner, clock.GetUtcNow(), [Guid.NewGuid()]);
        Assert.True(await connection.Store.CreateAsync(session, Token));
        clock.Advance(TimeSpan.FromHours(5));

        Assert.True(await connection.Store.IsLiveAsync(session.Id, owner, Token));
        Assert.False(await connection.Store.IsLiveAsync(session.Id, otherUser, Token));
        Assert.False(await connection.Store.RenewAsync(session.Id, otherUser, Lifetime, Token));
        Assert.Equal(new StoredSession(session.ExpiresUtc, null), await ReadAsync(connection.Db, session.Id));

        Assert.True(await connection.Store.RenewAsync(session.Id, owner, Lifetime, Token));
        Assert.Equal(new StoredSession(clock.GetUtcNow() + Lifetime, null), await ReadAsync(connection.Db, session.Id));
    }

    [PostgreSqlFact]
    public async Task EndAndRenewSerializeInBothOrdersAndTheEndTimeIsPreserved()
    {
        var clock = new ManualTimeProvider();
        using var factory = new PostgreSqlApplicationFactory(clock);
        var user = await CreateUserAsync(factory);
        await using var first = new Connection(factory.Services);
        await using var second = new Connection(factory.Services);
        var secondPid = await second.OpenAsync();

        foreach (var endFirst in new[] { true, false })
        {
            var session = NewSession(user, clock.GetUtcNow(), [Guid.NewGuid()]);
            Assert.True(await first.Store.CreateAsync(session, Token));
            clock.Advance(TimeSpan.FromHours(5));
            var endedAt = clock.GetUtcNow();
            using var transaction = await first.Db.Database.BeginTransactionAsync(IsolationLevel.ReadCommitted);
            Task secondOperation;
            Task<bool>? renewal = null;
            if (endFirst)
            {
                await first.Store.EndAsync(session.Id, Token);
                secondOperation = renewal = second.Store.RenewAsync(session.Id, user, Lifetime, Token);
            }
            else
            {
                Assert.True(await first.Store.RenewAsync(session.Id, user, Lifetime, Token));
                secondOperation = second.Store.EndAsync(session.Id, Token);
            }

            await WaitForLockAsync(factory.Services, secondPid, secondOperation);
            await transaction.CommitAsync();
            await secondOperation;
            if (renewal is not null)
                Assert.False(await renewal);

            clock.Advance(TimeSpan.FromMinutes(1));
            await first.Store.EndAsync(session.Id, Token);
            Assert.False(await first.Store.IsLiveAsync(session.Id, user, Token));
            var stored = await ReadAsync(first.Db, session.Id);
            Assert.Equal(endedAt, stored!.EndedUtc);
            Assert.Equal(endFirst ? session.ExpiresUtc : endedAt + Lifetime, stored.ExpiresUtc);
        }
    }

    [PostgreSqlFact]
    public async Task ConcurrentRenewalsKeepTheGreatestExpiryAndNeverReviveAnExpiredOrMissingRow()
    {
        var clock = new ManualTimeProvider();
        using var factory = new PostgreSqlApplicationFactory(clock);
        var user = await CreateUserAsync(factory);
        await using var first = new Connection(factory.Services);
        await using var second = new Connection(factory.Services);
        var secondPid = await second.OpenAsync();
        var session = NewSession(user, clock.GetUtcNow(), [Guid.NewGuid()]);
        Assert.True(await first.Store.CreateAsync(session, Token));
        clock.Advance(TimeSpan.FromHours(5));
        var laterExpiry = clock.GetUtcNow() + Lifetime;

        using var transaction = await first.Db.Database.BeginTransactionAsync(IsolationLevel.ReadCommitted);
        Assert.True(await first.Store.RenewAsync(session.Id, user, Lifetime, Token));
        // The competing proposal is earlier, even though its UPDATE will finish second.
        var earlier = second.Store.RenewAsync(session.Id, user, Lifetime - TimeSpan.FromMinutes(1), Token);
        await WaitForLockAsync(factory.Services, secondPid, earlier);
        await transaction.CommitAsync();
        Assert.True(await earlier);
        Assert.Equal(laterExpiry, (await ReadAsync(first.Db, session.Id))!.ExpiresUtc);

        clock.Advance(Lifetime);
        Assert.False(await first.Store.RenewAsync(session.Id, user, Lifetime, Token));
        var missing = Guid.NewGuid();
        Assert.False(await second.Store.RenewAsync(missing, user, Lifetime, Token));
        Assert.Equal(laterExpiry, (await ReadAsync(first.Db, session.Id))!.ExpiresUtc);
        Assert.Null(await ReadAsync(second.Db, missing));
    }

    [PostgreSqlFact]
    public async Task CleanupSkipsLockedRowsAndRunsAlongsideRenewalCleanupAndSignIn()
    {
        var clock = new ManualTimeProvider();
        using var factory = new PostgreSqlApplicationFactory(clock);
        var user = await CreateUserAsync(factory);
        var otherUser = await CreateUserAsync(factory);
        await using var first = new Connection(factory.Services);
        await using var second = new Connection(factory.Services);
        var expired = NewSession(user, clock.GetUtcNow(), [Guid.NewGuid()]);
        var oldEnded = NewSession(user, clock.GetUtcNow(), [Guid.NewGuid()]);
        var other = NewSession(otherUser, clock.GetUtcNow(), [Guid.NewGuid()]);
        foreach (var session in new[] { expired, oldEnded, other })
        {
            Assert.True(await first.Store.CreateAsync(session, Token));
        }
        await first.Store.EndAsync(oldEnded.Id, Token);
        clock.Advance(TimeSpan.FromHours(9.5));
        var live = NewSession(user, clock.GetUtcNow(), [Guid.NewGuid()]);
        var recentlyExpired = NewSession(user, clock.GetUtcNow(), [Guid.NewGuid()]) with
        {
            ExpiresUtc = clock.GetUtcNow() - TimeSpan.FromMinutes(1)
        };
        var recentlyEnded = NewSession(user, clock.GetUtcNow(), [Guid.NewGuid()]);
        foreach (var session in new[] { live, recentlyExpired, recentlyEnded })
        {
            Assert.True(await first.Store.CreateAsync(session, Token));
        }
        await first.Store.EndAsync(recentlyEnded.Id, Token);

        using var held = await first.Db.Database.BeginTransactionAsync(IsolationLevel.ReadCommitted);
        Assert.True(await first.Store.RenewAsync(live.Id, user, Lifetime, Token));
        await first.Db.Database.ExecuteSqlAsync($"SELECT id FROM staff_sessions WHERE id = {expired.Id} FOR UPDATE");
        await second.Store.CleanUpAsync(user, Token).WaitAsync(TimeSpan.FromSeconds(5));
        Assert.NotNull(await ReadAsync(second.Db, expired.Id));
        Assert.Null(await ReadAsync(second.Db, oldEnded.Id));
        await held.CommitAsync();

        using var cleaning = await first.Db.Database.BeginTransactionAsync(IsolationLevel.ReadCommitted);
        await first.Store.CleanUpAsync(user, Token);
        await second.Store.CleanUpAsync(user, Token).WaitAsync(TimeSpan.FromSeconds(5));
        var replacement = NewSession(user, clock.GetUtcNow(), expired.BrowserIds);
        var secondPid = await second.OpenAsync();
        var creating = second.Store.CreateAsync(replacement, Token);
        await WaitForLockAsync(factory.Services, secondPid, creating);
        await cleaning.CommitAsync();
        Assert.True(await creating);
        Assert.False(await first.Store.RenewAsync(expired.Id, user, Lifetime, Token));
        Assert.Null(await ReadAsync(first.Db, expired.Id));
        Assert.True(await first.Store.IsLiveAsync(live.Id, user, Token));
        Assert.True(await first.Store.IsLiveAsync(replacement.Id, user, Token));
        foreach (var id in new[] { recentlyEnded.Id, recentlyExpired.Id, other.Id })
        {
            Assert.NotNull(await ReadAsync(first.Db, id));
        }
    }

    [PostgreSqlFact]
    public async Task ContendingSignInsWithOverlappingBrowserIdsKeepOnlyTheLastReceivedSession()
    {
        var clock = new ManualTimeProvider();
        using var factory = new PostgreSqlApplicationFactory(clock);
        var firstUser = await CreateUserAsync(factory);
        var nextUser = await CreateUserAsync(factory);
        await using var gate = new Connection(factory.Services);
        await using var first = new Connection(factory.Services);
        await using var second = new Connection(factory.Services);
        var firstPid = await first.OpenAsync();
        var secondPid = await second.OpenAsync();

        foreach (var earlierGetsLockFirst in new[] { true, false })
        {
            var shared = Guid.NewGuid();
            var earlier = NewSession(firstUser, clock.GetUtcNow(), [shared]);
            clock.Advance(TimeSpan.FromSeconds(1));
            var later = NewSession(nextUser, clock.GetUtcNow(), [shared, Guid.NewGuid()]);
            using var holding = await gate.Db.Database.BeginTransactionAsync(IsolationLevel.ReadCommitted);
            await gate.Db.Database.ExecuteSqlAsync($"SELECT pg_advisory_xact_lock(hashtextextended({shared}::text, 0))");

            var firstAttempt = first.Store.CreateAsync(earlierGetsLockFirst ? earlier : later, Token);
            await WaitForLockAsync(factory.Services, firstPid, firstAttempt);
            var secondAttempt = second.Store.CreateAsync(earlierGetsLockFirst ? later : earlier, Token);
            await WaitForLockAsync(factory.Services, secondPid, secondAttempt);
            await holding.CommitAsync();

            Assert.True(await firstAttempt);
            Assert.Equal(earlierGetsLockFirst, await secondAttempt);
            Assert.False(await first.Store.IsLiveAsync(earlier.Id, firstUser, Token));
            Assert.True(await first.Store.IsLiveAsync(later.Id, nextUser, Token));
        }

        var delayed = NewSession(firstUser, clock.GetUtcNow(), [Guid.NewGuid()]);
        using var holdDelayed = await gate.Db.Database.BeginTransactionAsync(IsolationLevel.ReadCommitted);
        await gate.Db.Database.ExecuteSqlAsync($"SELECT pg_advisory_xact_lock(hashtextextended({delayed.BrowserIds[0]}::text, 0))");
        var delayedAttempt = first.Store.CreateAsync(delayed, Token);
        await WaitForLockAsync(factory.Services, firstPid, delayedAttempt);
        clock.Advance(TimeSpan.FromMinutes(5) + TimeSpan.FromSeconds(1));
        await holdDelayed.CommitAsync();
        Assert.False(await delayedAttempt);
        Assert.Null(await ReadAsync(first.Db, delayed.Id));
    }

    [PostgreSqlFact]
    public async Task SignInEndsAnExpiredButUnendedRecordEvenWhenRenewalSampledTimeBeforeExpiry()
    {
        var clock = new ManualTimeProvider();
        var gate = new RenewalGate();
        using var factory = new PostgreSqlApplicationFactory(clock, gate);
        var user = await CreateUserAsync(factory);
        await using var first = new Connection(factory.Services);
        await using var second = new Connection(factory.Services);
        var existing = NewSession(user, clock.GetUtcNow(), [Guid.NewGuid()]);
        Assert.True(await first.Store.CreateAsync(existing, Token));

        clock.Advance(Lifetime - TimeSpan.FromSeconds(1));
        var renewing = second.Store.RenewAsync(existing.Id, user, Lifetime, Token);
        await gate.Started.Task.WaitAsync(TimeSpan.FromSeconds(10));
        NewStaffSession replacement;
        try
        {
            clock.Advance(TimeSpan.FromSeconds(2));
            replacement = NewSession(user, clock.GetUtcNow(), existing.BrowserIds);
            Assert.True(await first.Store.CreateAsync(replacement, Token));
        }
        finally
        {
            gate.Resume.SetResult();
        }
        Assert.False(await renewing);
        Assert.False(await second.Store.IsLiveAsync(existing.Id, user, Token));
        Assert.True(await second.Store.IsLiveAsync(replacement.Id, user, Token));
    }

    private static async Task<Guid> CreateUserAsync(PostgreSqlApplicationFactory factory) =>
        (await factory.CreateUserAsync($"session-{Guid.NewGuid():N}@example.test", "Temporary!Pass123")).Id;

    private static NewStaffSession NewSession(Guid user, DateTimeOffset received, Guid[] browserIds) =>
        new(Guid.NewGuid(), user, browserIds, received, received + Lifetime);

    private static Task<StoredSession?> ReadAsync(AppDbContext db, Guid id) => db.Database.SqlQuery<StoredSession>(
        $"""SELECT expires_utc AS "ExpiresUtc", ended_utc AS "EndedUtc" FROM staff_sessions WHERE id = {id}""")
        .SingleOrDefaultAsync();

    private static async Task WaitForLockAsync(IServiceProvider services, int pid, Task pending)
    {
        await using var monitor = new Connection(services);
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(8));
        while (!await monitor.Db.Database.SqlQuery<bool>(
            $"SELECT EXISTS (SELECT 1 FROM pg_stat_activity WHERE pid = {pid} AND wait_event_type = 'Lock') AS \"Value\"")
            .SingleAsync(timeout.Token))
        {
            if (pending.IsCompleted)
            {
                await pending;
                Assert.Fail("The competing PostgreSQL statement completed before acquiring its lock.");
            }
            await Task.Delay(20, timeout.Token);
        }
    }

    private sealed record StoredSession(DateTimeOffset ExpiresUtc, DateTimeOffset? EndedUtc);

    private sealed class RenewalGate : DbCommandInterceptor
    {
        public TaskCompletionSource Started { get; } = new(TaskCreationOptions.RunContinuationsAsynchronously);
        public TaskCompletionSource Resume { get; } = new(TaskCreationOptions.RunContinuationsAsynchronously);

        public override async ValueTask<InterceptionResult<int>> NonQueryExecutingAsync(DbCommand command,
            CommandEventData eventData, InterceptionResult<int> result, CancellationToken cancellationToken = default)
        {
            if (command.CommandText.StartsWith("UPDATE staff_sessions SET expires_utc", StringComparison.Ordinal))
            {
                Started.SetResult();
                await Resume.Task.WaitAsync(TimeSpan.FromSeconds(10), cancellationToken);
            }
            return result;
        }
    }

    private sealed class Connection(IServiceProvider services) : IAsyncDisposable
    {
        private readonly AsyncServiceScope scope = services.CreateAsyncScope();
        public AppDbContext Db => scope.ServiceProvider.GetRequiredService<AppDbContext>();
        public IStaffSessionStore Store => scope.ServiceProvider.GetRequiredService<IStaffSessionStore>();

        public async Task<int> OpenAsync()
        {
            await Db.Database.OpenConnectionAsync();
            return await Db.Database.SqlQuery<int>($"SELECT pg_backend_pid() AS \"Value\"").SingleAsync();
        }

        public ValueTask DisposeAsync() => scope.DisposeAsync();
    }
}
