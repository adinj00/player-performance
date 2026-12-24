import { type QueryClient, useQueryClient } from "@tanstack/react-query";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { SessionQueryProvider } from "@/app/providers";
import { sessionQueryKey } from "@/features/auth/hooks/use-session";

afterEach(cleanup);

const session = (id: string) => ({ isAuthenticated: true, user: { id } });
const flush = () =>
  act(() => new Promise((resolve) => setTimeout(resolve, 20)));

// Feature 2: restricted data held for one account never carries to another.
test("a direct account switch drops cached and unfinished restricted reads", async () => {
  const clients: QueryClient[] = [];
  function Probe() {
    const client = useQueryClient();
    if (!clients.includes(client)) clients.push(client);
    return null;
  }
  render(
    <SessionQueryProvider>
      <Probe />
    </SessionQueryProvider>,
  );
  const [first] = clients;
  const restrictedKey = ["medical", "injury", "1"];
  let answerLate!: (value: string) => void;

  act(() => {
    first.setQueryData(sessionQueryKey, session("ana"));
  });
  await flush();
  first.setQueryData(restrictedKey, "Dijagnoza");
  void first
    .fetchQuery({
      queryKey: ["medical", "injury", "2"],
      queryFn: () => new Promise<string>((resolve) => (answerLate = resolve)),
    })
    .catch(() => {});
  act(() => {
    first.setQueryData(sessionQueryKey, session("boris"));
  });
  await flush();
  answerLate("Kasna dijagnoza");
  await flush();

  expect(clients).toHaveLength(2);
  const [, second] = clients;
  expect(second.getQueryData(sessionQueryKey)).toEqual(session("boris"));
  expect(second.getQueryCache().getAll()).toHaveLength(1);
  expect(first.getQueryCache().getAll()).toHaveLength(0);
});
