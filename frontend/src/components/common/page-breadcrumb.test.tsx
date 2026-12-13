import { cleanup, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, test } from "vitest";

import { PageBreadcrumb } from "./page-breadcrumb";

afterEach(cleanup);

// Spec 0004 AC-7: the ancestor is a link and the current item is plain text.
test("exposes a localized breadcrumb with a noninteractive current match", () => {
  render(
    <MemoryRouter>
      <PageBreadcrumb
        parent={{ label: "Utakmice", to: "/matches" }}
        current="FK Velež Mostar – Željezničar"
      />
    </MemoryRouter>,
  );

  const trail = within(
    screen.getByRole("navigation", { name: "Putanja stranice" }),
  );
  expect(trail.getByRole("link", { name: "Utakmice" })).toHaveAttribute(
    "href",
    "/matches",
  );
  const current = trail.getByText("FK Velež Mostar – Željezničar");
  expect(current).toHaveAttribute("aria-current", "page");
  expect(current.tabIndex).toBe(-1);
  expect(
    trail.queryByRole("link", { name: current.textContent ?? "" }),
  ).toBeNull();
});
