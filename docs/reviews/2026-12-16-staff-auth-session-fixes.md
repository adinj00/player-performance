# Staff authentication and sessions: fixes for the three Major findings

**December 16, 2026 · `chore/staff-auth-verification` on top of `6bb415b`, not committed**

All three Major findings in the [Feature 2 review](2026-12-16-chore-staff-auth-verification.md) were reproduced and then fixed. The checks below ran on the integration test host with the in memory database. A real browser, real PostgreSQL and an independent review of these changes are still pending.

## Reproduced before changing code

The tests live in [SessionSecurityTests.cs](../../backend/tests/IntegrationTests/Api/SessionSecurityTests.cs). All five failed on the unchanged code and pass now.

| Finding | Test | Before | After |
| --- | --- | --- | --- |
| Password change keeps other sessions | `PasswordChange_ShouldEndOtherSessionsAndKeepTheChangingSession` | The other session read a protected route (`204`) | `401`, and the changing session stays signed in |
| Same, for disabled accounts | `DisabledAccount_ShouldLoseItsSessionAndNotRegainItAfterReactivation` | The disabled session passed a sign in only route (`204`) | `401`, also after reactivation |
| Temporary password reused | `RequiredPasswordChange_ShouldRejectTheCurrentPasswordAsTheNewOne` | `200` and the flag cleared | `422 password_unchanged` and the gate stays |
| Lockout ends a live session | `FailedLoginLockout_ShouldBlockNewSignInsAndKeepExistingSessions` | Administrator read `403`, and the session check signed the user out | Both keep working, new sign in stays `403` |
| Lockout blocks the required change | `FailedLoginLockout_ShouldNotBlockARequiredPasswordChangeInAnExistingSession` | `403` for the signed in user | `200` |

## Root causes and fixes

1. **The security stamp was never compared with the cookie.** No `OnValidatePrincipal` handler existed. [AuthenticationServiceCollectionExtensions.cs](../../backend/src/Api/Authentication/AuthenticationServiceCollectionExtensions.cs) now rejects a cookie whose stamp no longer matches, on every authenticated request. The unused 5 minute interval setting is removed.
2. **Nothing compared the new password with the current one.** [IdentityAuthenticationService.cs](../../backend/src/Infrastructure/Identity/IdentityAuthenticationService.cs) rejects an identical value. The form shows the same message before sending.
3. **Lockout and account status were treated as one thing.** Sign in still checks both. Live sessions, the session check, password change and [CurrentUserAccessResolver.cs](../../backend/src/Infrastructure/Authorization/CurrentUserAccessResolver.cs) now check account status only.

### Choices you may want to revisit

* **Immediate revocation.** The review asked whether a 5 minute delay is acceptable. With the framework check connected and the interval left at 5 minutes, both stale session tests still failed, so the delay would leave the reported attack open. No specification records that interval.
* **A short own check instead of `SecurityStampValidator`.** The framework validator threw on rejection (`500`), because it signs out a two factor cookie scheme this API does not register. The own check also leaves the 8 hour sliding expiry as it was.
* **The rejected cookie is not deleted.** A late response to an old request therefore cannot clear a freshly issued cookie.
* **The same password rule applies to every change.** Today the interface only offers the required change.
* **Cost.** Each authenticated request now needs the user record. Paths that already load it should reuse it. This was not measured.

## Authority check

No accepted specification conflicts with the three required behaviors. The session rules in [spec 0005](../specs/0005-dotnet-10-lts-upgrade/index.md) say to keep behavior unchanged during the .NET upgrade, which is complete. Nothing was handed to `/architect`.

## Results

| Check | Result |
| --- | --- |
| Backend build | 0 warnings, 0 errors |
| Backend whitespace format and `git diff --check` | Clean |
| Unit tests | 114 passed |
| Integration tests | 145 passed, 2 skipped (baseline 140 passed, 2 skipped) |
| Frontend lint, format and build | Clean |
| Frontend tests, default timeout | 53 passed, 1 timed out. The same statistics test timed out before any change |
| Frontend tests, 30 second timeout | 54 passed |

## Reconciled verdicts

This table covers the [verification report](2026-12-16-staff-auth-verification.md). Its original text and evidence are unchanged.

| Requirement | Standing now |
| --- | --- |
| Active staff sign in | Browser observation holds. Lockout behavior is now covered by automated tests only |
| CSRF protects authentication and unsafe actions | Holds. The automated CSRF tests still pass |
| First password change is mandatory | The earlier PASS missed the same password case. Fixed, needs a browser check |
| Protected session survives reload | Needs a browser check, because every request now checks the stamp |
| Authorization is enforced by the server | Holds. The automated denial tests still pass |
| Staff logout ends the browser session | Holds |
| Stale sessions lose protected access | The earlier PASS covered logout and expiry only. Password change is now covered by automated tests, needs a browser check |
| Local cookie policy, matching origin, key persistence | Holds. Cookie settings and format did not change |
| Feature 4 shell navigation and focus smoke | Holds. Those files did not change |

The statements that auth code was unchanged since `2bf1694` and that no defects remain no longer apply to this working tree.

## Minor and Nit triage

Nothing here was implemented, apart from the tests that the Major fixes needed. On December 17 the first two rows were fixed, see [ended session and cache fixes](2026-12-17-ended-session-and-cache-fixes.md).

| Item from the review | Status | Suggested route |
| --- | --- | --- |
| Expired session leaves the interface stuck | Open, and now more visible, because sessions ended by a password change or disable reach it too | Fix first, `/debug` |
| Logout keeps the previous user's cached data | Open | Fix with the item above |
| No limit on current password guesses | Open. Wrong guesses there never counted toward lockout. A lockout caused elsewhere no longer blocks the form in a live session | Before release, `/develop` |
| Account state is visible without the password | Open | Accept or change it, `/architect` |
| Security behavior with no test | Partly closed. Logout exemption, Production cookie policy and `429` remain untested | `/test` |
| Expiry test has no positive control | Open | `/test` |
| "Test it" ticked without a test record | Partly closed by the counts above | `/test` |
| Stale session claim too broad | Closed by the reconciliation above | None |
| Password and flag saved in two writes | Open. If the second write fails, the user is now also signed out, then must choose another new password | Next change to this service |
| Antiforgery cookie readable by scripts | Open, current spec keeps it | Only by decision |
| Test host nits (login count, optional client, invalid logout token) and browser harness not kept | Open | `/test` |

## Residual risk

Anyone who knows a staff email can still block **new** sign ins for that account for 15 minutes at a time with 5 wrong passwords, including the only administrator. Live sessions now continue. This follows the requested lockout behavior. No other material issue was found in the sign in, session and password change paths that were read. This was not a review of every endpoint.

## Handoffs

**`/check verify staff authentication and sessions`**, on guarded disposable PostgreSQL with two browser contexts for one account:

1. Sign both in, change the required password in one. The other gets `401` and lands on sign in after reload. The first stays signed in after reload.
2. Submit the current password as the new one. The form shows the message, and a direct request returns `422 password_unchanged`.
3. With one context signed in as administrator, send 5 wrong passwords from the other. The first still loads the users page after reload. A new sign in gets `403`.

Other verdicts can be carried forward.

**`/test staff authentication and sessions`**: the regression tests are in place. The remaining gaps are the open test rows in the triage table.

**`/check review staff authentication and sessions`**: have a model that did not write these changes review them. Feature 3 and full Feature 4 verification stay out of scope.
