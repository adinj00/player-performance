import { routePaths } from "@/app/route-paths";

const unsafeReturnPaths = new Set<string>([
  routePaths.signIn,
  routePaths.forgotPassword,
  routePaths.resetPassword,
  routePaths.changePassword,
]);

export function resolveSafeReturnPath(
  candidate: unknown,
  fallbackPath = routePaths.dashboard,
): string {
  if (
    typeof candidate !== "string" ||
    !candidate.startsWith("/") ||
    candidate.startsWith("//") ||
    candidate.includes("\\")
  ) {
    return fallbackPath;
  }

  const pathname = candidate.split(/[?#]/, 1)[0];

  if (unsafeReturnPaths.has(pathname)) {
    return fallbackPath;
  }

  return candidate;
}

/**
 * The page to open after sign in, from what the redirect to sign in left behind.
 * The address can hold what someone searched for, so only they get it back.
 */
export function resolveReturnPath(
  state: unknown,
  accountId: string | undefined,
): string {
  const { from, account } = (state ?? {}) as {
    from?: unknown;
    account?: unknown;
  };

  if (account && account !== accountId) {
    return routePaths.dashboard;
  }

  return resolveSafeReturnPath(from);
}
