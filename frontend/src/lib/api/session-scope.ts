/**
 * Work belongs to the session that started it. A change cancels old work and
 * stops its callers from sending follow up requests or showing notices.
 */

export interface StaffSessionIdentity {
  accountId: string;
  sessionKey: string | null;
}

type SessionIdentity = StaffSessionIdentity | null | undefined;

/** Null when signed out, undefined before the first session read. */
let identity: SessionIdentity;
let lastSignedIn: string | null = null;
let current = new AbortController();

export function currentSessionIdentity() {
  return identity;
}

export function lastSignedInAccountId() {
  return lastSignedIn;
}

export function isSameSession(left: SessionIdentity, right: SessionIdentity) {
  return (
    left === right ||
    (left != null &&
      right != null &&
      left.accountId === right.accountId &&
      left.sessionKey === right.sessionKey)
  );
}

export function setSessionIdentity(next: StaffSessionIdentity | null) {
  if (identity !== undefined && !isSameSession(identity, next)) {
    current.abort();
    current = new AbortController();
  }
  identity = next;
  if (next) lastSignedIn = next.accountId;
}

export const discardSessionWork = () => new Promise<never>(() => {});

/** Settles as `work` does, unless the session changes first. */
export function runInSession<T>(
  work: (signal: AbortSignal) => Promise<T>,
): Promise<T> {
  const { signal } = current;
  return work(signal).then(
    (value) => (signal.aborted ? discardSessionWork() : value),
    (error: unknown) => {
      if (signal.aborted) return discardSessionWork();
      throw error;
    },
  );
}
