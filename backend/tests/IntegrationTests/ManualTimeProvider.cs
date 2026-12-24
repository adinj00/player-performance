namespace PlayerPerformance.IntegrationTests;

internal sealed class ManualTimeProvider : TimeProvider
{
    private long ticks = new DateTime(2026, 12, 23, 12, 0, 0, DateTimeKind.Utc).Ticks;

    public override DateTimeOffset GetUtcNow() => new(Interlocked.Read(ref ticks), TimeSpan.Zero);

    public void Advance(TimeSpan elapsed) => Interlocked.Add(ref ticks, elapsed.Ticks);
}
