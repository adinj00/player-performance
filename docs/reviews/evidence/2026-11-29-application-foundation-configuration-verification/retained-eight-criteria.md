# Application foundation verification

Date: November 29, 2026
Contract: docs/specs/0003-application-configuration/index.md
Verdict: BLOCKED. Eight criteria met. AC-1 and AC-6 remain partly unverified in this run. No new runtime failure was observed. Expected negative trials failed as required.

## Acceptance record

| Criterion | Verdict | Fresh evidence |
|---|---|---|
| AC-1 | Blocked in part | `python scripts/postgres.py start` reused the existing owned PostgreSQL 18.7 project at 127.0.0.1:5433. Guarded SQL returned application owner app_user, 22 migrations, one staff user and one access profile. Disposable recovery refused missing and invalid saved inputs. Fresh persistent creation, occupied port and foreign name precreation trials were not repeated. The existing persistent project occupies the supported engine boundary. |
| AC-2 | Met | `python scripts/postgres_self_check.py --browser-session` rejected ten target cases through real EF, Development API and Npgsql test launches. Raw EF connection override and inherited settings were rejected. Independent snapshots and database catalogs remained unchanged. See evidence.json. |
| AC-3 | Met | The same self check applied 22 clean migrations and the exact legacy fixture with 23 records. Repeat updates applied none. Unmigrated API startup wrote no schema. Liveness and readiness were 200/200, then 200/503 during outage, then 200/200 after restoration. See evidence.json. |
| AC-4 | Met | `python %TEMP%/pp-run-config-rehearsal.py %TEMP%/pp-config-rehearsal-9078c5bc71f142eaacade37a8540adeb` exited 0. It verified 456 archived files, old API baseline, cutover and interrupted rollback on the same volume, cluster, database OID, migration history and marker. The successor accepted the old CSRF cookie from another working directory with isolated User Secrets path overrides. Archive and manifest hashes matched spec 0003. The self check rotated both disposable passwords, rejected old authentication and accepted new authentication. |
| AC-5 | Met | Clean Chromium contexts loaded /players at localhost:5173 and localhost:4173 and reached /sign-in with heading Prijava za osoblje. Real GET /api/auth/session returned 200 and isAuthenticated false, user null. There was exactly one /api prefix. POST malformed JSON to /api/auth/login with real CSRF returned 400, title Bad request, trace ID and no detail. The imported shared apiRequest normalized a real missing route as ApiError 404, Resource not found, with trace ID. Screenshots: browser-dev.png and browser-production.png. Production console had no errors or warnings. The development console contains expected 400 and 404 errors from deliberate negative requests. |
| AC-6 | Blocked in part | The self check rejected JSON, User Secrets, environment, command argument and missing pipe inputs before staff writes. Private stdin created one active ADMIN requiring password change. CSRF and protected access gates passed. Normal relaunch authenticated the same account without bootstrap. The actual operator masked Windows prompt, cancellation at that prompt, and full successful prompt argument/environment/artifact secrecy audit were not repeated in this run. Earlier build evidence remains historical. |
| AC-7 | Met | Two scratch projects overlapped with distinct credentials, volumes and ports. Real xUnit Npgsql write/read passed. Interrupted replacement retained database identity and history while changing port. Cleanup refused a missing receipt, changed owner, foreign volume attachment and stopped or running foreign network attachments. An in memory command wrapper selected a real nonexistent test filter, and the launcher refused the zero execution TRX. A real rejected target test propagated failure, and a missing receipt refused setup. Ordinary suites passed with empty APPDATA and unavailable Docker. Browser contexts used scratch private paths. |
| AC-8 | Met | Eleven ProductionOptionsValidatorTests passed from a fresh working directory and empty APPDATA with --no-build --no-restore. Synthetic external binding resolved no real infrastructure. Existing missing input, Local storage, unsafe key and proxy rejection cases passed. The disclosure check examined 42 bundle and API log files and resolved scratch Compose configuration, found no saved database password, and found no retired API origin or backend credential identifiers in bundles. Persistent launcher permissions checks passed. |
| AC-9 | Met with inherited findings retained | Solution and SQL helper builds passed with zero warnings/errors. Ordinary xUnit passed 112 unit and 51 integration tests, one intentional PostgreSQL skip, both normally and with isolated secrets and unavailable Docker. Frontend build, lint and all 24 Vitest tests passed. Backend whitespace retained the same six findings and frontend formatting retained AGENTS.md. git diff --check passed. No application code was changed in this verification. |
| AC-10 | Met | Local Gitleaks reported 8.30.1. Archive SHA256 matched the pinned verified digest d29144deff3a68aa93ced33dddf84b7fdc26070add4aa0f4513094c8332afc4e. Redacted reachable history scan covered 133 commits and exited 0. All intended changes were scanned through a temporary Git index. Initial exit 23 contained exactly 42 source preservation SHA256 entries, each validated against its dictionary entry. Excluding only those fingerprints in a temporary ignore file returned 0. Synthetic staged token fixture returned 23, and removing it from its scratch index returned 0. The real staging index was unchanged. Redacted report and reviewed fingerprints are in the sibling pp-check-scanner-ru0p9xgx directory. |

## Remaining work

AC-1 needs an empty isolated project boundary on a separate engine, or a separately authorized reset of the persistent project. No persistent data reset was performed.

AC-6 needs an interactive masked Windows prompt success and cancellation observation, plus the full successful prompt secrecy audit. The private stdin API path passed, but it does not prove the operator console behavior.

Inherited whitespace findings remain in PhysicalMetricEndpoints.cs, AuditContracts.cs, PhysicalWorkloadContracts.cs, AuditLogConfiguration.cs, AuditStore.cs and ImportOptions.cs. Frontend formatting still flags frontend/AGENTS.md. The existing light theme difference remains separate design drift. Authenticated Nuqs behavior was outside this spec run.

## Surface and cleanup record

No missing implementation surface was identified. Full runtime conformance is blocked by the two evidence gaps above.

The self check exited 0 and evidence.json records cleanup_pending as an empty list. No player-performance-pgtest containers remained. The persistent Docker database stayed healthy at port 5433. Native postgresql-x64-18 remained Running. The test API and production preview stopped. The preexisting Vite server was retained.

Scope: no checkbox ticked. Spec: unchanged, In Progress. No durable verification file or application code was edited. This report and browser evidence are temporary artifacts.
