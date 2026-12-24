# Staff authentication and sessions: runtime check of the session fixes

> **Later on December 17:** the reproduced change under the next account was fixed, and a late cookie renewal was found to restore an earlier account. The verdict below no longer stands as a whole. See the [reconciled verdicts](2026-12-17-cross-account-mutation-fix.md#reconciled-verdicts). The original record follows unchanged.

**PASS with one open risk · December 17, 2026 · `chore/staff-auth-verification` at `6bb415b` plus uncommitted changes**

The behavior changed by the [session fixes](2026-12-16-staff-auth-session-fixes.md) and the [ended session and cache fixes](2026-12-17-ended-session-and-cache-fixes.md) works in the real application. One documented limit was reproduced and affects the audit record: a change still being sent when the account switches is saved under the next account. It does not give anyone rights they lack, and it needs an unusual delay, so it did not block this checkpoint. You may decide otherwise.

## How it ran

Guarded disposable PostgreSQL (empty at start), the Development API on `http://localhost:5051`, Vite on `http://localhost:5173`, and Playwright with headless Chromium. All data was synthetic. Login rate limits were raised to 500 for the run. Lockout settings were not changed. The backend built with 0 warnings. The API log had no unhandled exceptions or test passwords. All disposable resources were removed and no other Docker resources went missing. [Runtime](evidence/2026-12-17-staff-auth-session-verification/runtime.json) · [Cleanup](evidence/2026-12-17-staff-auth-session-verification/cleanup.json) · [Script](evidence/2026-12-17-staff-auth-session-verification/harness.js)

The injury scenarios used a second administrator, because medical staff cannot choose a team in the interface (see below).

## Verdicts

Check names refer to the [main ledger](evidence/2026-12-17-staff-auth-session-verification/browser.json) and the [ended session ledger](evidence/2026-12-17-staff-auth-session-verification/ended.json).

| Behavior | Verdict | Observed |
| --- | --- | --- |
| Password change ends other sessions | PASS | Other browser got `401` on read and on a second password change, and stayed on sign in after reload. The changing browser stayed signed in (`revocation.*`, `session.changer-survives-reload`) |
| Disable ends a session, reactivation does not restore it | PASS | Next read and write `401`. The old cookie still got `401` after reactivation |
| Required password change | PASS | Direct navigation returned to the change page, protected API `403`. The same password was refused in the form with no request sent, and directly with `422 password_unchanged` (`gate.*`, `same-password.*`) |
| Temporary lockout | PASS | After 5 wrong passwords a new sign in got `403`. The live session kept working and completed its required change (`lockout.*`) |
| Ended session reaches sign in | PASS | From the change page on submit, and from a protected page on its next request. The same user returned to the previous page (`ended.*`) |
| Logout | PASS | `204`, then `401`. Back button showed no earlier data. Logout of an already ended session reached sign in (`logout.*`) |
| Cross account cache isolation | PASS | Next account on the same tab, with API calls slowed by 1.5 seconds, never had the player name or diagnosis in the page (`cache.*`) |
| Logout in another tab | PASS | The other tab left the injury view and later showed the next account (`crosstab.*`) |
| Late responses | PASS | A late `200` with restricted data was not shown. A late `401` did not sign out the next account and set no cookie (`stale.*`) |

One step in the main ledger, `ended-session:harness`, is a script failure and not a product failure. With an administrator the next page was already cached, so no request was made. The ended session ledger repeats it correctly.

## Remaining limits

| Limit | Observed | Assessment |
| --- | --- | --- |
| Address kept for the next user | After an ended session or a logout elsewhere, a viewer landed on `/availability` with `teamId` and the earlier `availabilitySearch`, which held a player name, in the address. Nothing restricted rendered, and the same queries from the viewer got `403` | Small disclosure of what was searched, on a shared tab. Not material for authorization. Worth clearing later |
| Idle tab | The injury stayed on screen for 45 seconds with no request, also after a focus event. The server already refused reads and writes. Cached pages can also be browsed until something requests data | Accepted shared screen risk. The server holds. A timer or focus check would be a product decision |
| Late notification | The viewer saw `Dostupnost igrača je ažurirana.` for the earlier account's save. The page did not move | Cosmetic for this message. By reading, the media link message can carry a player or match name. Not run |
| Change waiting for its CSRF token | **Reproduced.** The first account's edit was sent after the switch, returned `200`, and the database recorded it as made by the second account | **Open risk.** The server checked the second account's rights correctly, but the history names the wrong person. It needs the token request to stall through a logout and a new sign in on the same tab. Fix before release is recommended |

The last test delayed the request inside the browser page before it was sent. It shows the outcome, not how often such a delay happens.

## Found outside this scope

The medical page loads teams from `/api/settings/teams`, which only administrators may call. Medical staff got `403`, saw an empty team list and could not open availability or injuries ([screenshot](evidence/2026-12-17-staff-auth-session-verification/medical-staff-team-list.png)). Other pages call the same list, which was found by reading and not run. These files are unchanged on this branch. It needs its own fix.

Keyboard focus after logout rests on the page body, and one Tab reaches the sign in heading. This is left for the Feature 4 verification.

## Reused evidence

| Source | Carried forward |
| --- | --- |
| [December 16 verification](2026-12-16-staff-auth-verification.md) | CSRF rejection, cookie policy, matching origin, key persistence, anonymous and role denials, Feature 4 shell smoke |
| [Session fixes](2026-12-16-staff-auth-session-fixes.md#results) | 114 unit and 145 integration tests passed, 2 skipped |
| [Ended session fixes](2026-12-17-ended-session-and-cache-fixes.md#results) | 74 frontend tests passed, lint, format and build clean |

The test suites were not run again. The tracked source diff was the same before and after this check.

## Gaps

* Production HTTPS, proxy and split origin behavior belong to Feature 19.
* Sliding cookie renewal by a late successful response was not exercised.
* Medical staff could not run the injury steps through the interface.
* Feature 3 administration was used only to create test accounts. It was not verified. Full Feature 4 verification stays open.
* The independent review of these fixes (`/check review`) is still pending.

## Checkpoint

Only Feature 2's `Verify it` box is ticked again. `Review it` and `Document it` stay open.
