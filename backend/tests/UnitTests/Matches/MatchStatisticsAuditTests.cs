using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using PlayerPerformance.Application;
using PlayerPerformance.Application.Abstractions.Time;
using PlayerPerformance.Application.Auditing;
using PlayerPerformance.Application.Authorization;
using PlayerPerformance.Application.Matches;
using PlayerPerformance.Domain.Auditing;
using PlayerPerformance.Domain.Matches;
using PlayerPerformance.Domain.Staff;
using PlayerPerformance.Domain.Teams;

namespace PlayerPerformance.UnitTests.Matches;

public sealed class MatchStatisticsAuditTests
{
    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task UpdatingExistingStatistics_PreservesPreviousAuditValues_AndRepeatedSaveIsNoOp(bool updateGoalkeeper)
    {
        var created = new DateTime(2026, 8, 15, 18, 0, 0, DateTimeKind.Utc);
        var changed = created.AddMinutes(5);
        var actorId = Guid.NewGuid();
        var match = Match.Create(Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid(), null, created, null, MatchLocationType.HOME, created);
        match.UpdateMetadata(match.SeasonId, match.CompetitionId, match.OpponentId, null, created, null, MatchLocationType.HOME, MatchStatus.PLAYED, 1, 0, created);
        var report = MatchReport.Create(Guid.NewGuid(), match.Id, actorId, created);
        report.ApplyTrackingLevel(TeamTrackingLevel.FULL, created);
        var appearance = PlayerMatchAppearance.Create(Guid.NewGuid(), match.Id, Guid.NewGuid(), 90, created);
        var player = PlayerMatchStats.Create(Guid.NewGuid(), report.Id, appearance.Id, created);
        player.Update(new(1, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null), created);
        var goalkeeper = GoalkeeperMatchStats.Create(Guid.NewGuid(), report.Id, appearance.Id, created);
        goalkeeper.Update(new(3, null, null, null), created);
        var repository = new StatisticsRepository(new(report, match, TeamTrackingLevel.FULL, [appearance], [player], [goalkeeper]));
        var audit = new AuditWriter();
        var services = new ServiceCollection().AddApplication();
        services.AddSingleton<IMatchStatisticsRepository>(repository);
        services.AddSingleton<IAuditWriter>(audit);
        services.AddSingleton<ICurrentUserAccess>(new CurrentAccess(actorId));
        services.AddSingleton<ISystemClock>(new FixedClock(changed));
        using var provider = services.BuildServiceProvider();
        using var scope = provider.CreateScope();
        var service = scope.ServiceProvider.GetRequiredService<IMatchStatisticsService>();
        var request = new SaveMatchReportStatisticsRequest(
            [new(appearance.Id, updateGoalkeeper ? 1 : 2, updateGoalkeeper ? null : 0, null, null, null, null, null, null, null, null, null, null, null, null, null, null)],
            [new(appearance.Id, updateGoalkeeper ? 5 : 3, null, updateGoalkeeper ? false : null, updateGoalkeeper ? 0 : null)]);

        var result = await service.SaveAsync(report.Id, request, CancellationToken.None);

        Assert.True(result.IsSuccess);
        var entry = Assert.Single(audit.Entries);
        using var before = JsonDocument.Parse(entry.PreviousValuesJson);
        using var after = JsonDocument.Parse(entry.NewValuesJson);
        var oldPlayer = Assert.Single(before.RootElement.GetProperty("playerStatistics").EnumerateArray());
        var oldGoalkeeper = Assert.Single(before.RootElement.GetProperty("goalkeeperStatistics").EnumerateArray());
        Assert.Equal(1, oldPlayer.GetProperty("goals").GetInt32());
        Assert.Equal(JsonValueKind.Null, oldPlayer.GetProperty("assists").ValueKind);
        Assert.Equal(3, oldGoalkeeper.GetProperty("saves").GetInt32());
        Assert.Equal(JsonValueKind.Null, oldGoalkeeper.GetProperty("cleanSheet").ValueKind);
        Assert.Equal(JsonValueKind.Null, oldGoalkeeper.GetProperty("penaltySaves").ValueKind);
        var newPlayer = Assert.Single(after.RootElement.GetProperty("playerStatistics").EnumerateArray());
        var newGoalkeeper = Assert.Single(after.RootElement.GetProperty("goalkeeperStatistics").EnumerateArray());
        Assert.Equal(updateGoalkeeper ? 1 : 2, newPlayer.GetProperty("goals").GetInt32());
        Assert.Equal(updateGoalkeeper ? JsonValueKind.Null : JsonValueKind.Number, newPlayer.GetProperty("assists").ValueKind);
        if (!updateGoalkeeper)
            Assert.Equal(0, newPlayer.GetProperty("assists").GetInt32());
        Assert.Equal(updateGoalkeeper ? 5 : 3, newGoalkeeper.GetProperty("saves").GetInt32());
        Assert.Equal(updateGoalkeeper ? JsonValueKind.False : JsonValueKind.Null, newGoalkeeper.GetProperty("cleanSheet").ValueKind);
        if (updateGoalkeeper)
            Assert.Equal(0, newGoalkeeper.GetProperty("penaltySaves").GetInt32());
        Assert.Equal(appearance.Id, oldPlayer.GetProperty("playerMatchAppearanceId").GetGuid());
        Assert.Equal(appearance.Id, oldGoalkeeper.GetProperty("playerMatchAppearanceId").GetGuid());
        Assert.Equal("FULL", before.RootElement.GetProperty("appliedTrackingLevel").GetString());
        Assert.Equal("FULL", after.RootElement.GetProperty("appliedTrackingLevel").GetString());
        Assert.Equal(actorId, entry.ActorUserId);
        Assert.Equal(AuditActions.MatchReportStatisticsUpdated, entry.Action);
        Assert.Equal(AuditEntityTypes.MatchReport, entry.EntityType);
        Assert.Equal(report.Id, entry.EntityId);
        Assert.Equal(changed, entry.OccurredAtUtc);
        Assert.Equal(1, repository.SaveCount);
        Assert.Equal(updateGoalkeeper ? 1 : 2, player.Goals);
        Assert.Equal(updateGoalkeeper ? 5 : 3, goalkeeper.Saves);
        Assert.Equal(changed, updateGoalkeeper ? goalkeeper.UpdatedAtUtc : player.UpdatedAtUtc);

        Assert.True((await service.SaveAsync(report.Id, request, CancellationToken.None)).IsSuccess);
        Assert.Single(audit.Entries);
        Assert.Equal(1, repository.SaveCount);
    }

    private sealed class StatisticsRepository(MatchStatisticsAggregate aggregate) : IMatchStatisticsRepository
    {
        public int SaveCount { get; private set; }
        public Task<MatchStatisticsAggregate?> GetAggregateAsync(Guid reportId, CancellationToken ct) => Task.FromResult<MatchStatisticsAggregate?>(aggregate);
        public Task<MatchStatisticsReadModel?> GetReadAsync(Guid reportId, IReadOnlyCollection<Guid>? scope, CancellationToken ct) => Task.FromResult<MatchStatisticsReadModel?>(new(
            aggregate.Report, aggregate.Match, aggregate.TeamTrackingLevel,
            aggregate.Appearances.Select(value => new MatchStatisticsAppearanceReadModel(value, "Synthetic", "Player", null)).ToArray(),
            aggregate.PlayerStatistics, aggregate.GoalkeeperStatistics));
        public void Add(PlayerMatchStats stats) => throw new NotSupportedException();
        public void Add(GoalkeeperMatchStats stats) => throw new NotSupportedException();
        public void Remove(GoalkeeperMatchStats stats) => throw new NotSupportedException();
        public Task SaveChangesAsync(CancellationToken ct) { SaveCount++; return Task.CompletedTask; }
    }

    private sealed class AuditWriter : IAuditWriter
    {
        public List<AuditWrite> Entries { get; } = [];
        public void Add(AuditWrite entry) => Entries.Add(entry);
    }

    private sealed class FixedClock(DateTime utcNow) : ISystemClock { public DateTime UtcNow => utcNow; }
    private sealed class CurrentAccess(Guid actorId) : ICurrentUserAccess
    {
        public Task<CurrentUserAccess> GetAsync(CancellationToken cancellationToken = default) => Task.FromResult(new CurrentUserAccess(actorId, true, true, StaffRole.ADMIN, StaffPermissions.All, TeamScopeType.ALL_TEAMS, []));
        public Task<CurrentUserAccess> GetForUserAsync(Guid userId, CancellationToken cancellationToken = default) => GetAsync(cancellationToken);
    }
}
