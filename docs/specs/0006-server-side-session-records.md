# 0006. Server side session records

**Date**: 2026-12-17

**Status**: Accepted

## Summary

Today the sign in cookie carries everything, so a copy renewed just before sign out keeps working, and a late reply can put it back in the browser. The server will keep one record per sign in and refuse any cookie whose record is missing or ended. Sign out then really ends that one session, other devices stay signed in, and everyone signs in once more when this ships. The server also remembers each browser, so a new sign in ends whatever session that browser had before.

## Context

Feature 2 uses an ASP.NET Core Identity cookie that lasts 8 hours and is renewed by use after the halfway point. Sign out deletes the cookie in that browser. The server keeps nothing that says the session ended (basis: `AuthenticationServiceCollectionExtensions.cs`).

A reply to a slow request can carry a renewed cookie. If the browser receives it after sign out, or after a second person has signed in, it stores it, and the first account is back. This was reproduced in the test host: sign out returned `204`, and after a second sign in the session read returned the first account (basis: [the fix report](../reviews/2026-12-17-cross-account-mutation-fix.md#late-cookie-renewal-open)). The browser now cancels unfinished requests when the account changes, which narrows the window and cannot close it.

Staff use shared computers and handle restricted medical data, so sign out must hold. The cookie cannot be read or removed by browser code, so only the server can decide that it is no longer valid. Feature 2 is tagged GA (the stricter release tier with independent review).

## Requirements

**User stories**:

* As a staff member on a shared computer, I want sign out to really end my session, so that the next person can never end up in my account.
* As a staff member with two devices, I want signing out on one to leave the other signed in.

**Acceptance criteria**:

* **AC-1**: After sign out, a cookie from that session is refused: a protected request returns `401` and the session read reports signed out. This holds for a copy renewed before or after the sign out.
* **AC-2**: Signing in over a session that is still live in the same browser ends that earlier session, so a late reply cannot restore it. This also holds when the cookie on the sign in request is no longer accepted (for example its security stamp is out of date) while its record is still live.
* **AC-3**: Signing out ends only that session. Other sessions of the same account keep working.
* **AC-4**: Lifetime does not change. A session lasts 8 hours, is renewed by use, and a renewed session keeps working past its first 8 hours. The server refuses a session at or past its recorded expiry, even if the cookie itself would be accepted. Renewal is one atomic step (it happens completely or not at all) that applies only to a live record and only moves the expiry later.
* **AC-5**: After a password change the changing browser stays signed in and the account's other sessions are refused, as today.
* **AC-6**: A cookie with no session record (issued before this release, or removed) is refused. Staff sign in once after release.
* **AC-7**: If the end of a session cannot be recorded, sign out reports failure, the cookie stays, and the person sees that sign out failed.
* **AC-8**: Each sign in removes that account's records that ended or expired more than 1 hour ago, in one step. It never removes a live one, two sign ins cleaning up at once do not fail, and cleanup never makes a sign in fail. Records of sessions refused after a password change stay until they expire.
* **AC-9**: CSRF protection, the required password change, disable and reactivation, and lockout (which blocks new sign ins and keeps live sessions) behave as today.
* **AC-10** (real PostgreSQL): when renewal and ending run at the same time, in either order, the record finishes ended, keeps its end time, and the next request is refused.
* **AC-11** (real PostgreSQL): renewals running at the same time leave the latest expiry, and the expiry never moves earlier. An ended, expired or missing record is never renewed or created again.
* **AC-12** (real PostgreSQL): cleanup running at the same time as renewal or as another cleanup raises no error, removes no live record, and brings no removed record back.
* **AC-13**: Work started under one session never runs under a later session, including a later session of the same account. Writes, uploads and retries are dropped, their notices do not show, and cached data is discarded. A password change keeps the same session, so it drops nothing.
* **AC-14**: A browser holds at most one live session. Among sign ins that pass the server's checks (CSRF token, browser cookie, password, sign in age), only the one the server received last can stay live, whichever finishes first. One that finishes after a later one is refused and sets no cookie. So is one that reaches its record step more than 5 minutes after the server received it. A delayed reply never restores the earlier account. A sign in refused by a check does not count: if an earlier reply lands just before it, its CSRF token no longer matches, it shows the existing error, the earlier session stays and the person can retry.
* **AC-15**: No rollback lets a cookie issued before the rollback be accepted. Rollback to an earlier build is blocked until a rollback build is proven to do this.

Ending a session stops later authentication with it. It does not undo changes already saved, and a request that passed the check before the end may still finish.

## Options considered

### Option 1: Own session record per sign in

The cookie carries a random session ID. A new table says whether that ID is still live.

**Pros**: ends exactly one session. The cookie, the framework sign in flow and renewal stay as they are.

**Cons**: a new table and migration, one more primary key read on each signed in request, and everyone signs in once.

### Option 2: The framework's server stored tickets (`ITicketStore`)

The cookie carries only a key and the whole ticket lives on the server.

**Pros**: built into the framework, and sign out removes the entry for you.

**Cons**: on a new sign in the handler reuses the existing key, even for a different person (basis: [handler source](https://raw.githubusercontent.com/dotnet/aspnetcore/v10.0.0/src/Security/Authentication/Cookies/src/CookieAuthenticationHandler.cs)). It also stores serialized identity data.

### Option 3: Sign out everywhere

Sign out changes the account's security stamp (a value that, once changed, voids every cookie of that account).

**Pros**: a few lines and no new table.

**Cons**: signing out on a shared computer also signs out the person's phone and laptop. A second account signing in over the first needs the same handling.

### Option 4: Stop renewing

Every session ends 8 hours after sign in.

**Pros**: no new table.

**Cons**: work can be cut off in the middle of data entry, and a copied cookie still works until it expires.

## Decision

**Chosen option**: Option 1: Own session record per sign in

The server records every sign in and accepts a cookie only while its record exists, belongs to the same account and is not ended or expired (basis: [OWASP session guidance](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html), end the session on the server at logout and issue a new ID at sign in).

## Rationale

Sign out must hold on shared computers, and staff also work from more than one device, so the server has to know which single session ended. Option 3 ends too much. Option 4 changes how long people can work and still leaves copies usable. Option 2 is the closest runner up, but reusing one key across two people is the kind of mixing this work exists to remove.

The record is an allow list (no record means refused) rather than a list of ended IDs. That way a lost or deleted row signs someone out instead of letting a dead cookie in, and removing old rows never lets a cookie back in. Accepting the risk and changing nothing was offered and declined.

The server remembers the browser because a session record alone cannot link two sign ins that overlap. A browser lock that allows one sign in at a time was lighter, but the guarantee would rest on browser code. Leaving the gap open was also declined.

## Feature design

**Data model**: one new table, `staff_sessions` (basis: snake case table names such as `staff_access_profiles`).

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | Primary key, random, created by the server |
| `user_id` | uuid | Required, foreign key to `staff_users`, cascade delete, indexed |
| `browser_ids` | uuid[] | Required, not empty, GIN index (an index for searching inside lists). Every browser ID on the sign in request |
| `created_utc` | timestamptz | Required. When the server received the sign in |
| `expires_utc` | timestamptz | Required. Checked on every request. Only ever moves later |
| `ended_utc` | timestamptz | Empty until sign out or replacement |

One account has many sessions, and one browser has at most one live session. Records belong to the same browser when they share any ID. The browser ID is random and describes nothing about the device. No device or network data is stored.

**Browser cookie**: name `player-performance.browser.<id>`, value `1`, where the ID is a random version 4 GUID. It is `HttpOnly`, `SameSite=Lax`, `Path=/`, secure like the sign in cookie, and kept for 400 days (the longest browsers allow). The session read and the CSRF endpoint set one only when the request carries none. Each successful sign in sends the request's IDs again with a fresh 400 days. The ID is part of the name, so a late reply can add an ID but never replace one. So, unless the browser's cookies are cleared in between, any two sign in requests from one browser share at least one ID, and the record stores them all. A name whose ID is not a GUID is ignored. A request with more than 16 IDs is refused like one with none.

**State**: live (`ended_utc` empty and now earlier than `expires_utc`), then ended (sign out or replacement) or expired. Neither goes back.

**Where the pieces live**:

* The session ID goes into `AuthenticationProperties.Items` (data sealed inside the cookie), not into a claim. The framework copies these items on renewal, and password refresh passes them on but keeps almost no custom claims (basis: [handler source](https://raw.githubusercontent.com/dotnet/aspnetcore/v10.0.0/src/Security/Authentication/Cookies/src/CookieAuthenticationHandler.cs), [sign in manager source](https://raw.githubusercontent.com/dotnet/aspnetcore/v10.0.0/src/Identity/Core/src/SignInManager.cs)).
* `IStaffSessionStore` in Application, the entity and its implementation in Infrastructure, the cookie events in Api (basis: `backend/AGENTS.md`, the layer boundary).
* The cookie events do the work, so every sign in and sign out passes through them (basis: [cookie authentication docs](https://learn.microsoft.com/en-us/aspnet/core/security/authentication/cookie?view=aspnetcore-10.0)):

| Event | Behavior |
|---|---|
| `OnValidatePrincipal` | Run the existing security stamp check first and stop if it rejects. Then refuse when the ID is missing, or no record matches the ID and account, or it is ended or expired. When renewal is due, renew in one conditional update and refuse if it changes no row. Remember the accepted session ID in `HttpContext.Items` for this request, under one fixed key that only this code writes |
| `OnSigningIn` | If the properties already carry an ID (password refresh), do nothing: the cookie keeps its old expiry and the record already covers it. Otherwise run Create (below), add the new session ID and remember it for this request. A refused Create throws a named exception before the cookie is written |
| `OnCheckSlidingExpiration` | When the framework decides to renew, note it, so validation renews the record |
| `OnSigningOut` | End the session accepted on this request before the cookie is deleted. If none was accepted, do nothing and let the cookie be deleted. A thrown error keeps the cookie |

**Store operations**: renew, end and clean up are each one conditional statement, with no read followed by a save. Create needs a check first, so a lock protects it. "Now" comes from the application clock, read once per operation.

| Operation | Effect | Only where |
|---|---|---|
| Renew | Set `expires_utc` to the later of its value and now plus 8 hours | Same ID and account, `ended_utc` empty, `expires_utc` after now. No row changed means refuse |
| End | Set `ended_utc` to now | Same ID, `ended_utc` empty. No row changed is fine |
| Clean up | Delete | Same account, and ended or expired more than 1 hour ago. Rows another transaction holds are skipped (`FOR UPDATE SKIP LOCKED`), so cleanup never waits and cannot deadlock. The hour is far longer than the 5 minute sign in limit |
| Create | Refuse if more than 5 minutes have passed since the server received the sign in, by the clock read after the locks are held. Refuse if a record sharing a browser ID has a later `created_utc`. Otherwise end every record sharing one that has `ended_utc` empty, whatever its expiry or account, and insert | Sign in only, in one `READ COMMITTED` transaction. First, as its own statements, take `pg_advisory_xact_lock(hashtextextended(id::text, 0))` (a lock on a name, not a row) for each browser ID in sorted order. Check in a later statement |

No operation clears `ended_utc`, lowers `expires_utc` or creates a row outside sign in. The API tests use an in memory store that follows the same rules, because the in memory database cannot run these statements. The real store is proven on PostgreSQL.

**Same account sign in (AC-13)**: today the browser cancels work only when the account ID changes (basis: `session-scope.ts`), and a CSRF token (the value that proves a write came from this app) is tied to the user, not the session. So a tab that misses the signed out moment can send old work under the new session. Two small changes close this:

* The session read, sign in, password change and CSRF responses carry `sessionKey`: lowercase hex of the SHA-256 digest (one way fingerprint) of the session ID's lowercase 36 character form. The browser treats a change of account **or** key as the existing account change: cancel work and replace the cache. Each write compares the CSRF reply's key with the key its work started under. A sign in starts with none, so receiving one does not cancel it. For the same account the page stays where it is.
* The CSRF token is bound to `sessionKey` through `IAntiforgeryAdditionalDataProvider`, so the server refuses a token from an earlier session. This covers the moment between the browser's check and the write arriving. Every signed in write already checks the token.

A refused cookie is rejected and left in place, as today. The record can end up later than the cookie, never earlier, because the renewal decision comes first and the record is written before the cookie is sent. The framework may still rewrite it during renewal. It carries the same ID, so it stays refused. A test must assert this, because the framework's behavior here is not certain.

The app does not use the framework security stamp validator (a checker that renews the cookie every 30 minutes). Only the halfway renewal and a sign in reissue the cookie. If that validator is ever added, the expiry handling here must be revisited.

**API surface**: no new endpoints. Four responses gain one field. The session read, CSRF and successful login replies may set the browser cookie.

| Endpoint | What changes |
|---|---|
| `POST /api/auth/login` | Records a session and ends this browser's other sessions. A missing browser cookie gets `400` `browser_unrecognized`, checked before the password so it cannot affect lockout. A refused Create is caught in `IdentityAuthenticationService` and returned as `sign_in_superseded` (also for a sign in over the age limit), mapped to `409` (unmapped codes become `422` today). A failed or refused sign in changes no session record. Failed passwords still count toward lockout |
| `POST /api/auth/logout` | Ends the session. If that cannot be recorded, the existing unhandled error reply (`500`) and the cookie is kept. A refused cookie still gets `401`, as today, and the browser already treats that as signed out |
| `POST /api/auth/change-password` | Same session ID and the same expiry. Sign in writes nothing to the record |
| `GET /api/auth/session`, `GET /api/auth/csrf`, login and change password | Add `sessionKey` (empty when signed out) |
| `GET /api/auth/session`, `GET /api/auth/csrf` | Set a browser cookie when the request has none |
| `GET /api/auth/session` for an inactive account | Already signs out, so a failed store write now fails the read |
| Any signed in request | `401` for a missing, ended or expired session |

**Value sourcing**:

| Action | Value | Source |
|---|---|---|
| Sign in | Session ID | New random identifier made by the server |
| Sign in | `user_id` | Name identifier of the signed in principal |
| Sign in | `created_utc` | The application clock (`TimeProvider`, also used by the cookie options), read by a small middleware before `UseAuthentication` and kept in `HttpContext.Items`. A sign in without it fails |
| Sign in | Age limit | Fixed at 5 minutes, measured from `created_utc` |
| Sign in | `browser_ids` | All browser cookies on the login request |
| Sign in | `expires_utc` | `ExpiresUtc` from the cookie's sign in properties |
| Renewal | `expires_utc` | That clock plus `ExpireTimeSpan` (8 hours) |
| Session, CSRF, login and password change replies | `sessionKey` | Derived from the session ID accepted or created on this request, as defined above |
| Sign in | Earlier sessions to end | Every unended record sharing a browser ID with the login request |
| Each request | ID and account to check | Cookie items and the name identifier claim |
| Sign out | Session to end | ID accepted on the logout request |
| Sign out | `ended_utc` | The handler's clock |
| Sign in | Records to remove | Same `user_id`, and ended or expired more than 1 hour ago |

**Key invariants**:

* A cookie is never accepted without a live record for the same account.
* A sign in leaves no other live session under any browser ID on its request.
* Cleanup cannot remove the record that would refuse an earlier sign in. A later record is kept at least 1 hour after it ends, and it ends after the earlier request was received. No sign in can create a record more than 5 minutes after that.
* The only write that touches `ended_utc` sets it. `expires_utc` only moves later. An ended, expired or missing session never becomes live again.
* Removing old records is best effort, runs after the sign in transaction, and can never fail a sign in. A failure is logged.
* Failing to read the store fails the request, and so does a renewal that cannot be saved. It never skips the check.

**Security model**: only the server reads or writes these records, and no endpoint exposes them. The session ID stays inside the protected cookie and is never logged or returned. `sessionKey` cannot be turned back into the ID and cannot be used to sign in. Log a refused missing or ended session with the account ID only. The browser ID is never logged or returned in a body. It cannot sign anyone in. Someone who copied it could at most end that browser's sessions by signing in with their own account.

**Configuration required**: none.

**Critical test scenarios**:

* Hold a reply that renewed the cookie, sign out, sign in as another account, apply the reply: the first account is not restored. Verifies **AC-1**
* The same with sign in over a live session and no sign out. Verifies **AC-2**
* Two clients of one account, one signs out, the other still reads. Verifies **AC-3**
* Move the clock past halfway, then past 8 hours from sign in: the renewed session still works. Verifies **AC-4**
* Change the password with two clients: the changing browser keeps its session and cookie expiry, the other is refused. Verifies **AC-5**
* Renew a session past halfway, then compare the stored expiry with the cookie expiry: the stored one is not earlier. Verifies **AC-4**
* Present a refused cookie past halfway and check the reply still refuses it. Verifies **AC-1**
* Sign out with a refused cookie: `401`, no store write. Verifies **AC-1**
* A cookie with no ID and a cookie whose row was deleted both get `401`. Verifies **AC-6**
* Make the store fail on sign out: error reply, no cookie deletion. Verifies **AC-7**
* Sign in with rows ended and expired more than 1 hour ago, rows ended and expired less than 1 hour ago, and a live row: only the older two are removed. Verifies **AC-8**
* The existing session security and authentication tests pass unchanged. Verifies **AC-9**
* Hold a password change reply, sign in as another account over the old cookie, apply the reply: refused. Verifies **AC-2**
* A record past its expiry refuses a cookie that is not yet expired. Verifies **AC-4**
* On PostgreSQL with two connections, hold one operation's row lock and start the other: renew against end in both orders, two renewals, renew of an ended, expired and missing row, cleanup against renew, against cleanup and against sign in. Verifies **AC-10**, **AC-11**, **AC-12**
* A CSRF token from an earlier session of the same account, sent with the new session's cookie, gets `400`. Verifies **AC-13**
* In the browser, hold a write before its token request and an upload in progress, then end the session and sign in as the same account in another tab, so this tab only ever sees the new session: nothing is sent, the upload stops, no notice shows. A password change cancels nothing. Verifies **AC-13**
* Hold A's sign in reply, sign in as B from the same browser (B's request carries A's browser cookie but not A's session), apply the reply: A is refused. Verifies **AC-14**
* On PostgreSQL, two sign ins of one browser, finishing in both orders and at the same time: only the later received one is live, and a refused one gets `409` with no cookie. Verifies **AC-14**
* On PostgreSQL, A carries browser ID X only and B carries X and W, B finishing first: only B is live. Verifies **AC-14**
* On PostgreSQL, a renewal reads the clock just before expiry and runs after a sign in that read it just after: one live session remains. Verifies **AC-11**, **AC-14**
* Receive sign in A, then B signs in, signs out and signs in on another browser. A inside 5 minutes is refused because B's record is still there. A past 5 minutes is refused by age. Both get `409` with no cookie. Verifies **AC-8**, **AC-14**
* A sign in without a browser cookie gets `400` and leaves the lockout count unchanged. A's reply landing between B's CSRF token and B's sign in gives B `400` and the existing error. Verifies **AC-14**
* Two browser cookies issued to one cookie jar are both kept, and a later sign in ends sessions under either. A different cookie jar is untouched. Verifies **AC-14**, **AC-3**
* The release note states that rollback to an earlier build is blocked. Verifies **AC-15**

The two same account tests should fail on today's code. That follows from reading it and has not been run.

The PostgreSQL tests run through the disposable entry point in `scripts/postgres.py`. A skipped run does not count.

## Build plan

Ordered as a thin working path first, then the edges (basis: your `AGENTS.md`, Tracer Bullet).

1. Write the failing late reply test, then add the entity (with `browser_ids`), configuration, one additive migration and the store with its conditional statements. Satisfies **AC-1**, **AC-6**
2. Join the path: issue and read the browser cookie, record on sign in, check on each request, end on sign out. The late reply test and the two client test pass. Satisfies **AC-1**, **AC-3**, **AC-6**
3. Write the failing overlapping sign in tests, then add the locked Create, the received time and the refused sign in. Keep the ID and expiry through a password change. Run the PostgreSQL tests, not skipped. Satisfies **AC-2**, **AC-5**, **AC-14**
4. Check expiry, renew, and remove ended or expired records at sign in. Run the PostgreSQL concurrency tests, not skipped. Satisfies **AC-4**, **AC-8**, **AC-10**, **AC-11**, **AC-12**
5. Write the failing same account tests, then add `sessionKey`, the CSRF binding and the browser change. Satisfies **AC-13**
6. Prove the sign out failure path. The user menu and password page already show a failure message, so add a test for it. Run the existing suites. Satisfies **AC-7**, **AC-9**
7. Apply the migration to disposable PostgreSQL and repeat the path through Vite. Add a release note that everyone signs in once and that rollback is blocked. Satisfies **AC-4**, **AC-6**, **AC-15**

## Migration plan

**Strategy**: one release, no data backfill.

**Phases**:

1. Apply the migration as its own deployment step. The old code ignores the new table.
2. Deploy the API and the browser build together. Older cookies are refused at once. Ship outside match time, because unsaved form entry is lost at that moment.

**Rollback**: blocked. Fix faults forward. An earlier build would accept cookies that were signed out under the new one. Rotating the Data Protection keys (the keys that seal cookies) does not prevent this, because older keys still open older cookies.

Feature 19 may lift the block only with a rollback build proven to refuse every earlier cookie, for example by sealing the sign in cookie under a new purpose (a label mixed into the encryption) through `TicketDataFormat`. It needs a new purpose for every rollback, and every live record ended before rolling forward again. Nothing is deployed today, and no automated deployment exists to enforce the block.

**Risks**: a fault in the check signs everyone out. The pending migration health check should block a deploy that skips phase 1.

## Consequences

**Positive**:

* Sign out ends the session on the server.
* A later sign out everywhere or session list needs no new data.

**Negative and tradeoffs**:

* One more database read on every signed in request, and one write when a session is renewed.
* A late reply can still overwrite the next person's cookie with a dead one. They are then asked to sign in again. That is safe and mildly annoying.
* Everyone signs in once at release.
* Sign out now needs a successful database write.
* A long lived random cookie now identifies each browser and links the sign ins made in it.
* Sign ins are ordered by when the server receives them. A request held up before it reaches the server counts as later. The browser's cancellation narrows this and cannot close it.
* A refused overlapping or over age sign in shows the existing general sign in error.
* Clearing the browser's cookies while a sign in is still in flight breaks the link between the two, so the earlier account can come back.
* The order relies on one application clock. Equal times let the last to finish win, and a clock that steps back refuses sign ins with `409` until it catches up. Revisit it before running more than one API instance.
* A fault found after release is fixed forward until Feature 19 proves a rollback build.
* If the store is down, any request that carries a cookie fails, anonymous pages included. The security stamp check already reads the database on those requests today.

**Neutral**:

* The browser's session boundary grows from account to account and session, and four responses gain `sessionKey`.
* A tab that sees a new session of the same account reloads its data, and unsaved form entry there is lost.
* The [.NET 10 spec](0005-dotnet-10-lts-upgrade/index.md) checked sign out by cookie removal only. This adds server revocation and does not replace that spec.

## Follow-up

* [x] Carry the rollback block into [Feature 19](../scope/deferred-and-excluded.md#19-production-deployment--in-progress--needs-a-decision--ga) through `/scope`.
* [x] Link this spec to [Feature 2](../scope/foundations-and-access.md#2-staff-authentication-and-sessions--done--ga) through `/scope`, then build with `/develop`.
* [x] Rerun the browser check for Feature 2 after the build. [December 23 browser and PostgreSQL evidence](../reviews/2026-12-24-staff-auth-ga-completion.md#preserved-verification)
* [ ] Consider a sign out everywhere action once this is in use.

## References

**Project sources**:

* `backend/AGENTS.md` and the root `AGENTS.md`
* `AuthenticationServiceCollectionExtensions.cs`, `IdentityAuthenticationService.cs`, `ApplicationSignInManager.cs`
* [Cross account fix report](../reviews/2026-12-17-cross-account-mutation-fix.md)

**Practices and standards**:

* PostgreSQL advisory locks to serialize work that has no row to lock yet, and `SKIP LOCKED` for cleanup that must not wait
* Server side session ending at logout and a new session ID at sign in
* An allow list that fails closed

**Links**:

* [ASP.NET Core cookie authentication](https://learn.microsoft.com/en-us/aspnet/core/security/authentication/cookie?view=aspnetcore-10.0)
* [Cookie handler source, v10.0.0](https://raw.githubusercontent.com/dotnet/aspnetcore/v10.0.0/src/Security/Authentication/Cookies/src/CookieAuthenticationHandler.cs)
* [Sign in manager source, v10.0.0](https://raw.githubusercontent.com/dotnet/aspnetcore/v10.0.0/src/Identity/Core/src/SignInManager.cs)
* [OWASP Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
