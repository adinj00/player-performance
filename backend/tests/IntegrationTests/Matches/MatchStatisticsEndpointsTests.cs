using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using PlayerPerformance.Domain.Matches;
using PlayerPerformance.Domain.Players;
using PlayerPerformance.Domain.Staff;
using PlayerPerformance.Domain.Teams;
using PlayerPerformance.Infrastructure.Persistence;
using PlayerPerformance.Infrastructure.Staff;

namespace PlayerPerformance.IntegrationTests.Matches;

public sealed class MatchStatisticsEndpointsTests
{
    // Spec 0005 AC-5: the same scoped write must fail without CSRF and persist with a valid token.
    [Fact]
    public async Task PutStatistics_RejectsMissingCsrfWithoutChangingStoredValues()
    {
        const string password = "Temporary!Pass123";
        await using var factory = new IdentityTestApplicationFactory();
        var user = await factory.CreateUserAsync("statistics.csrf@example.test", password);
        var (reportId, appearanceId) = await SeedAsync(factory, user.Id);
        using var client = factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            BaseAddress = new Uri("https://localhost")
        });

        using var login = new HttpRequestMessage(HttpMethod.Post, "/api/auth/login")
        {
            Content = JsonContent.Create(new { user.Email, password })
        };
        login.Headers.Add("X-CSRF-TOKEN", await GetCsrfTokenAsync(client));
        using var loginResponse = await client.SendAsync(login);
        Assert.Equal(HttpStatusCode.OK, loginResponse.StatusCode);

        var route = $"/api/match-reports/{reportId}/statistics";
        var update = new
        {
            playerStatistics = new[] { new { playerMatchAppearanceId = appearanceId, goals = 2, assists = (int?)null } },
            goalkeeperStatistics = Array.Empty<object>()
        };

        using var rejected = await client.PutAsJsonAsync(route, update);
        Assert.Equal(HttpStatusCode.BadRequest, rejected.StatusCode);
        var problem = await rejected.Content.ReadFromJsonAsync<ProblemDetails>();
        Assert.Equal("Invalid CSRF token", problem?.Title);
        await AssertStatisticsAsync(client, route, appearanceId, expectedGoals: 1);

        using var authorized = new HttpRequestMessage(HttpMethod.Put, route) { Content = JsonContent.Create(update) };
        authorized.Headers.Add("X-CSRF-TOKEN", await GetCsrfTokenAsync(client));
        using var saved = await client.SendAsync(authorized);
        Assert.Equal(HttpStatusCode.OK, saved.StatusCode);
        await AssertStatisticsAsync(client, route, appearanceId, expectedGoals: 2);
    }

    private static async Task<(Guid ReportId, Guid AppearanceId)> SeedAsync(IdentityTestApplicationFactory factory, Guid userId)
    {
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var now = new DateTime(2026, 8, 15, 17, 30, 0, DateTimeKind.Utc);
        var team = Team.Create(Guid.NewGuid(), "U19", "U19", TeamTrackingLevel.BASIC, 1, now);
        var player = Player.Create(Guid.NewGuid(), "Amar", "Hadžić", null, null, now);
        var match = Match.Create(Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid(), team.Id, Guid.NewGuid(), null, now, null, MatchLocationType.HOME, now);
        match.UpdateMetadata(match.SeasonId, match.CompetitionId, match.OpponentId, null, now, null, MatchLocationType.HOME, MatchStatus.PLAYED, 1, 0, now);
        var report = MatchReport.Create(Guid.NewGuid(), match.Id, userId, now);
        report.ApplyTrackingLevel(TeamTrackingLevel.BASIC, now);
        var appearance = PlayerMatchAppearance.Create(Guid.NewGuid(), match.Id, player.Id, 90, now);
        var statistics = PlayerMatchStats.Create(Guid.NewGuid(), report.Id, appearance.Id, now);
        statistics.Update(new(1, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null), now);

        db.Teams.Add(team);
        db.Players.Add(player);
        db.Matches.Add(match);
        db.MatchReports.Add(report);
        db.PlayerMatchAppearances.Add(appearance);
        db.PlayerMatchStats.Add(statistics);
        db.StaffAccessProfiles.Add(new StaffAccessProfile
        {
            UserId = userId,
            PrimaryRole = StaffRole.DATA_OPERATOR,
            TeamScopeType = TeamScopeType.SELECTED_TEAMS,
            CreatedUtc = now
        });
        db.StaffTeamScopes.Add(new StaffTeamScope { UserId = userId, TeamId = team.Id, CreatedUtc = now });
        await db.SaveChangesAsync();
        return (report.Id, appearance.Id);
    }

    private static async Task<string> GetCsrfTokenAsync(HttpClient client)
    {
        var csrf = await client.GetFromJsonAsync<JsonElement>("/api/auth/csrf");
        return csrf.GetProperty("requestToken").GetString()!;
    }

    private static async Task AssertStatisticsAsync(HttpClient client, string route, Guid appearanceId, int expectedGoals)
    {
        var statistics = await client.GetFromJsonAsync<JsonElement>(route);
        var row = Assert.Single(statistics.GetProperty("playerStatistics").EnumerateArray());
        Assert.Equal(appearanceId, row.GetProperty("playerMatchAppearanceId").GetGuid());
        Assert.Equal(expectedGoals, row.GetProperty("goals").GetInt32());
        Assert.Equal(JsonValueKind.Null, row.GetProperty("assists").ValueKind);
    }
}
