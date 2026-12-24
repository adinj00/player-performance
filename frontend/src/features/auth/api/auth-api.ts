import {
  apiRequest,
  isApiError,
  reportEndedSession,
} from "@/lib/api/api-client";
import { normalizeApiError } from "@/lib/api/api-errors";
import {
  currentSessionIdentity,
  discardSessionWork,
  isSameSession,
  type StaffSessionIdentity,
} from "@/lib/api/session-scope";

import type {
  ChangePasswordRequest,
  CsrfResponse,
  CsrfToken,
  LoginRequest,
  SessionResponse,
} from "../types/session";

export function getSession() {
  return apiRequest<SessionResponse>("/api/auth/session", {
    method: "GET",
    sessionBound: false,
  });
}

async function requestCsrf(
  expected: StaffSessionIdentity | null | undefined,
  allowEnded = false,
): Promise<CsrfToken> {
  const response = await apiRequest<CsrfResponse>("/api/auth/csrf", {
    method: "GET",
  });

  if (
    expected !== undefined &&
    !isSameSession(expected, currentSessionIdentity())
  ) {
    return discardSessionWork();
  }

  // Another tab can replace the cookie before this tab learns of the change.
  const actual = response.userId
    ? { accountId: response.userId, sessionKey: response.sessionKey }
    : null;
  if (expected !== undefined && !isSameSession(expected, actual)) {
    reportEndedSession(401);
    if (allowEnded && !response.userId) {
      throw normalizeApiError(401, null, "Sesija je završena.");
    }
    return discardSessionWork();
  }

  if (!response.requestToken) {
    throw new Error("CSRF token nije dostupan nakon pripreme zahtjeva.");
  }

  return {
    headerName: response.csrfTokenHeaderName,
    token: response.requestToken,
  };
}

export function getCsrf(): Promise<CsrfToken> {
  return requestCsrf(currentSessionIdentity());
}

export async function logout(): Promise<void> {
  try {
    const csrfToken = await requestCsrf(currentSessionIdentity(), true);
    await apiRequest("/api/auth/logout", {
      method: "POST",
      headers: {
        [csrfToken.headerName]: csrfToken.token,
      },
    });
  } catch (error) {
    // The session already ended, so there is nothing left to sign out.
    if (!isApiError(error) || error.status !== 401) {
      throw error;
    }
  }
}

export async function login(request: LoginRequest): Promise<SessionResponse> {
  const csrfToken = await requestCsrf(undefined);

  return apiRequest<SessionResponse>("/api/auth/login", {
    method: "POST",
    headers: {
      [csrfToken.headerName]: csrfToken.token,
    },
    json: request,
  });
}

export async function changePassword(
  request: ChangePasswordRequest,
): Promise<SessionResponse> {
  const csrfToken = await getCsrf();

  return apiRequest<SessionResponse>("/api/auth/change-password", {
    method: "POST",
    headers: {
      [csrfToken.headerName]: csrfToken.token,
    },
    json: request,
  });
}
