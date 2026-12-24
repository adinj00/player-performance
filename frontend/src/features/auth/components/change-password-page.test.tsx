import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, test, vi } from "vitest";

import { ChangePasswordPage } from "./change-password-page";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

// Feature 2: the temporary password cannot be kept as the new password.
test("rejects the current password as the new password before sending it", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  vi.stubGlobal("playerPerformanceTheme", {
    getSnapshot: () => theme,
    subscribe: () => () => {},
    setMode: vi.fn(),
  });

  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <ChangePasswordPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );

  for (const label of [
    /^Trenutna lozinka/,
    /^Nova lozinka/,
    /^Potvrdi novu lozinku/,
  ]) {
    fireEvent.change(screen.getByLabelText(label, { selector: "input" }), {
      target: { value: "Temporary!Pass123" },
    });
  }
  fireEvent.click(screen.getByRole("button", { name: "Sačuvaj novu lozinku" }));

  expect(
    await screen.findByText("Nova lozinka mora se razlikovati od trenutne."),
  ).toBeInTheDocument();
  expect(fetch).not.toHaveBeenCalled();
});

const theme = { mode: "light", resolved: "light" } as const;
