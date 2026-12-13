import { useSyncExternalStore } from "react";

export const themeOptions = [
  { value: "light", label: "Svijetla" },
  { value: "dark", label: "Tamna" },
  { value: "system", label: "Sistemska" },
] as const;

type ThemeMode = (typeof themeOptions)[number]["value"];
type ThemeSnapshot = { mode: ThemeMode; resolved: "light" | "dark" };

declare global {
  interface Window {
    playerPerformanceTheme: {
      getSnapshot: () => ThemeSnapshot;
      subscribe: (listener: () => void) => () => void;
      setMode: (mode: string) => void;
    };
  }
}

export function useTheme() {
  const { subscribe, getSnapshot, setMode } = window.playerPerformanceTheme;
  const theme = useSyncExternalStore(subscribe, getSnapshot);
  return { ...theme, setMode };
}
