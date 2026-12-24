# Ended session handling and logout cache isolation

**December 17, 2026 · `chore/staff-auth-verification`, not committed**

The two open frontend findings from the [Feature 2 review](2026-12-16-chore-staff-auth-verification.md) were reproduced and fixed. The checks ran in Vitest with the real app and a fake server. A real browser check and an independent review are still pending.

## Reproduced before changing code

Tests live in [session-lifecycle.test.tsx](../../frontend/src/app/session-lifecycle.test.tsx).

| Case | Before | After |
| --- | --- | --- |
| A protected read returns `401` | The page stayed open | Sign in page |
| Logout of an already ended session | Logout failed and the page stayed | Sign in page |
| Next account on the same tab | Saw the previous account's cached list | Loads its own |
| Previous account's read answers late | Shown to the next account | Discarded |
| Logout in another tab | Ignored | This tab signs out too |

A `403` and a wrong password already behaved correctly, and their tests guard that. A rejected logout (`400`, such as a CSRF failure) keeps the session.

## Root causes and fixes

1. **Nothing reacted to `401`.** [api-client.ts](../../frontend/src/lib/api/api-client.ts) and the import and media uploads now report it, except `invalid_credentials`. The app then asks the session endpoint, so a late `401` from an earlier account cannot sign out the next one. Logout treats `401` as done.
2. **One query cache served every account.** [providers.tsx](../../frontend/src/app/providers.tsx) now gives each signed in account its own cache. When the account signs out or changes, the old cache is cleared and every component under the router is rebuilt. This covers every query, including medical data, and local state such as open forms.
3. **Tabs did not tell each other.** A sign in, sign out or account change is now announced to other tabs, which check the session again.

A chosen logout also keeps no return path now, so the next person starts at the dashboard. An ended session still returns to the same page after sign in, as before.

## Results

| Check | Result |
| --- | --- |
| Frontend tests | 74 passed. The statistics test that timed out on December 16 passed in this run |
| Session tests under React StrictMode | 20 passed (the three files matching `session`) |
| Lint, format, build, `git diff --check` | Clean |

Backend code did not change for this work.

Other coverage: [session-query-provider.test.tsx](../../frontend/src/app/session-query-provider.test.tsx) proves a direct account switch drops restricted cached and unfinished reads. [ended-session.test.ts](../../frontend/src/lib/api/ended-session.test.ts) covers which statuses count, including both uploads. These two were written with the fix, so they did not fail first.

## Limits

* An idle tab whose session expired keeps showing what is on screen until its next request. There is no timer.
* After an ended session, or a logout in another tab, the next person to sign in on that tab is sent to the previous address. The server still checks their rights, but the address can hold search filters, including medical ones.
* A save that finishes after an account change can still show its message or move the page.
* A change that was still waiting for its CSRF token when the account switched could be sent with the new account's cookie. This needs a very slow request and was not reproduced.
* Real browser behavior, including focus after logout, was not checked.

## Handoffs

**`/check verify staff authentication and sessions`**, on disposable PostgreSQL:

1. Open a protected page, end the session from another browser with a password change, then move to another page. You reach sign in.
2. Sign in as medical staff, open an injury, log out, sign in as a viewer on the same tab. No restricted content or earlier list appears, also with a slowed network.
3. Keep two tabs open and log out in one. The other reaches sign in.
4. After logout, keyboard focus lands sensibly on the sign in page.

**`/test staff authentication and sessions`**: the regression tests above are in place. Worth adding: the medical page itself, and the password change page when its session ends.

**`/check review staff authentication and sessions`**: include this work with the December 16 session fixes.
