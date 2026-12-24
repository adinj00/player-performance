using System.Data;
using Microsoft.EntityFrameworkCore;
using PlayerPerformance.Application.Auth;
using PlayerPerformance.Infrastructure.Persistence;

namespace PlayerPerformance.Infrastructure.Identity;

internal sealed class PostgresStaffSessionStore(AppDbContext db, TimeProvider clock) : IStaffSessionStore
{
    public async Task<bool> CreateAsync(NewStaffSession session, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.ReadCommitted, cancellationToken);
        foreach (var browserId in session.BrowserIds.Order())
        {
            await db.Database.ExecuteSqlAsync(
                $"SELECT pg_advisory_xact_lock(hashtextextended({browserId}::text, 0))", cancellationToken);
        }

        // Read the clock and the matching rows after waiting, in a fresh READ COMMITTED statement.
        var now = clock.GetUtcNow();
        if (now - session.CreatedUtc > TimeSpan.FromMinutes(5))
        {
            return false;
        }

        var laterSignInExists = await db.Set<StaffSession>()
            .FromSql($"SELECT * FROM staff_sessions WHERE browser_ids && {session.BrowserIds}")
            .AnyAsync(existing => existing.CreatedUtc > session.CreatedUtc, cancellationToken);
        if (laterSignInExists)
        {
            return false;
        }

        await db.Database.ExecuteSqlAsync($"""
            UPDATE staff_sessions SET ended_utc = {now}
            WHERE browser_ids && {session.BrowserIds} AND ended_utc IS NULL
            """, cancellationToken);
        await db.Database.ExecuteSqlAsync($"""
            INSERT INTO staff_sessions (id, user_id, browser_ids, created_utc, expires_utc)
            VALUES ({session.Id}, {session.UserId}, {session.BrowserIds}, {session.CreatedUtc}, {session.ExpiresUtc})
            """, cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return true;
    }

    public Task<bool> IsLiveAsync(Guid id, Guid userId, CancellationToken cancellationToken)
    {
        var now = clock.GetUtcNow();
        return db.Set<StaffSession>().AnyAsync(session =>
            session.Id == id && session.UserId == userId && session.EndedUtc == null && session.ExpiresUtc > now,
            cancellationToken);
    }

    public async Task<bool> RenewAsync(Guid id, Guid userId, TimeSpan lifetime, CancellationToken cancellationToken)
    {
        var now = clock.GetUtcNow();
        var expiresUtc = now + lifetime;
        var changed = await db.Database.ExecuteSqlAsync($"""
            UPDATE staff_sessions SET expires_utc = GREATEST(expires_utc, {expiresUtc})
            WHERE id = {id} AND user_id = {userId} AND ended_utc IS NULL AND expires_utc > {now}
            """, cancellationToken);
        return changed != 0;
    }

    public Task EndAsync(Guid id, CancellationToken cancellationToken)
    {
        var now = clock.GetUtcNow();
        return db.Database.ExecuteSqlAsync($"""
            UPDATE staff_sessions SET ended_utc = {now} WHERE id = {id} AND ended_utc IS NULL
            """, cancellationToken);
    }

    public Task CleanUpAsync(Guid userId, CancellationToken cancellationToken)
    {
        var cutoff = clock.GetUtcNow() - TimeSpan.FromHours(1);
        return db.Database.ExecuteSqlAsync($"""
            DELETE FROM staff_sessions WHERE id IN (
                SELECT id FROM staff_sessions
                WHERE user_id = {userId} AND (ended_utc < {cutoff} OR expires_utc < {cutoff})
                FOR UPDATE SKIP LOCKED
            )
            """, cancellationToken);
    }
}
