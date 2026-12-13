import { expect, test, vi } from "vitest";

import entryHtml from "../../index.html?raw";

function startTheme(
  storage: Pick<Storage, "getItem" | "setItem">,
  system?: ReturnType<typeof createSystemPreference>,
) {
  const entry = new DOMParser().parseFromString(entryHtml, "text/html");
  const script = entry.querySelector("head script");
  if (!script?.textContent) throw new Error("Missing startup theme script");
  const browser: {
    matchMedia: () => typeof system;
    playerPerformanceTheme?: Window["playerPerformanceTheme"];
  } = {
    matchMedia: () => {
      if (!system) throw new Error("System preference unavailable");
      return system;
    },
  };
  new Function(
    "window",
    "document",
    "localStorage",
    "requestAnimationFrame",
    "cancelAnimationFrame",
    script.textContent,
  )(browser, entry, storage, vi.fn(), vi.fn());

  if (!browser.playerPerformanceTheme)
    throw new Error("Theme did not initialize");
  return { entry, theme: browser.playerPerformanceTheme };
}

function createSystemPreference(initial: boolean) {
  const events = new EventTarget();
  let matches = initial;
  return {
    get matches() {
      return matches;
    },
    addEventListener: events.addEventListener.bind(events),
    change(next: boolean) {
      matches = next;
      events.dispatchEvent(new Event("change"));
    },
  };
}

// Spec 0004 AC-1: run the real pre-bundle script on a fresh document.
test.each([
  [null, true, "light", "light"],
  ["invalid", true, "light", "light"],
  ["light", true, "light", "light"],
  ["dark", false, "dark", "dark"],
  ["system", true, "system", "dark"],
  ["system", false, "system", "light"],
] as const)(
  "resolves saved %s with system darkness %s before React",
  (saved, dark, mode, resolved) => {
    const system = createSystemPreference(dark);
    const { entry, theme } = startTheme(
      { getItem: () => saved, setItem: vi.fn() },
      system,
    );

    expect(theme.getSnapshot()).toEqual({ mode, resolved });
    expect(entry.documentElement.classList.contains("dark")).toBe(
      resolved === "dark",
    );
    expect(
      entry.querySelector('meta[name="theme-color"]')?.getAttribute("content"),
    ).toBe(resolved === "dark" ? "#0b1326" : "#eef1f5");
  },
);

test("tracks live OS changes only in System mode and persists the explicit selection", () => {
  const system = createSystemPreference(false);
  let saved = "system";
  const storage = {
    getItem: () => saved,
    setItem: (_key: string, mode: string) => {
      saved = mode;
    },
  };
  const { theme } = startTheme(storage, system);
  const listener = vi.fn();
  theme.subscribe(listener);

  system.change(true);
  expect(theme.getSnapshot()).toEqual({ mode: "system", resolved: "dark" });
  expect(listener).toHaveBeenCalledTimes(1);
  theme.setMode("dark");
  system.change(false);
  expect(theme.getSnapshot()).toEqual({ mode: "dark", resolved: "dark" });
  expect(listener).toHaveBeenCalledTimes(2);
  expect(startTheme(storage, system).theme.getSnapshot()).toEqual({
    mode: "dark",
    resolved: "dark",
  });
});

test("keeps an unpersisted selection until reload when storage writes fail", () => {
  const storage = {
    getItem: () => "system",
    setItem: () => {
      throw new Error("Storage write blocked");
    },
  };
  const { theme } = startTheme(storage);

  expect(theme.getSnapshot()).toEqual({ mode: "system", resolved: "light" });
  theme.setMode("dark");
  expect(theme.getSnapshot()).toEqual({ mode: "dark", resolved: "dark" });
  expect(startTheme(storage).theme.getSnapshot()).toEqual({
    mode: "system",
    resolved: "light",
  });
});

test("uses Light when reading storage throws, even with a dark system preference", () => {
  const { theme } = startTheme(
    {
      getItem: () => {
        throw new Error("Storage read blocked");
      },
      setItem: vi.fn(),
    },
    createSystemPreference(true),
  );

  expect(theme.getSnapshot()).toEqual({ mode: "light", resolved: "light" });
});
