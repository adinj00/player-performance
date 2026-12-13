import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, test, vi } from "vitest";

import { CreateImport, ImportsPage } from "./imports-page";
import type { ImportCapabilities } from "./types";

vi.mock("@/features/auth/hooks/use-session", () => ({
  useSession: () => ({ user: { primaryRole: "ADMIN" } }),
}));
vi.mock("@/features/settings/api", () => ({
  settingsApi: { listTeams: async () => [] },
}));
vi.mock("@/features/matches/api/matches-api", () => ({
  matchesApi: { list: async () => ({ items: [] }) },
}));
vi.mock("./api/imports-api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./api/imports-api")>()),
  importsApi: {
    capabilities: async () => capabilities,
    list: async () => ({ items: [], totalPages: 0 }),
  },
}));

const capabilities: ImportCapabilities = {
  maxUploadSizeBytes: 1024 * 1024,
  previewRowLimit: 10,
  processingLeaseTimeoutMinutes: 1,
  fileTypes: [
    { fileFormat: "CSV", extensions: [".csv"], contentTypes: ["text/csv"] },
  ],
  importTypes: ["PLAYER_ROSTER", "MATCH_GPS", "TRAINING_GPS"],
  sourceSystems: ["GENERIC", "OTHER"],
  processorCapabilities: [],
};

afterEach(cleanup);

test("new import names its required controls and connects file guidance and feedback", async () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <NuqsTestingAdapter>
          <ImportsPage />
        </NuqsTestingAdapter>
      </MemoryRouter>
    </QueryClientProvider>,
  );

  const opener = await screen.findByRole("button", { name: "Novi import" });
  await vi.waitFor(() => expect(opener).toBeEnabled());
  fireEvent.click(opener);
  const dialog = within(screen.getByRole("dialog", { name: "Novi import" }));
  expect(dialog.getByText("* Obavezna polja")).toBeVisible();
  for (const label of ["Vrsta importa", "Izvor", "Selekcija"]) {
    expect(dialog.getByRole("combobox", { name: label })).toBeRequired();
  }
  expect(dialog.getByRole("textbox", { name: "Opis" })).not.toBeRequired();
  expect(dialog.getByRole("button", { name: "Pokreni import" })).toBeDisabled();

  const input = dialog.getByLabelText(/^Odaberite fajl/);
  expect(input).toHaveAccessibleName("Odaberite fajl");
  expect(input).toBeRequired();
  expect(input).toHaveAccessibleDescription(/Podržano: \.csv\. Maksimalno/);
  fireEvent.change(input, {
    target: {
      files: [new File([new Uint8Array(1024 * 1024 + 1)], "large.csv")],
    },
  });
  expect(input).toHaveAttribute("aria-invalid", "true");
  expect(input).toHaveAccessibleDescription(
    /Maksimalno.*Odabrani fajl prelazi maksimalnu veličinu/,
  );
  fireEvent.change(input, {
    target: { files: [new File(["a,b"], "valid.csv")] },
  });
  expect(input).toHaveAttribute("aria-invalid", "false");
  expect(input).toHaveAccessibleDescription(
    /^Podržano: \.csv\. Maksimalno [^.]+\.$/,
  );
});

test.each(["MATCH_GPS", "TRAINING_GPS"] as const)(
  "contextual %s import marks only editable required controls",
  (importType) => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <CreateImport
          capabilities={capabilities}
          disabled={false}
          teams={[{ id: "team", name: "Prvi tim" }]}
          context={{ teamId: "team", importType }}
          onCreated={vi.fn()}
        />
      </QueryClientProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Učitaj GPS podatke" }));
    const dialog = within(
      screen.getByRole("dialog", { name: "Učitaj GPS podatke" }),
    );
    expect(dialog.getByText("Prvi tim")).toBeVisible();
    expect(dialog.queryByRole("combobox", { name: "Selekcija" })).toBeNull();
    expect(dialog.getByRole("combobox", { name: "Izvor" })).toBeRequired();
    if (importType === "MATCH_GPS") {
      expect(dialog.getByRole("combobox", { name: "Utakmica" })).toBeRequired();
    } else {
      expect(dialog.queryByRole("combobox", { name: "Utakmica" })).toBeNull();
    }
  },
);
