export interface SessionUser {
  id: string;
  email: string;
  accountStatus: string;
  mustChangePassword: boolean;
  primaryRole: string | null;
  permissions: {
    canVerifyReports: boolean;
    canImportData: boolean;
    canViewMedicalDetails: boolean;
  };
  teamScope: { type: string; selectedTeamIds: string[] };
}

export interface SessionResponse {
  isAuthenticated: boolean;
  user: SessionUser | null;
  sessionKey: string | null;
  /** Set by this browser after a chosen logout. The server never sends it. */
  signedOutByChoice?: true;
}

export interface CsrfResponse {
  csrfTokenHeaderName: string;
  requestToken: string;
  /** The account the token was issued to, null when signed out. */
  userId: string | null;
  sessionKey: string | null;
}

export interface CsrfToken {
  headerName: string;
  token: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}
