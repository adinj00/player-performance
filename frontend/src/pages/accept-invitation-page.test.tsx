import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, expect, test, vi } from "vitest";

import { AcceptInvitationPage } from "./accept-invitation-page";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const lightTheme = { mode: "light", resolved: "light" } as const;

function CurrentSearch() {
  return <output aria-label="Trenutni upit">{useLocation().search}</output>;
}

// Spec 0004 AC-3, AC-5 and AC-8 (F3 and F7).
test("invitation describes password errors and submits the corrected values with the original token", async () => {
  const fetch = vi
    .fn()
    .mockImplementationOnce(() =>
      Response.json({ isAuthenticated: false, user: null }),
    )
    .mockImplementationOnce(() => new Response(null, { status: 204 }));
  vi.stubGlobal("fetch", fetch);
  vi.stubGlobal("playerPerformanceTheme", {
    getSnapshot: () => lightTheme,
    subscribe: () => () => {},
    setMode: vi.fn(),
  });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter
        initialEntries={[
          "/accept-invitation?email=invitee%40example.test&token=synthetic",
        ]}
      >
        <AcceptInvitationPage />
        <CurrentSearch />
      </MemoryRouter>
    </QueryClientProvider>,
  );

  const submit = await screen.findByRole("button", { name: "Postavi lozinku" });
  expect(screen.getByLabelText("Trenutni upit")).toBeEmptyDOMElement();
  expect(screen.getByText("* Obavezna polja")).toBeVisible();

  const password = screen.getByLabelText<HTMLInputElement>(/^Nova lozinka/, {
    selector: "input",
  });
  const confirmation = screen.getByLabelText(/^Potvrdite lozinku/, {
    selector: "input",
  });
  expect(password).toHaveAccessibleName("Nova lozinka");
  expect(confirmation).toHaveAccessibleName("Potvrdite lozinku");
  for (const input of [password, confirmation]) {
    expect(input).toBeRequired();
    expect(input).toHaveAttribute("autocomplete", "new-password");
  }
  fireEvent.change(password, { target: { value: "short" } });
  fireEvent.change(confirmation, { target: { value: "different" } });
  fireEvent.click(submit);

  await screen.findByText("Potvrda lozinke se ne podudara.");
  expect(password).toHaveFocus();
  expect(password).toHaveAttribute("aria-invalid", "true");
  expect(password).toHaveAccessibleDescription(
    "Lozinka mora imati najmanje 8 znakova.",
  );
  expect(confirmation).toHaveAttribute("aria-invalid", "true");
  expect(confirmation).toHaveAccessibleDescription(
    "Potvrda lozinke se ne podudara.",
  );

  const [showPassword] = screen.getAllByRole("button", {
    name: "Prikaži lozinku",
  });
  password.setSelectionRange(1, 4, "backward");
  fireEvent.click(showPassword);
  expect(showPassword).toHaveAccessibleName("Sakrij lozinku");
  expect(showPassword).toHaveAttribute("aria-pressed", "true");
  expect(password).toHaveAttribute("type", "text");
  expect(password).toHaveValue("short");
  expect(password.selectionStart).toBe(1);
  expect(password.selectionEnd).toBe(4);
  expect(password.selectionDirection).toBe("backward");
  expect(confirmation).toHaveAttribute("type", "password");
  expect(fetch).toHaveBeenCalledExactlyOnceWith(
    "/api/auth/session",
    expect.objectContaining({ method: "GET" }),
  );

  const validPassword = "Synthetic!Pass123";
  fireEvent.change(password, { target: { value: validPassword } });
  fireEvent.change(confirmation, { target: { value: validPassword } });
  fireEvent.click(submit);

  expect(
    await screen.findByRole("link", { name: "Nastavi na prijavu" }),
  ).toBeVisible();
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(fetch).toHaveBeenLastCalledWith(
    "/api/auth/invitations/accept",
    expect.objectContaining({ method: "POST" }),
  );
  expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({
    email: "invitee@example.test",
    token: "synthetic",
    password: validPassword,
    confirmPassword: validPassword,
  });
});
