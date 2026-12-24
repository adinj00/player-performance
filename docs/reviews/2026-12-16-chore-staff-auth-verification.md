# Review, chore/staff-auth-verification, December 16, 2026

> **Later on December 16:** the three Major findings were reproduced and fixed, see the [fix record](2026-12-16-staff-auth-session-fixes.md). The fixes have not been reviewed yet, so the verdict below stands as recorded.

**Reviewed by**: Claude Sonnet 5.5 (verification and new tests written by GPT in Codex)

**Scope**: 9 changed files (1 test file, 1 scope file, 1 report, 6 evidence files), plus the whole Feature 2 implementation already on main. Branch against main at `6bb415b`, all branch changes uncommitted.

**Verdict**: Changes requested

## Summary

The branch adds CSRF regression tests for logout and password change, records a runtime verification and ticks two Feature 2 checkboxes. The new tests are correct and well isolated, and all 26 focused auth tests pass. The Feature 2 implementation on main has three significant problems in session ending and in the mandatory password change. None of them was introduced by this branch, but they affect whether Feature 2 can close its GA review.

## Major

### 🟠 A password change does not end other sessions, `backend/src/Api/Authentication/AuthenticationServiceCollectionExtensions.cs:38`

Origin: already on main.

**Problem**: The cookie events replace only the two redirect handlers. Nothing sets `OnValidatePrincipal`, so the Identity security stamp is never checked against the cookie. `SecurityStampValidatorOptions` gets a 5 minute interval at line 66, but nothing calls the validator.

**Why it matters**: Someone who knows a temporary password signs in and is held at the password change gate. The real owner then signs in and changes the password. The gate reads the flag from the database, which is now false, so the first session gets full access without knowing the new password. For the bootstrap account that is administrator access. Sliding expiry (lines 36 and 37) keeps the session alive while it is used. A stolen cookie also survives a password change in the same way.

The same cause means the stamp updates on disable and invitation actions (Feature 3) have no effect on cookies. Disabled accounts are still refused by the per request status checks I sampled. After reactivation an old cookie works again.

Spec 0005 says logout does not promise to revoke copied cookies, so copied cookie replay after logout is not part of this finding.

**Suggested fix**: Connect `OnValidatePrincipal` to `SecurityStampValidator.ValidatePrincipalAsync` and keep the two redirect handlers. Keep the existing sign in refresh so the current session survives its own password change. Decide whether a 5 minute delay is acceptable. Add a test with two clients for one account, with the interval set to zero.

**Confirmed by**: reading. I searched `backend/src` for `OnValidatePrincipal`, `AddIdentityCookies`, `AddApplicationCookie` and a session store and found none. Not reproduced at runtime.

### 🟠 The temporary password can be reused as the new password, `backend/src/Infrastructure/Identity/IdentityAuthenticationService.cs:59`

Origin: already on main.

**Problem**: The service checks that the new password matches its confirmation, but not that it differs from the current one. Identity accepts an identical password if it meets the policy. The form schema at `frontend/src/features/auth/components/change-password-page.tsx:20` has no such check either.

**Why it matters**: A user submits the temporary password in all three fields. The flag is cleared and the temporary credential stays valid as the permanent one. Anyone who was told or saw it can keep signing in. The Feature 2 goal is to change a required temporary password, and that can be satisfied without changing anything.

**Suggested fix**: Reject a new password equal to the current one on the server with a stable error code, show a matching message in the form and add a test.

**Confirmed by**: reading. No custom password validator is registered. Not reproduced at runtime.

### 🟠 An anonymous caller can end a signed in user's session, `backend/src/Infrastructure/Authorization/CurrentUserAccessResolver.cs:54`

Origin: already on main.

**Problem**: A temporary lockout from failed sign ins also makes the account inactive for existing sessions. `GetCurrentSessionAsync` then signs that user out (`IdentityAuthenticationService.cs:97` to 104 and 122).

**Why it matters**: A person who knows a staff email sends 5 wrong passwords, which is under the limit of 10 login requests per minute. The signed in user loses data access for 15 minutes and is signed out at the next session check. Repeating this every 15 minutes keeps the only administrator out.

**Suggested fix**: Let the temporary lockout block new password sign ins only, and use the account status to decide whether a live session stays valid. If ending live sessions is intended, record that decision.

**Confirmed by**: reading. The existing lockout test proves the lockout itself. The effect on a live session was not run.

## Minor

### 🟡 Account state is visible without the password, `backend/src/Infrastructure/Identity/IdentityAuthenticationService.cs:30`

Origin: already on main. Disabled, locked and invited accounts return `403 account_unavailable` before the password is checked, while an unknown email returns `401`. Sending 5 wrong passwords also turns `401` into `403` for a real account. An anonymous caller can learn which emails belong to staff. Return the generic failure until the password is proven, or accept and record the disclosure. Confirmed by reading.

### 🟡 No limit on current password guesses, `backend/src/Api/Endpoints/Auth/AuthEndpoints.cs:30`

Origin: already on main. Password change has no rate limit, and a wrong current password does not count toward lockout. Someone at an unattended session can guess the password without limit and then take over the account. Add a rate limit or count the failures. Confirmed by reading.

### 🟡 An expired session leaves the interface stuck, `frontend/src/features/auth/hooks/use-logout.ts:15`

Origin: already on main. The API client does not react to `401`, so protected pages show ordinary errors instead of sign in. Logout then posts to a protected endpoint, gets `401` and reports that logout failed. The cached session still says authenticated until a reload or a later session refetch. Treat `401` as signed out. Confirmed by reading. Not run.

### 🟡 Logout keeps the previous user's cached data, `frontend/src/features/auth/hooks/use-logout.ts:17`

Origin: already on main. Logout resets only the session query. On a shared computer, a second user who signs in on the same tab can see lists loaded by the first user, for up to the 30 second stale time without any server request, even with a narrower team scope. The users page checks the role and the medical page removes restricted queries, so the exposure is mainly ordinary lists. Clear the query cache on logout. Confirmed by reading. Not run.

### 🟡 Security behavior with no test, `backend/tests/IntegrationTests/Api/AuthEndpointsTests.cs`

Origin: already on main. Each of these changes would leave the tests passing, as far as my search shows:

* Removing the password change exemption from logout (`AuthEndpoints.cs:36`), which would trap a user on the change page.
* Making cookies relaxed in Production (`AuthenticationServiceCollectionExtensions.cs:15`). Only the Testing policy is asserted.
* Removing the login rate limit (`AuthEndpoints.cs:28`). No test expects `429`.

The first two Major findings also have no negative test.

### 🟡 The expiry test has no positive control, `backend/tests/IntegrationTests/Api/MigrationSecurityTests.cs:46`

Origin: already on main, and reused as expiry evidence by the new verification report. The test sends a re protected expired ticket with a manual header and expects `401`. It would also get `401` if the header were not sent or the ticket could not be read. Also send a re protected unexpired ticket and expect it to be accepted. Confirmed by reading.

### 🟡 "Test it" is ticked without a test record, `docs/scope/foundations-and-access.md:82`

Origin: this branch. The verification report still says only "Verify it" is checked, the test checkpoint is open and `/test` is next (lines 45 to 49). I found no record of the test run or its counts. Add a short record or update the report. My focused run passed 26 of 26, which is not the full suite.

### 🟡 The report claims more about stale sessions than it shows, `docs/reviews/2026-12-16-staff-auth-verification.md:36`

Origin: this branch. The evidence covers logout in the same browser, where the cookie is simply gone, and ticket expiry. It does not cover another session after a password change. Line 41 assigns account invalidation to Feature 3, but the password change is part of Feature 2. The statement at line 45 that no gaps or defects remain should be revised in light of the Major findings.

## Nits

* ⚪ `backend/src/Infrastructure/Identity/IdentityAuthenticationService.cs:71`, the new password and the cleared flag are saved in two writes, so a failure between them leaves the flag set with the new password already active.
* ⚪ `backend/src/Api/Authentication/AuthenticationServiceCollectionExtensions.cs:57`, the antiforgery cookie is readable by scripts although the frontend takes the token from the response body. Current tests and spec 0005 keep these flags, so change them only by decision.
* ⚪ `backend/tests/IntegrationTests/Api/AuthEndpointsTests.cs:89`, tests on the shared host already use 8 of the 10 login requests allowed per minute, so another login test there could get `429`.
* ⚪ `backend/tests/IntegrationTests/Api/AuthEndpointsTests.cs:352`, the optional `client` argument silently falls back to the shared host if a new isolated test forgets it.
* ⚪ `backend/tests/IntegrationTests/Api/AuthEndpointsTests.cs:81`, the new logout test covers a missing CSRF header but not an invalid one.
* ⚪ `docs/reviews/2026-12-16-staff-auth-verification.md:22`, the browser harness is mentioned but not kept with the evidence, so the fresh run cannot be repeated from the repository.

## Strengths

* The password change gate is global middleware that reads the flag from the database on each request.
* Login, password change and logout all validate CSRF.
* The new tests check that state is preserved, not only the status code. The password change test then succeeds with the original password and a valid token, which proves the rejected request changed nothing.
* The new tests use their own hosts, so they do not share users or rate limit counts.
* The return path after sign in is restricted to internal destinations.

## Test coverage

**New tests.** By reading, each would fail if its guard were removed. Without the CSRF check, logout would return `204` and password change `200`, and the assertions expect `400`. I did not run mutations because this review may not edit code.

**Test host isolation.** No path to a developer database was found. The host is forced to Testing, so User Secrets are not loaded. Factory settings override inherited environment values, the PostgreSQL development guard is off, Identity tests use a separate in memory database per factory, keys are ephemeral and file storage is a temporary folder. The base factory points at an unreachable database. PostgreSQL tests need an explicit environment flag and a disposable target. Settings that the factory does not override, such as rate limits, could still be inherited from a shell. None of the related variables was set here.

**Run.** `AuthEndpointsTests`, `MigrationSecurityTests`, `AuthenticationConfigurationTests` and `StaffAuthorizationTests` with `--no-restore` on the project local SDK: 26 passed, 0 failed, 0 skipped.

**Reused evidence.** The fresh browser ledger matches the claims I compared it with. The three screenshots hold no personal data beyond a synthetic account. The claim that auth code did not change since the Feature 1 baseline `2bf1694` agrees with the git diff.

## Not verified

* No new browser or runtime campaign. The Major findings and the frontend findings were not reproduced in a running app.
* The full backend suite, frontend tests, builds and PostgreSQL tests were not run.
* Production HTTPS, proxy and key storage behavior belong to Feature 19.
* Feature 3 administration and full Feature 4 shell and accessibility checks were out of scope.
