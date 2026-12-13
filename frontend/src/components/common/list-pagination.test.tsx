import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, test, vi } from "vitest";

import { ListPagination } from "./list-pagination";

afterEach(cleanup);

// Spec 0004 AC-8: URL paging retains other state and only available pages are links.
test("URL paging offers a real destination and disables the action at each limit", () => {
  const { rerender } = render(
    <MemoryRouter initialEntries={["/reports?team=first&page=3#results"]}>
      <ListPagination page={3} total={3} queryKey="page" />
    </MemoryRouter>,
  );

  expect(screen.getByRole("link", { name: "Prethodna" })).toHaveAttribute(
    "href",
    "/reports?team=first&page=2#results",
  );
  expect(screen.queryByRole("link", { name: "Sljedeća" })).toBeNull();
  expect(screen.getByRole("button", { name: "Sljedeća" })).toBeDisabled();

  rerender(
    <MemoryRouter>
      <ListPagination page={2} total={3} queryKey="page" />
    </MemoryRouter>,
  );
  expect(screen.getByRole("link", { name: "Prethodna" })).toHaveAttribute(
    "href",
    "/reports?team=first#results",
  );

  rerender(
    <MemoryRouter>
      <ListPagination page={1} total={3} queryKey="page" />
    </MemoryRouter>,
  );
  expect(screen.queryByRole("link", { name: "Prethodna" })).toBeNull();
  expect(screen.getByRole("button", { name: "Prethodna" })).toBeDisabled();
});

test("callback paging keeps button semantics and sends only available pages", () => {
  const onPage = vi.fn();
  render(
    <MemoryRouter>
      <ListPagination page={1} total={2} onPage={onPage} />
    </MemoryRouter>,
  );

  expect(screen.queryByRole("link")).toBeNull();
  const previous = screen.getByRole("button", { name: "Prethodna" });
  expect(previous).toBeDisabled();
  fireEvent.click(previous);
  fireEvent.click(screen.getByRole("button", { name: "Sljedeća" }));
  expect(onPage).toHaveBeenCalledExactlyOnceWith(2);
});
