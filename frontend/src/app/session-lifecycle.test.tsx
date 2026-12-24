import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";

import { App } from "@/app/app";

// Feature 2: an ended session signs the tab out, and nothing loaded for one
// account is shown to the next. The real app runs against a fake server.

type Account = "ana" | "boris";

let signedIn: Account | null;
let sessionKey: string;
let nextLogin: Account;
let loginStatus: number;
let playersStatus: number;
let logoutStatus: number;
let heldPlayers: ((response: Response) => void)[] | null;

const problem = (status: number, code?: string) =>
  Response.json({ title: "Problem", code }, { status });

const sessionBody = () =>
  signedIn
    ? {
        isAuthenticated: true,
        sessionKey,
        user: {
          id: signedIn,
          email: `${signedIn}@velez.ba`,
          accountStatus: "ACTIVE",
          mustChangePassword: false,
          primaryRole: "COACH",
          permissions: {
            canVerifyReports: false,
            canImportData: false,
            canViewMedicalDetails: false,
          },
          teamScope: { type: "ALL_TEAMS", selectedTeamIds: [] },
        },
      }
    : { isAuthenticated: false, user: null, sessionKey: null };

const playerList = (account: Account) =>
  Response.json({
    items: [
      {
        id: `player-${account}`,
        displayName: `Igrač od ${account}`,
        status: "ACTIVE",
        currentAssignments: [],
      },
    ],
    page: 1,
    pageSize: 25,
    totalCount: 1,
    totalPages: 1,
  });

async function server(input: RequestInfo | URL) {
  const path = String(input).split("?")[0];

  if (path === "/api/auth/session") return Response.json(sessionBody());
  if (path === "/api/auth/csrf")
    return Response.json({
      csrfTokenHeaderName: "X-CSRF-TOKEN",
      requestToken: "test-csrf",
      userId: signedIn,
      sessionKey: signedIn ? sessionKey : null,
    });
  if (path === "/api/auth/login") {
    if (loginStatus !== 200)
      return problem(
        loginStatus,
        loginStatus === 401 ? "invalid_credentials" : undefined,
      );
    signedIn = nextLogin;
    sessionKey = "second-session";
    return Response.json(sessionBody());
  }
  if (path === "/api/auth/logout") {
    if (!signedIn) return problem(401);
    if (logoutStatus !== 204) return problem(logoutStatus);
    signedIn = null;
    return new Response(null, { status: 204 });
  }
  if (path === "/api/players") {
    if (heldPlayers)
      return new Promise<Response>((resolve) => heldPlayers!.push(resolve));
    if (!signedIn) return problem(401);
    return playersStatus === 200
      ? playerList(signedIn)
      : problem(playersStatus);
  }
  if (path === "/api/settings/teams") return Response.json([]);
  return problem(404);
}

beforeEach(() => {
  signedIn = "ana";
  sessionKey = "first-session";
  nextLogin = "boris";
  loginStatus = 200;
  playersStatus = 200;
  logoutStatus = 204;
  heldPlayers = null;
  window.history.replaceState(null, "", "/players");
  vi.stubGlobal("fetch", vi.fn(server));
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  vi.stubGlobal("scrollTo", () => {});
  vi.stubGlobal("playerPerformanceTheme", {
    getSnapshot: () => theme,
    subscribe: () => () => {},
    setMode: vi.fn(),
  });
});

// Route chunks load lazily and can be slow the first time.
beforeAll(async () => {
  await Promise.all([
    import("@/pages/players-page"),
    import("@/pages/dashboard-page"),
  ]);
}, 60_000);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const signInButton = () =>
  screen.findByRole("button", { name: "Prijavi se" }, { timeout: 15000 });
const player = (account: Account) =>
  screen.findByText(`Igrač od ${account}`, undefined, { timeout: 15000 });

function searchPlayers(value: string) {
  fireEvent.change(screen.getByRole("textbox", { name: "Pretraži igrače" }), {
    target: { value },
  });
}

// StrictMode, as in main.tsx, so effects start twice.
const renderApp = () =>
  render(
    <StrictMode>
      <App />
    </StrictMode>,
  );

async function logOut() {
  fireEvent.click(
    screen.getAllByRole("button", { name: /Otvori korisnički meni/ })[0],
  );
  fireEvent.click(await screen.findByRole("menuitem", { name: /Odjava/ }));
}

async function signIn() {
  await signInButton();
  fireEvent.change(screen.getByRole("textbox", { name: "E-mail adresa" }), {
    target: { value: `${nextLogin}@velez.ba` },
  });
  fireEvent.change(screen.getByLabelText(/^Lozinka/, { selector: "input" }), {
    target: { value: "Temporary!Pass123" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Prijavi se" }));
}

async function openPlayers() {
  fireEvent.click((await screen.findAllByRole("link", { name: "Igrači" }))[0]);
}

test("a protected 401 signs the tab out", async () => {
  renderApp();
  await player("ana");

  signedIn = null;
  searchPlayers("a");

  expect(await signInButton()).toBeInTheDocument();
  expect(screen.queryByText("Igrač od ana")).not.toBeInTheDocument();
});

test("logout of an already ended session reaches sign in", async () => {
  renderApp();
  await player("ana");

  signedIn = null;
  await logOut();

  expect(await signInButton()).toBeInTheDocument();
});

test("the next account never sees the previous account's cached list", async () => {
  renderApp();
  await player("ana");
  await logOut();
  await signInButton();
  expect(window.location.pathname).toBe("/sign-in");
  // A chosen logout leaves no return path for the next account.
  expect(window.history.state?.usr).toBeFalsy();

  heldPlayers = [];
  await signIn();
  await openPlayers();
  await screen.findByRole("textbox", { name: "Pretraži igrače" });

  expect(screen.queryByText("Igrač od ana")).not.toBeInTheDocument();
  await vi.waitFor(() => expect(heldPlayers).toHaveLength(1));
});

test("a late response for the previous account is discarded", async () => {
  heldPlayers = [];
  renderApp();
  await vi.waitFor(() => expect(heldPlayers).toHaveLength(1));
  const [answerAna] = heldPlayers;
  heldPlayers = null;

  await logOut();
  await signIn();
  await openPlayers();
  answerAna(playerList("ana"));
  await new Promise((resolve) => setTimeout(resolve, 100));

  expect(screen.queryByText("Igrač od ana")).not.toBeInTheDocument();
  expect(await player("boris")).toBeInTheDocument();
});

test("a late 401 for the previous account keeps the next one signed in", async () => {
  heldPlayers = [];
  renderApp();
  await vi.waitFor(() => expect(heldPlayers).toHaveLength(1));
  const [answerAna] = heldPlayers;
  heldPlayers = null;

  await logOut();
  await signIn();
  await openPlayers();
  await player("boris");
  answerAna(problem(401));
  await new Promise((resolve) => setTimeout(resolve, 100));

  expect(screen.getByText("Igrač od boris")).toBeInTheDocument();
});

test("a logout in another tab signs this tab out", async () => {
  renderApp();
  await player("ana");

  signedIn = null;
  const otherTab = new BroadcastChannel("player-performance.session");
  otherTab.postMessage("changed");

  expect(await signInButton()).toBeInTheDocument();
  otherTab.close();
});

test("a denied read keeps the session", async () => {
  playersStatus = 403;
  renderApp();

  expect(
    await screen.findByText("Igrače nije moguće učitati.", undefined, {
      timeout: 15000,
    }),
  ).toBeInTheDocument();
  await new Promise((resolve) => setTimeout(resolve, 100));
  expect(window.location.pathname).toBe("/players");
});

test("a rejected logout keeps the session", async () => {
  logoutStatus = 400;
  renderApp();
  await player("ana");

  await logOut();
  await new Promise((resolve) => setTimeout(resolve, 100));

  expect(window.location.pathname).toBe("/players");
  expect(screen.getByText("Igrač od ana")).toBeInTheDocument();
});

test("a failed server session end shows the logout error and leaves the page signed in", async () => {
  logoutStatus = 500;
  renderApp();
  await player("ana");
  await logOut();

  expect(
    await screen.findByText("Odjava trenutno nije uspjela. Pokušajte ponovo."),
  ).toBeInTheDocument();
  expect(screen.getByText("Igrač od ana")).toBeInTheDocument();
});

test("wrong credentials stay an ordinary sign in error", async () => {
  signedIn = null;
  loginStatus = 401;
  renderApp();
  await signIn();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "E-mail adresa ili lozinka nisu ispravni.",
  );
  const sessionReads = vi
    .mocked(fetch)
    .mock.calls.filter(([path]) => path === "/api/auth/session");
  expect(sessionReads).toHaveLength(1);
});

// AC-14: A refused sign in with an old CSRF token leaves the form usable.
test("a sign in refused by the security check shows the error and can be retried", async () => {
  signedIn = null;
  loginStatus = 400;
  renderApp();
  await signIn();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Sigurnosna provjera nije uspjela.",
  );
  expect(screen.getByLabelText(/^Lozinka/, { selector: "input" })).toHaveValue(
    "",
  );

  loginStatus = 200;
  await signIn();
  await openPlayers();
  await player("boris");
});

// The address can hold what was searched, so it stays with the account that
// searched it.
const address = () => window.location.pathname + window.location.search;

async function endSessionOn(path: string) {
  window.history.replaceState(null, "", path);
  renderApp();
  await player("ana");
  signedIn = null;
  searchPlayers("a");
  await signInButton();
}

test("another account does not inherit the previous account's address", async () => {
  await endSessionOn("/players?note=Skriveno+Ime");

  await signIn();

  await vi.waitFor(() => expect(address()).toBe("/"), { timeout: 3000 });
});

test("the same account returns to its address after signing in again", async () => {
  nextLogin = "ana";
  await endSessionOn("/players?note=Skriveno+Ime");

  await signIn();

  await player("ana");
  expect(address()).toContain("note=Skriveno+Ime");
});

test("a direct account switch leaves the previous account's page", async () => {
  window.history.replaceState(null, "", "/players?note=Skriveno+Ime");
  renderApp();
  await player("ana");

  signedIn = "boris";
  const otherTab = new BroadcastChannel("player-performance.session");
  otherTab.postMessage("changed");

  await vi.waitFor(() => expect(address()).toBe("/"), { timeout: 3000 });
  otherTab.close();
});

test("a direct session switch for the same account refreshes data and keeps the address", async () => {
  window.history.replaceState(null, "", "/players?note=moja+lista");
  renderApp();
  await player("ana");

  sessionKey = "second-session";
  heldPlayers = [];
  const otherTab = new BroadcastChannel("player-performance.session");
  otherTab.postMessage("changed");
  try {
    await vi.waitFor(() => expect(heldPlayers).toHaveLength(1));
    expect(screen.queryByText("Igrač od ana")).not.toBeInTheDocument();
    expect(address()).toBe("/players?note=moja+lista");
  } finally {
    otherTab.close();
  }
});

// AC-13: Reopening a protected route uses the new session's data.
test("going back to the players page after switching accounts loads the new list", async () => {
  renderApp();
  await player("ana");
  fireEvent.click(
    (await screen.findAllByRole("link", { name: "Kontrolna ploča" }))[0],
  );
  await vi.waitFor(() => expect(address()).toBe("/"));

  signedIn = "boris";
  sessionKey = "second-session";
  const otherTab = new BroadcastChannel("player-performance.session");
  try {
    otherTab.postMessage("changed");
    await screen.findAllByRole("button", {
      name: "Otvori korisnički meni za boris@velez.ba",
    });

    window.history.back();
    await player("boris");

    expect(address()).toBe("/players");
    expect(screen.queryByText("Igrač od ana")).not.toBeInTheDocument();
  } finally {
    otherTab.close();
  }
});

// AC-13: A fresh mount on a protected URL waits for the current session's list.
test("reopening the protected URL after switching accounts shows only the new list", async () => {
  const oldPage = renderApp();
  await player("ana");
  oldPage.unmount();

  signedIn = "boris";
  sessionKey = "second-session";
  heldPlayers = [];
  renderApp();

  await vi.waitFor(() => expect(heldPlayers).toHaveLength(1));
  expect(screen.queryByText("Igrač od ana")).not.toBeInTheDocument();

  heldPlayers[0](playerList("boris"));
  await player("boris");
  expect(address()).toBe("/players");
});

const theme = { mode: "light", resolved: "light" } as const;
