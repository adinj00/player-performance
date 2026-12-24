using PlayerPerformance.Application.Auth;

namespace PlayerPerformance.IntegrationTests;

internal sealed class InMemoryStaffSessionStore(TimeProvider clock) : IStaffSessionStore
{
    private sealed record Entry(NewStaffSession Session, DateTimeOffset? EndedUtc = null);

    private readonly Dictionary<Guid, Entry> entries = [];
    private readonly Lock gate = new();

    public Func<NewStaffSession, Task> BeforeCreateAsync { get; set; } = _ => Task.CompletedTask;
    public bool FailEnd { get; set; }
    public bool FailCleanUp { get; set; }

    public async Task<bool> CreateAsync(NewStaffSession session, CancellationToken cancellationToken)
    {
        await BeforeCreateAsync(session);
        lock (gate)
        {
            var now = clock.GetUtcNow();
            var matching = entries.Values.Where(entry => entry.Session.BrowserIds.Intersect(session.BrowserIds).Any()).ToArray();
            if (now - session.CreatedUtc > TimeSpan.FromMinutes(5) || matching.Any(entry => entry.Session.CreatedUtc > session.CreatedUtc))
            {
                return false;
            }

            foreach (var entry in matching.Where(entry => entry.EndedUtc is null))
            {
                entries[entry.Session.Id] = entry with { EndedUtc = now };
            }

            entries.Add(session.Id, new Entry(session));
            return true;
        }
    }

    public Task<bool> IsLiveAsync(Guid id, Guid userId, CancellationToken cancellationToken)
    {
        lock (gate)
        {
            return Task.FromResult(LiveEntry(id, userId, clock.GetUtcNow()) is not null);
        }
    }

    public Task<bool> RenewAsync(Guid id, Guid userId, TimeSpan lifetime, CancellationToken cancellationToken)
    {
        lock (gate)
        {
            var now = clock.GetUtcNow();
            var entry = LiveEntry(id, userId, now);
            if (entry is null)
                return Task.FromResult(false);

            if (now + lifetime > entry.Session.ExpiresUtc)
            {
                entries[id] = entry with { Session = entry.Session with { ExpiresUtc = now + lifetime } };
            }

            return Task.FromResult(true);
        }
    }

    public Task EndAsync(Guid id, CancellationToken cancellationToken)
    {
        if (FailEnd)
            throw new InvalidOperationException("Synthetic session end failure.");
        lock (gate)
        {
            if (entries.TryGetValue(id, out var entry) && entry.EndedUtc is null)
            {
                entries[id] = entry with { EndedUtc = clock.GetUtcNow() };
            }
        }

        return Task.CompletedTask;
    }

    public Task CleanUpAsync(Guid userId, CancellationToken cancellationToken)
    {
        if (FailCleanUp)
            throw new InvalidOperationException("Synthetic session cleanup failure.");
        lock (gate)
        {
            var cutoff = clock.GetUtcNow() - TimeSpan.FromHours(1);
            var obsolete = entries.Values.Where(entry => entry.Session.UserId == userId &&
                (entry.EndedUtc < cutoff || entry.Session.ExpiresUtc < cutoff)).ToArray();
            foreach (var entry in obsolete)
                entries.Remove(entry.Session.Id);
        }

        return Task.CompletedTask;
    }

    public void Remove(Guid id)
    {
        lock (gate)
            entries.Remove(id);
    }

    public NewStaffSession Get(Guid id)
    {
        lock (gate)
            return entries[id].Session;
    }

    private Entry? LiveEntry(Guid id, Guid userId, DateTimeOffset now) =>
        entries.TryGetValue(id, out var entry) && entry.Session.UserId == userId &&
        entry.EndedUtc is null && entry.Session.ExpiresUtc > now ? entry : null;
}
