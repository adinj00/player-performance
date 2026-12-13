import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { matchesApi } from "@/features/matches/api/matches-api";
import type {
  MatchReportStatisticsResponse,
  MatchResponse,
} from "@/features/matches/types/match";

import { StatisticsTab } from "./statistics-tab";

vi.mock("@/features/auth/hooks/use-session", () => ({
  useSession: () => ({ user: { primaryRole: "DATA_OPERATOR" } }),
}));
vi.mock("@/features/matches/api/matches-api", () => ({
  matchesApi: {
    getReport: vi.fn(async () => ({ id: "report" })),
    getStatistics: vi.fn(),
    saveStatistics: vi.fn(),
  },
}));

afterEach(cleanup);

test("numeric errors identify the affected cells and edited statistics can still be saved", async () => {
  const reference = { id: "club", name: "Klub" };
  const match: MatchResponse = {
    id: "match",
    season: reference,
    competition: reference,
    team: reference,
    opponent: reference,
    venue: null,
    kickoffAtUtc: "",
    round: null,
    locationType: "HOME",
    status: "PLAYED",
    teamScore: 0,
    opponentScore: 0,
    isArchived: false,
    createdAtUtc: "",
    updatedAtUtc: "",
  };
  const statistics: MatchReportStatisticsResponse = {
    reportId: "report",
    matchId: match.id,
    reportStatus: "DRAFT",
    appliedTrackingLevel: "BASIC",
    enabledPlayerFields: ["goals", "assists"],
    enabledGoalkeeperFields: ["saves", "goalsConceded", "cleanSheet"],
    appearances: [
      {
        playerMatchAppearanceId: "appearance",
        playerId: "keeper",
        firstName: "Amar",
        lastName: "Hadžić",
        preferredName: null,
        minutesPlayed: 90,
      },
    ],
    playerStatistics: [],
    goalkeeperStatistics: [
      {
        playerMatchAppearanceId: "appearance",
        isComplete: false,
        saves: 1,
        goalsConceded: null,
        cleanSheet: null,
        penaltySaves: null,
      },
    ],
    isComplete: false,
    canEditStatistics: true,
  };
  vi.mocked(matchesApi.getStatistics).mockResolvedValue(statistics);
  vi.mocked(matchesApi.saveStatistics).mockImplementation(
    async (_, payload) => {
      const saved = {
        ...statistics,
        playerStatistics: payload.playerStatistics.map((row) => ({
          ...row,
          isComplete: false,
        })),
        goalkeeperStatistics: [
          {
            ...statistics.goalkeeperStatistics[0],
            saves: Number(payload.goalkeeperStatistics[0].saves),
          },
        ],
      };
      vi.mocked(matchesApi.getStatistics).mockResolvedValue(saved);
      return saved;
    },
  );

  render(
    <QueryClientProvider client={new QueryClient()}>
      <StatisticsTab match={match} />
    </QueryClientProvider>,
  );

  const edit = () => screen.findByRole("button", { name: "Uredi statistiku" });
  const save = () =>
    fireEvent.click(screen.getByRole("button", { name: "Sačuvaj statistiku" }));
  const showPlayers = () =>
    fireEvent.click(
      screen.getByRole("tab", { name: "Igrači (uključujući golmane)" }),
    );
  const showKeepers = () =>
    fireEvent.click(screen.getByRole("tab", { name: "Golmani (dodatno)" }));
  const input = (statistic: string) =>
    screen.getByRole("textbox", { name: `Amar Hadžić, ${statistic}` });
  const change = (statistic: string, value: string) =>
    fireEvent.change(input(statistic), { target: { value } });
  const summary =
    "Statističke vrijednosti moraju biti nenegativni cijeli brojevi.";
  const fieldError = "Unesite nenegativan cijeli broj.";

  fireEvent.click(await edit());
  change("Golovi", "invalid");
  change("Asistencije", "2");
  change("Asistencije", "");
  expect(input("Golovi")).not.toBeInvalid();
  showKeepers();
  change("Odbrane", "-1");
  save();

  expect(await screen.findByText(summary)).toBeVisible();
  await waitFor(() => expect(input("Odbrane")).toBeInvalid());
  expect(input("Odbrane")).toHaveAccessibleDescription(fieldError);
  expect(input("Primljeni golovi")).not.toBeInvalid();
  expect(matchesApi.saveStatistics).not.toHaveBeenCalled();

  showPlayers();
  expect(input("Golovi")).toHaveValue("invalid");
  expect(input("Golovi")).toBeInvalid();
  expect(input("Golovi")).toHaveAccessibleDescription(fieldError);
  expect(input("Asistencije")).not.toBeInvalid();
  change("Golovi", "0");
  expect(input("Golovi")).not.toBeInvalid();
  expect(input("Golovi")).not.toHaveAccessibleDescription();

  showKeepers();
  expect(input("Odbrane")).toHaveValue("-1");
  change("Odbrane", "5");
  expect(input("Odbrane")).not.toBeInvalid();
  save();

  await waitFor(() =>
    expect(matchesApi.saveStatistics).toHaveBeenCalledExactlyOnceWith(
      "report",
      {
        playerStatistics: [
          { playerMatchAppearanceId: "appearance", goals: 0, assists: null },
        ],
        goalkeeperStatistics: [
          {
            playerMatchAppearanceId: "appearance",
            saves: 5,
            goalsConceded: null,
            cleanSheet: null,
          },
        ],
      },
    ),
  );
  fireEvent.click(await edit());
  expect(input("Odbrane")).toHaveValue("5");
  showPlayers();
  expect(input("Golovi")).toHaveValue("0");
  expect(input("Asistencije")).toHaveValue("");
});
