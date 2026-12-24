# Staff authentication and sessions: cross account mutation fix

**Fixed in code, not yet checked in the running app. One related risk stays open. December 17, 2026 · `chore/staff-auth-verification` at `6bb415b` plus uncommitted changes**

This follows the [runtime check](2026-12-17-staff-auth-session-verification.md) that reproduced a change being saved under the next account.

**Feature 2 verdict: not passed.** The reproduced defect needs a browser check, and a late cookie renewal can still bring back an earlier account.

## Root cause

A write ran as two requests, a CSRF token request and then the change, and nothing tied either one to the account that started it. The cookie is read when a request is sent, so a delayed change went out under whoever was signed in by then. Replacing the query cache did not stop functions that were already running. The same gap let an earlier save show its notice to the next user.

## Fix

| Where | Change |
| --- | --- |
| [session-scope.ts](../../frontend/src/lib/api/session-scope.ts) | Work belongs to the account signed in when it started. On a change of account it is cancelled and the code waiting on it never resumes |
| [api-client.ts](../../frontend/src/lib/api/api-client.ts) | Every request follows that rule. The session read is the one exception, because it is how the change is learned |
| Import and media uploads | Same rule, and a running upload is aborted |
| [providers.tsx](../../frontend/src/app/providers.tsx) | A wait on a list refresh also ends silently, so no late success notice. A direct switch moves to the dashboard |
| [auth-api.ts](../../frontend/src/features/auth/api/auth-api.ts) and [AuthEndpoints.cs](../../backend/src/Api/Endpoints/Auth/AuthEndpoints.cs) | The CSRF response names the account the token was issued to (`userId`). The browser drops a write when that is not the account that started it |
| Sign in redirect | The return address, which can hold searched text, goes back only to the account that was using it |

The `userId` check covers a tab that has not yet heard about a change in another tab. If the cookie changes again after the token is issued, the server already rejects that token with `400`.

**Deploy the frontend and API together.** Without `userId` the browser refuses every write by a signed in user. Restart a running API before you try this.

## Reproduction and checks

Before the fix, 33 of 33 new operation tests and 2 new address tests failed, and the new server test failed on the missing `userId`. After the fix:

| Check | Result |
| --- | --- |
| Frontend tests | 110 passed |
| Backend unit tests | 114 passed |
| Backend integration tests | 146 passed, 2 skipped |
| Frontend lint, format, build | Clean |
| Backend build and whitespace | Clean, 0 warnings |

The new tests are [session-operations.test.tsx](../../frontend/src/app/session-operations.test.tsx), three cases in [session-lifecycle.test.tsx](../../frontend/src/app/session-lifecycle.test.tsx) and one in [SessionSecurityTests.cs](../../backend/tests/IntegrationTests/Api/SessionSecurityTests.cs).

## Late cookie renewal: open

The session cookie lasts 8 hours and is renewed by any request made after half that time. Logout clears the cookie in the browser but the server keeps no record that it ended.

A temporary integration test, removed afterwards, moved the server clock forward 5 hours and held the browser's handling of one renewed reply. It then signed out, signed in as a second account and applied the held reply. Logout returned `204`, and the session read then returned the **first** account.

The fix narrows this: unfinished requests are cancelled when the tab learns of a change, so their cookies are not stored. It does not close it. A reply that arrives between the logout reply and the cancel, or before another tab hears of the change, can still restore the earlier account. With the `userId` check, a write started by the second account is then dropped and the tab switches to the first account, which shows that account's data.

Closing it needs the server to remember ended sessions, or a different renewal rule. That is a design decision: `/architect ending a session so a late reply cannot restore it`.

## Address state

| Case | Now |
| --- | --- |
| Session ends, another account signs in on the same tab | Dashboard |
| Session ends, the same account signs in | Returns to its page and search |
| Another account takes over directly | Dashboard |
| The tab is reloaded after the session ended | The next account still gets the address, because the reloaded tab does not know who had it |
| Browser Back after a switch | Earlier history entries still hold their addresses. Not run |

The server still refuses data the new account may not read. Removing searched text from addresses altogether is a separate URL state decision.

## Other limits

* A change still travelling when its account signs out is cancelled by the browser. The server may or may not have saved it, and no notice is shown.
* Reads are not checked against an account by the server. Before a tab hears of a change made in another tab, a read can return data for the new account. Found by reading.
* Cancelling an import upload by hand appears never to finish, because that upload has no abort handler. It predates this fix. Found by reading, not run.
* New upload code that does not go through `apiRequest` must use `runInSession`. Consider recording this through `/sync`.

## Reconciled verdicts

| Behavior from the runtime check | Now |
| --- | --- |
| Password change ends other sessions, disable and reactivation, temporary lockout | **PASS carried forward.** Server code for these did not change |
| Required password change | **PASS carried forward** for the server gate and form refusal. Recheck one successful submit |
| CSRF rejection, cookie policy, matching origin, key persistence, role denials, Feature 4 shell smoke | **PASS carried forward.** The CSRF response only gained a field |
| Ended session reaches sign in, logout, cache isolation, logout in another tab, late responses | **Recheck.** Passed before, but their browser code changed |
| Late notification | **Fixed, not run in a browser** |
| Change waiting for its CSRF token | **Fixed, not run in a browser** |
| Address kept for the next user | **Partly fixed, not run in a browser** |
| Late cookie renewal | **Open.** Reproduced in the test host, not in a browser |

Only Feature 2's `Verify it` box is reopened. `Test it` stays ticked, and `Review it` and `Document it` stay open.

## Verification handoff

`/check verify staff authentication and sessions`, limited to the rows above that need it. Use the earlier [script](evidence/2026-12-17-staff-auth-session-verification/harness.js) as a base, a disposable database and two synthetic administrators.

1. Hold `/api/auth/csrf` on an availability save, sign out, sign in as the second account, release. No write is sent and the history gains no row.
2. Repeat with the switch made in a second tab, releasing before the first tab updates.
3. Hold the save itself, then switch. The request shows as cancelled.
4. Switch during a media upload and an import upload. Both stop.
5. Hold the list refresh after a save, then switch. No notice appears.
6. Check the first three address rows.
7. As one account, do one save of each kind, one password change, one logout and one logout of an already ended session. This proves the `userId` check does not block ordinary work.

## Regression test handoff

`/test staff authentication and sessions`. Covered now: every write helper and both uploads across account change, logout and an unannounced cookie change, late answers, running uploads, late notices, address handling and token ownership. Worth adding:

* Two step screens through their real components: create then link media, and profile then access for staff.
* A dialog success notice and a match creation redirect across a switch.
* Browser Back and reload after a switch.
* Late cookie renewal, once its design is decided.
