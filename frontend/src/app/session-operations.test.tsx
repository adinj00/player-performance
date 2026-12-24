import {
  type QueryClient,
  QueryObserver,
  useQueryClient,
} from "@tanstack/react-query";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { SessionQueryProvider } from "@/app/providers";
import { changePassword, logout } from "@/features/auth/api/auth-api";
import { sessionQueryKey } from "@/features/auth/hooks/use-session";
import { importsApi } from "@/features/imports/api/imports-api";
import { matchesApi } from "@/features/matches/api/matches-api";
import { mediaApi } from "@/features/media/api";
import { medicalApi } from "@/features/medical/api";
import { playersApi } from "@/features/players/api";
import { settingsApi } from "@/features/settings/api";
import { trainingApi } from "@/features/training/api";
import { disableStaff } from "@/features/users/api";
import { sessionEndedEvent } from "@/lib/api/api-client";

// Feature 2: work started by one account never runs as, or reports to, another.

type Account = string | null;

/** The account in the browser's cookie, which every tab shares. */
let cookie: Account;
let cookieKey: string | null;
let sent: { path: string; as: Account; signal?: AbortSignal | null }[];
let held: Map<string, ((response?: Response) => void)[]>;
let holding: Set<string>;
let uploads: FakeUpload[];

const csrfBody = () =>
  Response.json({
    csrfTokenHeaderName: "X-CSRF-TOKEN",
    requestToken: `token-for-${cookie}`,
    userId: cookie,
    sessionKey: cookie === null ? null : cookieKey,
  });

async function server(input: RequestInfo | URL, init?: RequestInit) {
  const path = String(input).split("?")[0];
  if (path === "/api/auth/session")
    return Response.json(session(cookie, cookieKey));
  if (init?.method && init.method !== "GET") {
    sent.push({ path, as: cookie, signal: init.signal });
  }
  const answer = () =>
    path === "/api/auth/csrf" ? csrfBody() : Response.json({});
  if (!holding.has(path)) return answer();
  return new Promise<Response>((resolve) => {
    const queue = held.get(path) ?? [];
    held.set(path, [...queue, (response) => resolve(response ?? answer())]);
  });
}

class FakeUpload {
  status = 0;
  responseText = "{}";
  upload = {};
  withCredentials = false;
  aborted = false;
  onload = () => {};
  onabort = () => {};
  private path = "";
  open(_method: string, path: string) {
    this.path = path;
  }
  setRequestHeader() {}
  abort() {
    this.aborted = true;
    this.onabort();
  }
  send() {
    sent.push({ path: this.path, as: cookie });
    uploads.push(this);
  }
  answer(status: number) {
    this.status = status;
    this.onload();
  }
}

const sessionEnded = vi.fn();
const passwordRequired = vi.fn();

beforeEach(() => {
  cookie = "ana";
  cookieKey = "first";
  sent = [];
  held = new Map();
  holding = new Set();
  uploads = [];
  sessionEnded.mockClear();
  passwordRequired.mockClear();
  window.addEventListener(sessionEndedEvent, sessionEnded);
  window.addEventListener("auth:password-change-required", passwordRequired);
  vi.stubGlobal("fetch", vi.fn(server));
  vi.stubGlobal("XMLHttpRequest", FakeUpload);
});

afterEach(() => {
  cleanup();
  window.removeEventListener(sessionEndedEvent, sessionEnded);
  window.removeEventListener("auth:password-change-required", passwordRequired);
  vi.unstubAllGlobals();
});

const flush = () =>
  act(() => new Promise((resolve) => setTimeout(resolve, 20)));

const session = (id: Account, key: string | null) =>
  id
    ? { isAuthenticated: true, user: { id }, sessionKey: key }
    : { isAuthenticated: false, user: null, sessionKey: null };

/** A tab signed in as ana. `become` is the tab learning of another account. */
async function openTab() {
  let client!: QueryClient;
  function Probe() {
    client = useQueryClient();
    return null;
  }
  render(
    <SessionQueryProvider>
      <Probe />
    </SessionQueryProvider>,
  );
  const become = async (id: Account, key = "first") => {
    cookie = id;
    cookieKey = key;
    act(() => {
      client.setQueryData(sessionQueryKey, session(id, key));
    });
    await flush();
  };
  await become("ana");
  return { client: () => client, become };
}

/** Records whether the code waiting on an operation ever resumed. */
function follow(operation: Promise<unknown>) {
  const resumed = vi.fn();
  operation.then(resumed, resumed);
  return resumed;
}

function release(path: string, response?: Response) {
  holding.delete(path);
  held.get(path)?.forEach((resolve) => resolve(response));
  held.delete(path);
}

const unsafeRequests = () => sent.map(({ path, as }) => ({ path, as }));

const file = new File(["x"], "x.csv");
const signal = () => new AbortController().signal;
const operations: [string, () => Promise<unknown>][] = [
  ["player update", () => playersApi.update("1", {} as never)],
  ["availability", () => medicalApi.recordAvailability("1", {} as never)],
  ["injury create", () => medicalApi.createInjury({} as never)],
  ["season create", () => settingsApi.createSeason({} as never)],
  ["staff disable", () => disableStaff("1")],
  ["training create", () => trainingApi.create({} as never)],
  ["match archive", () => matchesApi.archive("1")],
  ["media link", () => mediaApi.link("1", "PLAYER" as never, "2")],
  ["import confirm", () => importsApi.confirm("1")],
  ["import upload", () => importsApi.upload({}, file, () => {}, signal())],
  [
    "media upload",
    () =>
      mediaApi.upload(
        { teamId: "t", category: "VIDEO", title: "x" },
        file,
        () => {},
        signal(),
      ),
  ],
  [
    "password change",
    () =>
      changePassword({
        currentPassword: "a",
        newPassword: "b",
        confirmPassword: "b",
      }),
  ],
  ["logout", () => logout()],
];

test.each(operations)(
  "%s waiting for its token is dropped when the tab changes account",
  async (_name, start) => {
    const tab = await openTab();
    for (const next of ["boris", null]) {
      await tab.become("ana");
      holding.add("/api/auth/csrf");
      const resumed = follow(start());
      await flush();

      await tab.become(next);
      release("/api/auth/csrf");
      await flush();

      expect(unsafeRequests()).toEqual([]);
      expect(resumed).not.toHaveBeenCalled();
    }
  },
);

test.each(operations)(
  "%s is not sent when the cookie changed before the tab noticed",
  async (_name, start) => {
    await openTab();
    holding.add("/api/auth/csrf");
    follow(start());
    await flush();

    cookie = "boris"; // signed in from another tab, not yet reported here
    release("/api/auth/csrf");
    await flush();

    expect(unsafeRequests()).toEqual([]);
    expect(sessionEnded).toHaveBeenCalled();
  },
);

test("logout of an already ended session still completes", async () => {
  await openTab();
  cookie = null;

  await expect(logout()).resolves.toBeUndefined();

  expect(unsafeRequests()).toEqual([]);
});

test("a newly issued key for the same account drops a write before the tab learns of the change", async () => {
  await openTab();
  holding.add("/api/auth/csrf");
  const resumed = follow(playersApi.update("1", {} as never));
  await flush();

  cookieKey = "second";
  release("/api/auth/csrf");
  await flush();

  expect(unsafeRequests()).toEqual([]);
  expect(sessionEnded).toHaveBeenCalledOnce();
  expect(resumed).not.toHaveBeenCalled();
});

test("a write rejected after the cookie changes never shows its CSRF error in the next session", async () => {
  await openTab();
  holding.add("/api/players/1");
  const resumed = follow(playersApi.update("1", {} as never));
  await flush();
  expect(unsafeRequests()).toHaveLength(1);

  cookieKey = "second";
  release(
    "/api/players/1",
    Response.json({ title: "Invalid CSRF token" }, { status: 400 }),
  );
  await flush();

  expect(sessionEnded).toHaveBeenCalledOnce();
  expect(resumed).not.toHaveBeenCalled();
});

test("the next session of the same account cancels uploads and drops cached data", async () => {
  const tab = await openTab();
  const oldClient = tab.client();
  oldClient.setQueryData(["private"], "old data");
  const resumed = follow(importsApi.upload({}, file, () => {}, signal()));
  await flush();

  await tab.become("ana", "second");
  expect(uploads[0].aborted).toBe(true);
  uploads[0].answer(200);
  await flush();

  expect(tab.client()).not.toBe(oldClient);
  expect(tab.client().getQueryData(["private"])).toBeUndefined();
  expect(resumed).not.toHaveBeenCalled();
});

test("a password change response with the same key keeps pending work and existing data", async () => {
  const tab = await openTab();
  const client = tab.client();
  client.setQueryData(["private"], "current data");
  holding.add("/api/players/1");
  const write = playersApi.update("1", {} as never);
  await flush();

  act(() =>
    client.setQueryData(sessionQueryKey, {
      ...session("ana", "first"),
      user: { id: "ana", mustChangePassword: false },
    }),
  );
  release("/api/players/1");
  await expect(write).resolves.toEqual({});
  expect(sent[0].signal?.aborted).toBe(false);
  expect(tab.client().getQueryData(["private"])).toBe("current data");
});

test.each([
  ["success", () => Response.json({})],
  ["ended session", () => Response.json({}, { status: 401 })],
  [
    "password change demand",
    () => Response.json({ code: "password_change_required" }, { status: 403 }),
  ],
])(
  "a late %s answer to the previous account is silent",
  async (_name, response) => {
    const tab = await openTab();
    holding.add("/api/players/1");
    const resumed = follow(playersApi.update("1", {} as never));
    await flush();

    await tab.become("boris");
    // Cancelled, so a late renewed cookie for ana is never stored.
    expect(sent[0].signal?.aborted).toBe(true);
    release("/api/players/1", response());
    await flush();

    expect(resumed).not.toHaveBeenCalled();
    expect(sessionEnded).not.toHaveBeenCalled();
    expect(passwordRequired).not.toHaveBeenCalled();
  },
);

test.each(operations.filter(([name]) => name.endsWith("upload")))(
  "a running %s stops when the tab changes account",
  async (_name, start) => {
    const tab = await openTab();
    const resumed = follow(start());
    await flush();

    await tab.become("boris");
    expect(uploads[0].aborted).toBe(true);
    uploads[0].answer(401);
    await flush();

    expect(resumed).not.toHaveBeenCalled();
    expect(sessionEnded).not.toHaveBeenCalled();
  },
);

test("a save still refreshing its list reports nothing to the next account", async () => {
  const tab = await openTab();
  const client = tab.client();
  let reads = 0;
  const observer = new QueryObserver(client, {
    queryKey: ["availability"],
    // The first read answers at once. The refresh after the save stays open.
    queryFn: () => (++reads === 1 ? "old" : new Promise<string>(() => {})),
  });
  const stop = observer.subscribe(() => {});
  await flush();
  const notice = vi.fn();
  void (async () => {
    await medicalApi.recordAvailability("1", {} as never);
    await client.invalidateQueries({ queryKey: ["availability"] });
    notice();
  })();
  await flush();
  expect(reads).toBe(2);

  await tab.become("boris");

  expect(notice).not.toHaveBeenCalled();
  stop();
});
