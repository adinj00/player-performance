import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, test, vi } from "vitest";

import { PlayersPage } from "./players-page";

vi.mock("@/features/auth/hooks/use-session", () => ({
  useSession: () => ({ user: { primaryRole: "ADMIN" } }),
}));
vi.mock("@/features/settings/api", () => ({
  settingsApi: { listTeams: async () => [] },
}));
vi.mock("./api", () => ({
  playersApi: { list: async () => ({ items: [], totalCount: 0 }) },
}));

afterEach(cleanup);

test("player creation exposes required fields and links each invalid name to its error", async () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <PlayersPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );

  fireEvent.click(screen.getByRole("button", { name: "Novi igrač" }));
  const dialog = within(screen.getByRole("dialog", { name: "Novi igrač" }));
  const firstName = dialog.getByRole("textbox", { name: "Ime" });
  const lastName = dialog.getByRole("textbox", { name: "Prezime" });
  fireEvent.click(dialog.getByRole("button", { name: "Sačuvaj" }));

  await waitFor(() => expect(firstName).toHaveFocus());
  expect(dialog.getByText("* Obavezna polja")).toBeVisible();
  expect(firstName).toBeRequired();
  expect(lastName).toBeRequired();
  expect(
    dialog.getByRole("textbox", { name: "Preferirano ime" }),
  ).not.toBeRequired();
  expect(firstName).toBeInvalid();
  expect(firstName).toHaveAccessibleDescription("Unesite ime.");
  expect(lastName).toHaveAccessibleDescription("Unesite prezime.");

  fireEvent.change(firstName, { target: { value: "Amar" } });
  await waitFor(() => expect(firstName).not.toBeInvalid());
  expect(firstName).not.toHaveAttribute("aria-describedby");
  expect(lastName).toHaveAccessibleDescription("Unesite prezime.");
});
