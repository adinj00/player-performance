import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { PropsWithChildren } from "react";
import { startTransition, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Toaster } from "@/components/ui/sonner";
import { sessionQueryKey } from "@/features/auth/hooks/use-session";
import type { SessionResponse } from "@/features/auth/types/session";
import { sessionEndedEvent } from "@/lib/api/api-client";
import {
  currentSessionIdentity,
  isSameSession,
  runInSession,
  setSessionIdentity,
} from "@/lib/api/session-scope";
import { useTheme } from "@/lib/theme";

const sessionChannelName = "player-performance.session";

function createQueryClient() {
  const client = new QueryClient({
    defaultOptions: {
      queries: {
        retry: 1,
        staleTime: 30_000,
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: 0,
      },
    },
  });

  // A save often refreshes lists before it reports success. Clearing the cache
  // would end that wait and show the notice in the next session.
  const invalidate = client.invalidateQueries.bind(client);
  client.invalidateQueries = (...args) => {
    const done = invalidate(...args);
    return currentSessionIdentity() ? runInSession(() => done) : done;
  };

  return client;
}

export function AppProviders({ children }: PropsWithChildren) {
  return (
    <>
      {children}
      <ThemedToaster />
    </>
  );
}

function sessionIdentity(client: QueryClient) {
  const session = client.getQueryData<SessionResponse>(sessionQueryKey);
  if (!session) return undefined;
  return session.isAuthenticated && session.user
    ? { accountId: session.user.id, sessionKey: session.sessionKey }
    : null;
}

/**
 * Gives each signed in session its own query cache. On a session change the
 * cache and its components are replaced and unfinished work is cancelled.
 */
export function SessionQueryProvider({
  children,
  onAccountSwitch,
}: PropsWithChildren<{
  /** Another account took over directly: leave the previous one's page. */
  onAccountSwitch?: () => void;
}>) {
  const [cache, setCache] = useState(() => ({
    client: createQueryClient(),
    generation: 0,
    leaving: false,
  }));
  const { client, generation, leaving } = cache;
  const accountSwitched = useRef(onAccountSwitch);

  useEffect(() => {
    accountSwitched.current = onAccountSwitch;
  }, [onAccountSwitch]);

  useEffect(() => {
    let identity = sessionIdentity(client);
    if (identity !== undefined) setSessionIdentity(identity);
    const otherTabs = new BroadcastChannel(sessionChannelName);
    // The server decides: a late 401 from an earlier account changes nothing.
    const recheckSession = () =>
      void client.invalidateQueries({ queryKey: sessionQueryKey });
    const unsubscribe = client.getQueryCache().subscribe(() => {
      const previous = identity;
      const next = sessionIdentity(client);
      if (next === undefined || isSameSession(previous, next)) return;
      identity = next;
      // Before the cache is cleared, so nothing waiting on it resumes.
      setSessionIdentity(next);
      if (previous === undefined) return;

      otherTabs.postMessage("changed");
      if (previous === null) return;

      const fresh = createQueryClient();
      fresh.setQueryData(sessionQueryKey, client.getQueryData(sessionQueryKey));
      toast.dismiss();
      const switched = next !== null && next.accountId !== previous.accountId;
      setCache({
        client: fresh,
        generation: generation + 1,
        leaving: switched,
      });
      if (switched) {
        // The router moves in a transition. Mount only once it has, so the
        // previous account's address is never read by the next one.
        accountSwitched.current?.();
        startTransition(() =>
          setCache((current) => ({ ...current, leaving: false })),
        );
      }
      client.clear();
    });
    otherTabs.onmessage = recheckSession;
    window.addEventListener(sessionEndedEvent, recheckSession);

    return () => {
      unsubscribe();
      otherTabs.close();
      window.removeEventListener(sessionEndedEvent, recheckSession);
    };
  }, [client, generation]);

  return (
    <QueryClientProvider key={generation} client={client}>
      {leaving ? null : children}
    </QueryClientProvider>
  );
}

function ThemedToaster() {
  const { resolved } = useTheme();
  return <Toaster theme={resolved} />;
}
