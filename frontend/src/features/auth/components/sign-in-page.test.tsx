import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, test, vi } from "vitest";

import { SignInPage } from "./sign-in-page";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

// Spec 0003 AC-5 and spec 0004 AC-5 (F4): a failed login focuses the
// localized error and clears the password, even when the server sends details.
test.each([
  [401, "invalid_credentials", "E-mail adresa ili lozinka nisu ispravni."],
  [403, "account_unavailable", "Ovaj korisnički račun trenutno nije dostupan."],
  [500, undefined, "Prijava trenutno nije uspjela. Pokušajte ponovo."],
])(
  "handles sign-in failure %i without retaining the password",
  async (status, code, message) => {
    const fetch = vi
      .fn()
      .mockImplementationOnce(() =>
        Response.json({
          csrfTokenHeaderName: "X-CSRF-TOKEN",
          requestToken: "test-csrf",
        }),
      )
      .mockImplementationOnce(() =>
        Response.json({ code, detail: "Private diagnostic" }, { status }),
      );
    vi.stubGlobal("fetch", fetch);
    vi.stubGlobal("playerPerformanceTheme", {
      getSnapshot: () => theme,
      subscribe: () => () => {},
      setMode: vi.fn(),
    });

    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <SignInPage />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    const email = screen.getByRole("textbox", { name: "E-mail adresa" });
    const password = screen.getByLabelText(/^Lozinka/, { selector: "input" });
    expect(password).toHaveAccessibleName("Lozinka");
    fireEvent.change(email, { target: { value: "staff@example.test" } });
    fireEvent.change(password, { target: { value: "ExamplePassword!" } });
    fireEvent.click(screen.getByRole("button", { name: "Prijavi se" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(message);
    expect(alert).not.toHaveTextContent("Private diagnostic");
    expect(alert).toHaveAttribute("aria-live", "polite");
    expect(alert).toHaveFocus();
    expect(password).toHaveValue("");
    expect(email).toHaveValue("staff@example.test");
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls.map(([path]) => path)).toEqual([
      "/api/auth/csrf",
      "/api/auth/login",
    ]);
    expect(fetch.mock.calls[1][1].headers.get("X-CSRF-TOKEN")).toBe(
      "test-csrf",
    );
  },
);

const theme = { mode: "light", resolved: "light" } as const;
