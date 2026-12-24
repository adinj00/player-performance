import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { useState } from "react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, expect, test, vi } from "vitest";

import type { SessionResponse } from "@/features/auth/types/session";

import { AppShell } from "./app-shell";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function ReportDraft() {
  const { pathname, search } = useLocation();
  const [goals, setGoals] = useState("");
  return (
    <>
      <output aria-label="Otvorena stranica">{pathname + search}</output>
      <label>
        Golovi
        <input
          value={goals}
          onChange={(event) => setGoals(event.target.value)}
        />
      </label>
    </>
  );
}

// Spec 0004 AC-4 (F1): focus, route and draft survive the mobile theme flow.
// Actual page and grid scrolling are covered by the retained Chromium journey.
test("mobile navigation returns focus and retains the draft when switching themes", async () => {
  const light = { mode: "light", resolved: "light" } as const;
  const dark = { mode: "dark", resolved: "dark" } as const;
  const themeChanges = new EventTarget();
  let theme: typeof light | typeof dark = light;
  vi.stubGlobal("playerPerformanceTheme", {
    getSnapshot: () => theme,
    subscribe: (listener: () => void) => {
      themeChanges.addEventListener("change", listener);
      return () => themeChanges.removeEventListener("change", listener);
    },
    setMode: (mode: string) => {
      if (mode === "dark") {
        theme = dark;
        themeChanges.dispatchEvent(new Event("change"));
      }
    },
  });
  const session: SessionResponse = {
    isAuthenticated: true,
    sessionKey: "operator-session",
    user: {
      id: "operator",
      email: "operator@example.test",
      accountStatus: "ACTIVE",
      mustChangePassword: false,
      primaryRole: "DATA_OPERATOR",
      permissions: {
        canImportData: false,
        canVerifyReports: false,
        canViewMedicalDetails: false,
      },
      teamScope: { type: "ALL", selectedTeamIds: [] },
    },
  };
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json(session)),
  );
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={["/matches/report?tab=statistics"]}>
        <AppShell>
          <ReportDraft />
        </AppShell>
      </MemoryRouter>
    </QueryClientProvider>,
  );

  fireEvent.change(screen.getByRole("textbox", { name: "Golovi" }), {
    target: { value: "4" },
  });
  const open = screen.getByRole("button", { name: "Otvori navigaciju" });
  open.focus();
  fireEvent.click(open);
  const navigation = within(
    await screen.findByRole("dialog", { name: "Navigacija aplikacije" }),
  );

  const userMenu = await navigation.findByRole("button", {
    name: "Otvori korisnički meni za operator@example.test",
  });
  fireEvent.click(userMenu);
  fireEvent.click(await screen.findByRole("menuitemradio", { name: "Tamna" }));
  await waitFor(() => expect(theme).toBe(dark));
  fireEvent.click(
    navigation.getByRole("button", { name: "Zatvori navigaciju" }),
  );

  await waitFor(() => expect(open).toHaveFocus());
  expect(screen.getByRole("textbox", { name: "Golovi" })).toHaveValue("4");
  expect(screen.getByLabelText("Otvorena stranica")).toHaveTextContent(
    "/matches/report?tab=statistics",
  );
});
