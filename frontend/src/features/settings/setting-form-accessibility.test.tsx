import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { SettingFormDialog } from "./components";

afterEach(cleanup);

// Spec 0004 AC-5 and AC-10 (F2 and F7).
test("team settings names the tracking level and clears the associated name error after correction", async () => {
  const save = vi.fn();
  render(
    <SettingFormDialog
      open
      kind="team"
      title="Nova selekcija"
      pending={false}
      error={null}
      onClose={vi.fn()}
      onSubmit={save}
    />,
  );
  const dialog = within(screen.getByRole("dialog", { name: "Nova selekcija" }));
  const tracking = dialog.getByRole("combobox", { name: "Nivo praćenja" });
  expect(tracking).toBeRequired();
  expect(tracking).toHaveAccessibleDescription(/Nivo određuje budući obim/);

  const name = dialog.getByRole("textbox", { name: "Naziv" });
  const submit = dialog.getByRole("button", { name: "Sačuvaj" });
  expect(name).toBeRequired();
  fireEvent.click(submit);

  await dialog.findByText("Unesite naziv.");
  expect(name).toHaveFocus();
  expect(name).toHaveAttribute("aria-invalid", "true");
  expect(name).toHaveAccessibleDescription("Unesite naziv.");
  expect(save).not.toHaveBeenCalled();

  fireEvent.change(name, { target: { value: "Prvi tim" } });
  await vi.waitFor(() => expect(name).toHaveAttribute("aria-invalid", "false"));
  expect(name).not.toHaveAccessibleDescription();
  fireEvent.click(submit);
  await vi.waitFor(() =>
    expect(save).toHaveBeenCalledWith(
      { name: "Prvi tim", trackingLevel: "BASIC" },
      expect.anything(),
    ),
  );
});

test("season settings describes each named date trigger as required and links its validation error", async () => {
  render(
    <SettingFormDialog
      open
      kind="season"
      title="Nova sezona"
      pending={false}
      error={null}
      onClose={vi.fn()}
      onSubmit={vi.fn()}
    />,
  );
  const dialog = within(screen.getByRole("dialog", { name: "Nova sezona" }));
  const dates = [
    ["Datum početka", /Obavezno polje\. Unesite datum početka\./],
    ["Datum završetka", /Obavezno polje\. Unesite datum završetka\./],
  ] as const;

  for (const [label] of dates) {
    expect(
      dialog.getByRole("button", { name: label }),
    ).toHaveAccessibleDescription("Obavezno polje.");
  }
  fireEvent.click(dialog.getByRole("button", { name: "Sačuvaj" }));
  await dialog.findByText("Unesite datum početka.");
  for (const [label, error] of dates) {
    const date = dialog.getByRole("button", { name: label });
    expect(date).toHaveAttribute("aria-invalid", "true");
    expect(date).toHaveAccessibleDescription(error);
  }
});
