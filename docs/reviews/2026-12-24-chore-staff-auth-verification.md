# Review, chore/staff-auth-verification, December 24, 2026

**Reviewed by**: Claude Opus (author on GPT in Codex)

**Scope**: 76 files, branch against main. All changes are uncommitted on top of `6bb415b` (34 tracked, 42 untracked). The authentication code already on main was read too.

**Verdict**: Approve with nits (updated later on December 24 after the Major was closed, see the [reconciliation](#reconciliation-december-24-2026). The first verdict was Changes requested.)

**GA closeout**: The original nine test PostgreSQL result, browser captures and schema recheck are now preserved in the repository. The evidence finding is resolved. The six other Minor findings and four Nits are deferred, with the password change rate limit still due before release. [GA completion record](2026-12-24-staff-auth-ga-completion.md)

## Summary

The change gives every sign in its own server record and refuses any cookie without a live one, as [spec 0006](../specs/0006-server-side-session-records.md) asks. I found no Blocker and no fault in the core session logic by reading. The first pass raised one Major, a test gap in the database check that refuses an expired session or another account. Two new PostgreSQL tests close it. Seven Minor and four Nit findings stay open for separate triage, and several of them date from the December 16 review.

## Reconciliation, December 24, 2026

**The Major is closed.** Two tests were added in `backend/tests/IntegrationTests/PostgreSqlStaffSessionTests.cs` (lines 17 to 62). I read them against the real store, which has not changed since the first pass.

| If this were removed from the store | Would a test fail? |
| --- | --- |
| Expiry condition in `IsLiveAsync` | Yes. The first test expects a refusal exactly at expiry and one microsecond after it, for a record that was never ended |
| Expiry condition in `RenewAsync` | Yes. The same test expects renewal to be refused at both times and the row to stay as it was |
| Account condition in `IsLiveAsync` | Yes. The second test asks with another account while the session is live |
| Account condition in `RenewAsync` | Yes. The second test expects a refusal for the other account and an unchanged row |

The first test would also fail if "later than now" became "now or later". Both tests include a case that must succeed, so they cannot pass by refusing everything. The test clock moves in whole microseconds, which PostgreSQL stores exactly, so the boundary is reliable.

**PostgreSQL run**: the user reports 9 passed and zero skipped. That matches the nine PostgreSQL tests now in the code (seven for sessions and two older ones). I did not watch the run, and no saved output of it was found in the repository.

**Reused**: all other results below come from the first pass today. No tests were run for this reconciliation.

**New problems in the two tests**: none.

**Still to tidy**: `docs/scope/foundations-and-access.md:92` now has "Review it" ticked, but its text still says the fixes await a new review and does not link this report. Line 91 still counts seven database tests. This belongs with the Minor finding about missing records.

## Major

### 🟠 Closed: the real expiry and account check has no test, `backend/src/Infrastructure/Identity/PostgresStaffSessionStore.cs:50`

**Status**: Closed on December 24, see the reconciliation above. The original finding follows unchanged.

**Problem**: `IsLiveAsync` decides on most signed in requests whether the session is still valid. No test asks the real store about an expired record that was not ended, or about a record of another account. The PostgreSQL tests call it only for live and ended records. The API tests that cover expiry use `InMemoryStaffSessionStore`, which has its own copy of the rule. The account condition in `RenewAsync` (line 60) has the same gap.

**Why it matters**: AC-4 says the server refuses a session at or past its recorded expiry. Someone could remove `ExpiresUtc > now` or the account condition from this query and every test would still pass, including the PostgreSQL ones. This is new security logic, so the review guide rates the gap as Major. The current query looks right, so this is a missing guard and not a known bug.

**Suggested fix**: In `PostgreSqlStaffSessionTests`, assert that `IsLiveAsync` returns false exactly at expiry and after it for a record that was never ended. Assert that both `IsLiveAsync` and `RenewAsync` return false for another account. Run them on disposable PostgreSQL with no skips.

**Confirmed by**: reading every call to `IsLiveAsync` in the tests. I did not change the code to prove it.

## Minor

### 🟡 Closing the tab can cancel sign out on the server, `backend/src/Api/Authentication/StaffSessionCookieEvents.cs:119`

**Problem**: Ending the record uses `RequestAborted`. If the person clicks sign out and closes the tab at once, the database write can be cancelled.

**Why it matters**: The session stays live and the cookie stays in the browser. The person has left and never sees a failure. On a shared computer the next person could open that account.

**Suggested fix**: Once a sign out request has passed its checks, end the record without the request's cancellation token. Add a test with a cancelled request.

**Confirmed by**: reading. Not run.

### 🟡 No limit on current password guesses, `backend/src/Api/Endpoints/Auth/AuthEndpoints.cs:34`

**Problem**: Still open from December 16. Password change has no rate limit, and a wrong current password does not count toward lockout. Sign in and sign out both have a limit.

**Why it matters**: Someone at an unattended session can keep guessing, and a correct guess lets them take over the account. The 12 character password rule makes this slow, which is why it stays Minor. The fix record marked it "before release".

**Suggested fix**: Add a rate limit to this endpoint, with a test that expects `429`.

### 🟡 Account state is visible without the password, `backend/src/Infrastructure/Identity/IdentityAuthenticationService.cs:30`

**Problem**: Still open from December 16. An unknown email gets `401`, while a disabled, invited or locked account gets `403` before the password is checked.

**Why it matters**: Anyone can learn which emails belong to staff.

**Suggested fix**: Give the general answer until the password is proven, or record that the club accepts this.

### 🟡 The checks for spec 0006 have no record, `docs/scope/foundations-and-access.md:90`

**Problem**: Build and verify are ticked, and the text says browser and test evidence for AC-1 through AC-15 carries forward. No file in `docs/reviews/` mentions spec 0006 or its session table. The newest browser evidence is from December 17, before this build. The spec itself still has "Rerun the browser check for Feature 2 after the build" open (line 279), and `docs/scope/index.md:42` still says the feature is ready for verification.

**Why it matters**: AC-10, AC-11 and AC-12 can only be proven on real PostgreSQL, and the spec says a skipped run does not count. A reader cannot confirm that those runs happened.

**Suggested fix**: Add a short dated record with the PostgreSQL result, the browser steps and the criteria each one covers. Then make the spec and the index agree with it.

### 🟡 Some protections can be removed without a failing test, `backend/tests/IntegrationTests/Configuration/AuthenticationConfigurationTests.cs:71`

**Problem**: Still open from December 16. Only the relaxed Testing cookie policy is asserted, so nothing proves that cookies are secure in Production. The new browser cookie takes its policy from the same setting. No test expects `429` on sign in or sign out.

**Why it matters**: A mistake in either setting would reach production unnoticed.

**Suggested fix**: Check the Production cookie policy for the sign in, CSRF and browser cookies, and add one test for each rate limit.

### 🟡 After a reload, the next account can get the previous address, `frontend/src/features/auth/route-decisions.ts:45`

**Problem**: Known and still open. The return address is held back only when the tab knows who used it. If the tab reloads after the session ended, the account is unknown and the next person is sent to the old address.

**Why it matters**: The address can hold searched text, such as a player's name. The server still checks what the new account may read.

**Suggested fix**: When the account is unknown, keep the path but drop the search text, or record this as accepted.

### 🟡 Cancelling an import upload never finishes, `frontend/src/features/imports/api/imports-api.ts:115`

**Problem**: Already on main and outside Feature 2, but this function was changed here. Cancelling stops the request, yet nothing settles the promise. The media upload has an `onabort` handler and this one does not.

**Why it matters**: The dialog stays in its uploading state and the cancel message in `imports-page.tsx:619` never shows.

**Suggested fix**: Add the same abort handling as the media upload, with a test. **Confirmed by**: reading. Not run.

## Nits

- ⚪ `backend/src/Api/Authentication/StaffBrowserCookies.cs:18`, a browser that somehow holds more than 16 browser cookies cannot sign in until they are cleared, and the message tells the person to refresh, which does not help. This follows the spec and is very unlikely.
- ⚪ `backend/src/Api/Authentication/StaffSessionCookieEvents.cs:93`, a sign in ends earlier sessions by browser ID only. If only the browser cookie was lost, the session accepted on the same request stays live. The spec accepts cleared cookies, but ending the accepted session as well would be a cheap extra guard.
- ⚪ `backend/src/Infrastructure/Identity/IdentityAuthenticationService.cs:84`, the new password and the cleared flag are still saved in two writes. Open from December 16.
- ⚪ `frontend/src/features/auth/components/change-password-page.tsx:83`, the sign out failure message is tested in the user menu but not on this page.

## Strengths

- The store uses single conditional statements, and sign in takes its locks in a fixed order and checks again after waiting. By reading, an ended session cannot come back.
- The CSRF token is bound to the session, so the server refuses old work even when the browser check is too late.
- The PostgreSQL tests hold real locks and test both orders. The API tests replay real late cookies and check that a refused sign in sets none.
- Browser work is tied to its session in one shared place, and the tests cover many write types and both uploads.

## Earlier risks

| Risk | Now |
| --- | --- |
| Password change kept other sessions | Closed, with a test |
| Temporary password could be reused | Closed, with tests on the server and the form |
| Failed sign ins ended a live session | Closed, with tests |
| Late cookie renewal restored an earlier account | Closed in code, with API tests. The browser run has no record |
| Change saved under the next account | Closed in code, with tests on both sides. The browser run has no record |
| Ended session left the page stuck, and cached data stayed after sign out | Closed, with tests |
| Expired cookie test had no positive control | Mostly closed. The new renewal test accepts a renewed session and refuses an expired one |
| Password guesses, visible account state, untested protections, address after reload, import cancel, two writes | Open, listed above |
| New sign ins can be blocked for 15 minutes with 5 wrong passwords | Open and accepted in the December 16 fix record |

## Test coverage

**Covered**: late replies, replacement, sign out failure, password change, overlapping and old sign ins, missing records, CSRF across sessions, cleanup, and browser behavior on account and session changes.

**Covered since the first pass**: the real store's expiry and account conditions, for both checking and renewing.

**Not covered**: a cancelled sign out, Production cookie security and rate limits.

**Run in the first pass, before the two new tests, and reused here**

| Check | Result |
| --- | --- |
| Backend build | 0 warnings, 0 errors |
| Unit tests | 114 passed |
| Integration tests | 156 passed, 7 PostgreSQL tests skipped |
| Frontend tests | 119 passed |
| Frontend lint, format and type check | Clean |
| Backend whitespace format and `git diff --check` | Clean |

The counts match the 270 .NET and 119 frontend tests that the scope file states. The two new tests are not in these counts.

## Not verified

- I did not run or watch any PostgreSQL test, because this review may not use a database. There were seven in the first pass and there are nine now. The 9 passed and zero skipped result is reported by the user. I checked locking, cleanup and the migration by reading only.
- The app was not started and no browser check was made.
- The generated migration designer file, the screenshots and the evidence ledgers were not read in full.
- Framework behavior was judged from knowledge and the passing tests. The framework source was not opened.
- Production HTTPS, proxy and more than one API instance belong to Feature 19.
