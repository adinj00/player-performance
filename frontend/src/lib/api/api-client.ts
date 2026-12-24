import { ApiError, normalizeApiError } from "./api-errors";
import {
  currentSessionIdentity,
  discardSessionWork,
  isSameSession,
  runInSession,
  type StaffSessionIdentity,
} from "./session-scope";

export interface ApiRequestOptions extends Omit<
  RequestInit,
  "body" | "credentials"
> {
  body?: BodyInit | null;
  credentials?: RequestCredentials;
  json?: unknown;
  /** False only for the session read, which is how an account change is learned. */
  sessionBound?: boolean;
}

export const sessionEndedEvent = "auth:session-ended";

/**
 * A 401 means the cookie session is gone, except for a rejected sign in.
 * A denied request is a 403 and keeps the session.
 */
export function reportEndedSession(status: number, code?: string | null) {
  if (
    status === 401 &&
    code !== "invalid_credentials" &&
    typeof window !== "undefined"
  ) {
    window.dispatchEvent(new Event(sessionEndedEvent));
  }
}

export async function isStaleCsrfRejection(
  error: ApiError,
  expected: StaffSessionIdentity | null | undefined,
  signal: AbortSignal,
) {
  if (
    !expected ||
    error.status !== 400 ||
    error.title !== "Invalid CSRF token"
  ) {
    return false;
  }

  // The cookie can change after the token check and before the write arrives.
  // Recheck the session before showing a CSRF error from that write.
  try {
    const session = await send<{
      user: { id: string } | null;
      sessionKey: string | null;
    }>("/api/auth/session", { signal });
    const actual = session.user
      ? { accountId: session.user.id, sessionKey: session.sessionKey }
      : null;
    if (signal.aborted) return true;
    if (!isSameSession(expected, actual)) {
      reportEndedSession(401);
      return true;
    }
  } catch {
    return signal.aborted;
  }
  return false;
}

function hasJsonContentType(headers: Headers): boolean {
  const mediaType = headers
    .get("content-type")
    ?.split(";", 1)[0]
    ?.trim()
    .toLowerCase();
  return (
    mediaType === "application/json" || mediaType?.endsWith("+json") === true
  );
}

async function parseResponseBody(response: Response): Promise<unknown> {
  if (response.status === 204 || response.status === 205) {
    return undefined;
  }

  const responseText = await response.text();

  if (responseText.length === 0) {
    return undefined;
  }

  const responseHeaders = new Headers(response.headers);

  if (!hasJsonContentType(responseHeaders)) {
    return responseText;
  }

  try {
    return JSON.parse(responseText) as unknown;
  } catch {
    return responseText;
  }
}

function createHeaders(headers?: HeadersInit): Headers {
  const requestHeaders = new Headers(headers);
  requestHeaders.set("Accept", "application/json, application/problem+json");
  return requestHeaders;
}

function resolveBody(
  options: ApiRequestOptions,
  headers: Headers,
): BodyInit | null | undefined {
  if (options.json !== undefined) {
    if (!headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    return JSON.stringify(options.json);
  }

  return options.body;
}

export function apiRequest<TResponse>(
  path: string,
  { sessionBound = true, ...options }: ApiRequestOptions = {},
): Promise<TResponse> {
  if (!sessionBound) return send<TResponse>(path, options);

  return runInSession((session) =>
    send<TResponse>(path, {
      ...options,
      // Cancelling also stops a late reply from storing a renewed cookie.
      signal: options.signal
        ? AbortSignal.any([options.signal, session])
        : session,
    }),
  );
}

async function send<TResponse>(
  path: string,
  options: ApiRequestOptions,
): Promise<TResponse> {
  const identity = currentSessionIdentity();
  const headers = createHeaders(options.headers);
  const body = resolveBody(options, headers);

  const response = await fetch(path, {
    ...options,
    body,
    credentials: options.credentials ?? "include",
    headers,
  });

  const responseBody = await parseResponseBody(response);

  if (!response.ok) {
    const error = normalizeApiError(response.status, responseBody);

    if (
      options.signal &&
      !options.signal.aborted &&
      path !== "/api/auth/login" &&
      options.method &&
      options.method !== "GET" &&
      (await isStaleCsrfRejection(error, identity, options.signal))
    ) {
      return discardSessionWork();
    }

    // A reply that outlived its account says nothing about the current one.
    if (!options.signal?.aborted) {
      if (
        error.code === "password_change_required" &&
        typeof window !== "undefined"
      ) {
        window.dispatchEvent(new Event("auth:password-change-required"));
      }

      reportEndedSession(response.status, error.code);
    }

    throw error;
  }

  return responseBody as TResponse;
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}
