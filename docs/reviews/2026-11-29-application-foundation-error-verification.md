# Application foundation API error and development configuration verification

29 November 2026. Original JSMastery /check verify, feature mode, focused on the three application defects corrected during /debug. Independent runtime observations against the current checkout, HEAD 55528a676e182e7e88fe55eb30ae2c7a935fdc60. The verification run made no application, scope, specification, test or skill edits. This durable record was subsequently authorized by the engineer. It preserves the completed run and its /test handoff; no checks were rerun to write it.

The three fixes PASS. Overall Feature #1 remains incomplete. No overall Verify box was ticked. The existing specification 0002 AC-1 through AC-8 passes are retained from the [consolidated PostgreSQL report](2026-11-29-application-foundation-postgresql-verification.md), not claimed as a fresh repetition of that campaign. The governing enhancement contract remains [specification 0002](../specs/0002-postgresql-docker-development/index.md).

## Authority and boundary

Read the root, backend and frontend AGENTS.md, current scope index and foundations area, DESIGN.md, both specification 0002 files, the consolidated PostgreSQL verification report and its evidence inventory, and the complete current implementation changes, including new guard, checker, factory test, Compose definition, scripts and guide. At verification time, no base to HEAD implementation difference existed against main. The implementation changes were uncommitted. No review mode or next workflow was started.

The retained source baseline was compared with current SHA256 hashes. Only ProblemDetailsExtensions.cs, frontend/.env.example, api-client.ts, api-errors.ts and the PostgreSQL guide differ from that baseline. The guide change describes the corrected browser origin. Migration, ownership, target guard, provider and cleanup implementation remain unchanged. The recorded comparison covered 807 files. The consolidated report and its evidence remain intact.

## Runtime verdicts

| Fix | Verdict | Observed evidence |
| --- | --- | --- |
| Malformed JSON handling | PASS | POST /api/auth/login with truncated JSON, numeric email, empty body and JSON null returned 400, application/problem+json, title Bad request and a nonempty traceId. No parser detail, source path or stack appeared. The HTTP ledger below retains each request result. The browser independently recorded a parsed 400 through the actual shared client. |
| Shared frontend ProblemDetails client | PASS | The actual Vite served apiRequest and auth modules parsed real 400, 401, 403, 404 and 500 responses. Real 422 password policy responses were separately observed over HTTP; field map parsing was exercised with controlled browser responses. Codes and trace IDs survived. Controlled browser response fixtures also preserved top level errors, nested extensions.errors, legacy extensions fields and nested code and traceId. A 500 fixture suppressed title, detail and validation fields while preserving its code and trace. The password_change_required event fired exactly once. |
| Development API origin | PASS | The scratch launcher read the exact public values from frontend/.env.example into the native Vite child environment. No frontend environment file was edited. The native API used its actual http launch profile at localhost:5051. Chromium visited localhost:5173/players, redirected to /sign-in, and received GET localhost:5051/api/auth/session 200. The recorded value was VITE_API_BASE_URL=http://localhost:5051. The browser network ledger recorded the successful session request at that origin. |

Representative malformed response, traceId 0HNQE3N8333IV:00000001: status 400, title Bad request, RFC 9110 type, no detail. Other input variants have distinct recorded trace IDs.

The field error trials used Playwright response fulfillment on one explicitly synthetic path, /api/__synthetic_client_probe. They executed the actual shared client through browser fetch. They are client contract observations, not claims that the API emitted those field maps. Results recorded in the tool transcript were:

| Fixture | Result |
| --- | --- |
| Mixed case Application/Problem+Json with charset | 422, validation_failed, synthetic-top, email Required and name Too long preserved |
| Nested extensions | 422, validation_failed, synthetic-nested, email Invalid preserved |
| Legacy application/json | 400, requestId synthetic-legacy normalized to traceId, email Required preserved |
| Deliberately sensitive server fixture | 500, Zahtjev nije uspio., null detail, null validationErrors, server_error and synthetic-server preserved |
| Password gate fixture | 403, password_change_required, synthetic-gate, one auth event |

The route fulfillments were removed after each fixture. Other requests used the real API and the owned PostgreSQL database.

## Exception and authentication regressions

A genuine unexpected exception was induced by temporarily renaming staff_users only in the disposable database. Real POST /api/auth/login returned HTTP 500, title Unexpected server error, traceId 0HNQE3N8333IR:0000000C, with no detail. The actual browser client used title Zahtjev nije uspio. and null detail. Server logs retained the Npgsql 42P01 exception and stack for diagnosis. The sanitized response is reproduced below. The browser form rendered Prijava trenutno nije uspjela. Pokušajte ponovo. The captured screenshot and accessibility snapshot both showed that text and an empty password input. The table was restored, readiness returned healthy and anonymous session remained unauthenticated in the recorded recovery response at 2026-11-29T13:42:18.0115991+00:00.

Real missing CSRF requests returned 400 with safe guidance. Anonymous protected access returned 401. Wrong credentials for an existing active account and an unknown email returned the same 401 invalid_credentials body, apart from the trace. The form displayed E-mail adresa ili lozinka nisu ispravni. and cleared the password input. The screenshot and accessibility snapshot confirmed that message and an empty password input.

A successful cookie and CSRF login established the synthetic ADMIN session with mustChangePassword true. Protected /api/players remained 403 password_change_required. Password confirmation mismatch stayed 400, weak password stayed 422 password_validation_failed, and missing CSRF prevented password change. Logout stayed 204 and later protected access stayed 401. No rejected login issued an authentication cookie.

Five failed password attempts caused real Identity lockout. The browser client changed from 401 invalid_credentials to 403 account_unavailable on the fifth attempt. The form showed Ovaj korisnički račun trenutno nije dostupan. A subsequent request with the correct private password still returned 403 and issued no authentication cookie. SQL confirmed future LockoutEnd, LockoutEnabled true, RequiresPasswordChange true and 22 migrations. The screenshot and accessibility snapshot confirmed the unavailable account message. The SQL and response evidence is reproduced below. No authentication settings were weakened. This checks the corrected paths, not a complete authentication security or timing audit. The existing distinction between an unavailable account and invalid credentials is retained behavior.

Unsupported media type remained structured 415. Unknown route remained structured 404. Wrong method remained structured 405. Browser console entries were expected HTTP failures from these explicit negative trials, with no additional application exception or warning. The console ledger contained only the expected failed HTTP requests from these negative trials and controlled fixtures.

## Quality evidence

| Command | Actual result |
| --- | --- |
| dotnet build PlayerPerformance.sln --no-restore | Exit 0, zero warnings and errors |
| dotnet test PlayerPerformance.sln --no-build --no-restore | Exit 0, 112 unit and 49 integration passes, one intended PostgreSQL opt in skip |
| npm.cmd run test | Exit 0, five files, 24 tests |
| npm.cmd run lint | Exit 0 |
| npm.cmd run build | Exit 0 |
| npm.cmd run format:check | Exit 1, existing frontend/AGENTS.md finding only |
| dotnet format PlayerPerformance.sln whitespace --no-restore --verify-no-changes | Exit 1 in this run, the same six existing files |
| git diff --check | Exit 0 |

The ordinary PostgreSQL case was intentionally not opted in here. Existing independent real Npgsql evidence is retained. This run itself used a new PostgreSQL 18.7 scratch volume, explicit migrations and actual native API database queries. It did not repeat the legacy, overlap, persistence, unsafe cleanup or first creation port conflict campaigns.

## Exact remaining work

1. Formatting remains open. Frontend: frontend/AGENTS.md. Backend: PhysicalMetricEndpoints.cs (4), AuditContracts.cs (4), PhysicalWorkloadContracts.cs (3), AuditLogConfiguration.cs (6), AuditStore.cs (7), ImportOptions.cs (2). These are inherited findings, not regressions from the fixes.
2. The current light interface still differs from DESIGN.md. Preserve the separate design decision. This run observed the existing light sign in surface; it did not assess every protected surface.
3. Authenticated Nuqs URL state remains NOT RUN. Authentication checks in this run do not verify filter, pagination, reload, history or URL behavior.
4. Configuration architecture remains a separate decision. Retain the documented difference between launcher backend dotenv overlay and native dotenv fallback precedence. No configuration redesign or removal migration was performed.
5. First admin provisioning remains separate. Retain the empty store bootstrap requirement, later launch without enabled bootstrap once users exist, and legacy email disambiguation dependency. Synthetic scratch provisioning here does not settle a replacement provisioning design.

No new functional regression was found in the exercised correction paths. The three old defect entries are superseded by this focused evidence, while the scope files deliberately remain unchanged. No new feature completion or whole foundation acceptance is inferred.

## Regression coverage handoff for /test

Preserve the handoff, without starting that workflow:

1. Backend integration coverage for malformed, typed, empty and null JSON yielding safe 400 with application/problem+json and traceId, plus a genuinely thrown service exception yielding safe 500. Include 404, 405 and 415 status paths.
2. Shared client coverage for problem+json with charset and media case, real serialized extension fields, nested extension fields, field arrays, legacy maps and request IDs, safe 500 normalization, and the password change event.
3. Authentication coverage for localized invalid credentials and unavailable account messages, generic server failure, password clearing, CSRF enforcement, required password change, password policy, lockout and logout. Preserve the existing authentication security tests.
4. A focused environment and browser smoke proving that values from the example reach the actual HTTP profile at 5051. Keep it separate from configuration architecture and provisioning design.

The existing 24 Vitest cases do not provide maintained coverage for these changed API client modules. No test source was added in verify mode.

## Preservation and cleanup

The engineer authorized this durable report after the original scratch only verification completed. This record supplements the consolidated PostgreSQL report. It embeds the relevant sanitized execution evidence and does not rely on temporary file links. Passwords, connection secrets, cookies, CSRF tokens and private keys are excluded. The generated scratch credential file was removed after cleanup; the recorded evidence scan found no generated password in the retained evidence.

Only the verification process trees and the newly owned scratch container, network and volume were selected for cleanup. Both process tree stops exited 0. The owned scratch receipt was removed after cleanup. The recorded before and after Docker resource sets were identical, including the existing development container and volume. Native PostgreSQL service state was Running before and after; no native database query was performed. All 821 preexisting files checked, including private configuration and existing verification evidence, retained their original hashes.

Scope and specifications were not changed, no boxes were ticked, and there was no commit or push. Saving this report adds only the requested document. It does not advance Feature #1 or specification status, start /test, or repeat any runtime or quality check.


## Recorded execution ledger

These results come from the completed independent run, not from a new execution while saving this document. Python 3.12 drove real HTTP requests and the existing guarded PostgreSQL helper. Playwright MCP drove Chromium and imported the actual Vite served client modules.

The disposable project was `scratch-run-12`, using `postgres:18.7-trixie`, host `127.0.0.1`, Docker assigned port `55476`, database `player_performance` and owner `app_user`. Its container ID was `7986c9db7f5b6775924097929015bad4f5c7e0dc5fcb7e87d24f4d15f0c0cd20`. It had a private project volume and target metadata. No development volume or unrelated Docker resource was used for the failure injection.

The recorded native API command, from `backend/`, was:

```powershell
dotnet run --no-build --project src/Api/PlayerPerformance.Api.csproj --launch-profile http
```

The existing guarded helper applied explicit migrations only to that scratch target before startup. The native API used synthetic bootstrap inputs in its private process environment and separate scratch storage, imports and key directories. Those inputs did not alter the existing backend environment file.

The recorded frontend command, from `frontend/`, was:

```powershell
npm.cmd run dev -- --host localhost --port 5173 --strictPort
```

The launcher parsed `frontend/.env.example` and passed its exact public value `VITE_API_BASE_URL=http://localhost:5051` into the Vite process. It did not copy the example over an existing local file or claim that Vite automatically loads `.env.example`.

All request paths in the following table use the real origin `http://localhost:5051`. All recorded error responses in this table used `application/problem+json`. Successful JSON responses used `application/json; charset=utf-8`; logout had no body or content type. CSRF tokens and cookie values are omitted.

| Request | Input or state | HTTP | Recorded result | Trace ID |
| --- | --- | --- | --- | --- |
| `GET /health/live` | Healthy startup | 200 | ok | None |
| `GET /health/ready` | Healthy startup | 200 | All four dependency checks healthy | None |
| `GET /api/auth/session` | Healthy startup | 200 | isAuthenticated=false, user=null | None |
| `POST /api/auth/login` | Truncated JSON | 400 | Bad request | 0HNQE3N8333IV:00000001 |
| `POST /api/auth/login` | Numeric email | 400 | Bad request | 0HNQE3N8333J0:00000001 |
| `POST /api/auth/login` | Empty body | 400 | Bad request | 0HNQE3N8333J1:00000001 |
| `POST /api/auth/login` | JSON null | 400 | Bad request | 0HNQE3N8333J2:00000001 |
| `POST /api/auth/login` | text/plain body | 415 | Unsupported media type | 0HNQE3N8333J3:00000001 |
| `GET /api/no-such-verification-route` | Unknown route | 404 | Resource not found | 0HNQE3N8333J4:00000001 |
| `POST /api/auth/session` | Unsupported method | 405 | Method not allowed | 0HNQE3N8333J5:00000001 |
| `GET /api/players` | Anonymous caller | 401 | Unauthorized, Authentication is required to access this resource. | 0HNQE3N8333J6:00000001 |
| `POST /api/auth/login` | Valid shaped login, missing CSRF | 400 | Invalid CSRF token, A valid CSRF token is required for this request. | 0HNQE3N8333J7:00000001 |
| `GET /api/auth/csrf` | CSRF preparation, token present | 200 | tokenPresent=true, token omitted | None |
| `POST /api/auth/login` | Unknown synthetic email | 401 | Unauthorized, invalid_credentials, Invalid email or password. | 0HNQE3N8333J9:00000001 |
| `POST /api/auth/login` | Existing active account, wrong password | 401 | Unauthorized, invalid_credentials, Invalid email or password. | 0HNQE3N8333JA:00000001 |
| `POST /api/auth/login` | Valid synthetic credentials and CSRF | 200 | isAuthenticated=true, ADMIN, mustChangePassword=true, authentication cookie set | None |
| `GET /api/players` | Authenticated, temporary password | 403 | Password change required, password_change_required, You must change your password before accessing this resource. | 0HNQE3N8333JC:00000001 |
| `GET /api/auth/csrf` | CSRF preparation, token present | 200 | tokenPresent=true, token omitted | None |
| `POST /api/auth/change-password` | Mismatched confirmation | 400 | Request could not be completed, password_confirmation_mismatch, The new password confirmation does not match. | 0HNQE3N8333JE:00000001 |
| `POST /api/auth/change-password` | Weak new password | 422 | Request could not be completed, password_validation_failed, The new password does not meet the configured requirements. | 0HNQE3N8333JF:00000001 |
| `POST /api/auth/change-password` | Missing CSRF | 400 | Invalid CSRF token, A valid CSRF token is required for this request. | 0HNQE3N8333JG:00000001 |
| `POST /api/auth/logout` | Authenticated with CSRF | 204 | No content, authentication cookie cleared | None |
| `GET /api/players` | After logout | 401 | Unauthorized, Authentication is required to access this resource. | 0HNQE3N8333JI:00000001 |

The truncated input was `{"email":`. The numeric email input was `{"email":12,"password":"x"}`, with a synthetic placeholder password. The empty and null trials used an empty body and literal `null`. Their common response shape was:

```json
{
  "type": "https://tools.ietf.org/html/rfc9110#section-15.5.1",
  "title": "Bad request",
  "status": 400,
  "traceId": "0HNQE3N8333IV:00000001"
}
```

The genuine server failure response, as received and normalized by the browser client, was:

```json
{
  "status": 500,
  "title": "Zahtjev nije uspio.",
  "detail": null,
  "traceId": "0HNQE3N8333IR:0000000C",
  "validationErrors": null,
  "code": null,
  "responseBody": {
    "type": "https://tools.ietf.org/html/rfc9110#section-15.6.1",
    "title": "Unexpected server error",
    "status": 500,
    "traceId": "0HNQE3N8333IR:0000000C"
  }
}
```

The server log recorded Npgsql SQLSTATE `42P01`, `relation "staff_users" does not exist`, in `IdentityAuthenticationService.LoginAsync`. Those diagnostics were absent from the HTTP body and rendered form. This fault came from temporary scratch database table renaming, not an application source edit. The table was restored before the recorded recovery request.

The subsequent correct password lockout probe returned HTTP 403 with `code=account_unavailable`, `detail=This account cannot sign in.`, trace ID `0HNQE3N8333JL:00000001` and no authentication cookie. Its recorded SQL was:

```sql
SELECT "LockoutEnd" > now(), "LockoutEnabled", "RequiresPasswordChange"
FROM staff_users WHERE "Email"='error-verifier@example.test';
SELECT count(*) FROM "__EFMigrationsHistory";
```

Results were `[true,true,true]` and `[22]`. The five browser attempts before that probe returned four 401 `invalid_credentials` responses and a fifth 403 `account_unavailable`. Their trace IDs ended in `00000010`, `00000012`, `00000014`, `00000016` and `00000018` under connection prefix `0HNQE3N8333IR`.

## Verification limitations

1. This was a focused independent verification of three corrections, not whole foundation acceptance or a repeat of specification 0002. The earlier independent enhancement evidence remains the authority for its complete AC campaign.
2. Field validation maps and nested extension variants were supplied by controlled Playwright response fixtures. Real server authentication and password policy errors were exercised separately. The fixture paths were removed after each observation.
3. The recorded frontend launch passed values parsed from the example into the process environment. It proves the corrected address reaches the real API; it does not settle dotenv precedence or redesign configuration loading.
4. Authentication evidence covers the exercised CSRF, credential, password gate, password policy, logout and lockout paths. It is not a complete security, account enumeration, timing or production HTTPS audit. No independent rate limit exhaustion trial was performed. Existing unavailable account versus invalid credential behavior remains unchanged.
5. Authenticated Nuqs URL behavior, protected interface design conformance and replacement first admin provisioning were not verified. No successful permanent password change journey is claimed by these negative password policy checks.
6. The ordinary PostgreSQL test case was intentionally skipped without opt in. The real database runtime checks in this run and the retained independent provider evidence are distinct from that skip.
7. Browser screenshots, snapshots and logs were observed during the completed run. This document preserves their relevant results and sanitized response excerpts; it does not depend on continued availability of scratch files. There are no temporary artifact links in this report.
