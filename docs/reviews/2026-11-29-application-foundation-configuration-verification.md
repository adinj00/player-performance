# Application foundation configuration verification

November 29, 2026. This report consolidates the current spec 0003 verification campaign and the eight acceptance criteria independently verified earlier in the same chat. The engineer authorized a reset of the exclusively owned development database for AC-1 and AC-6. After the development administrator was created, the engineer prohibited any further development database reset without asking. No further development reset has been performed.

Spec 0003 verdict: PASS. All ten acceptance criteria are met. Eight are retained from the earlier independent verification, and AC-1 and AC-6 are closed by this combined campaign. Feature 1 verdict: FAIL and incomplete because its inherited formatting failures remain, with separate design drift, unverified authenticated URL state and GA closing work still open. A spec verification pass will not close those broader foundation findings.

## Acceptance record

| Criterion | Verdict | Evidence |
| --- | --- | --- |
| AC-1 | PASS | The clean current source export contained 822 matching files and no ignored inputs or build output. The guide restored and built the backend and installed frontend dependencies. The fresh persistent setup used PostgreSQL 18.7 on 127.0.0.1:5433 and authenticated app_user with no superuser, database creation, role creation, replication or row security bypass privileges. An actual launcher process was interrupted after the restricted administrator file was saved. Resume reused that input and verified both independent credentials were saved before Docker creation. Occupied port and foreign expected name trials refused before credential preparation or resource creation. Four missing or invalid saved credential trials preserved the catalog, role authentication state and container identity. See ac1-ac6-campaign.json. |
| AC-2 | PASS, retained | Target guards, raw EF override rejection, unchanged independent schema and database catalogs. See retained-eight-criteria.md and retained-runtime-evidence.json. |
| AC-3 | PASS, retained | 22 clean migration records, exact legacy fixture with 23 records, no pending migrations on repeat, startup before migration refusal and live outage recovery. See retained-runtime-evidence.json. |
| AC-4 | PASS, retained | Compatible source, cutover, interrupted rollback, preserved paths, database identity, history, marker and both password rotations. See retained-eight-criteria.md. |
| AC-5 | PASS, retained | Development and production Chromium sign in, real relative session requests, safe malformed JSON and shared client normalization. See retained browser screenshots and retained-eight-criteria.md. |
| AC-6 | PASS | Real Windows prompt cancellation on an empty disposable store left zero users and profiles. Successful masked bootstrap on that fixture sent input through the private stdin pipe and created an active ADMIN requiring password change. CSRF, login, protected access gates and ordinary relaunch passed. The existing development administrator also authenticated without replacement. The actual password was absent from arguments, environments, captured raw output, console display, resolved Compose and scanned files. See ac6-cancellation-proof.json and ac6-interactive-continuation.json. |
| AC-7 | PASS, retained | Overlapping scratch projects, real Npgsql writes and reads, port and interruption recovery, cleanup refusal cases, explicit test failure and zero test rejection, ordinary suites without Docker or development secrets. See retained-eight-criteria.md and retained-runtime-evidence.json. |
| AC-8 | PASS, retained | Clean Production binding and rejection checks, disclosure inspection and restricted private sources. See retained-eight-criteria.md. |
| AC-9 | PASS with inherited findings retained | Builds, lint, 163 ordinary xUnit passes and 24 Vitest passes. The same six backend whitespace findings and frontend/AGENTS.md formatting finding remain. See retained-eight-criteria.md. |
| AC-10 | PASS, retained | Pinned Gitleaks 8.30.1, verified archive checksum, redacted 133 commit history scan, intended changes scan with exactly reviewed hash fingerprints, detecting and clean staged fixtures. See retained-provenance.json and retained-staged-scan-redacted.json. |

All evidence names above refer to [the consolidated evidence folder](evidence/2026-11-29-application-foundation-configuration-verification/). The eight retained criteria were not unnecessarily repeated. Fresh restores, provisioning and migrations were run only where needed for the remaining acceptance criteria and console fixtures.

## Why the first console did not report PASS

The first console attempt returned a password instead of cancelling. The temporary harness allowed that attempt to run the genuine guarded bootstrap. It created the development administrator and then waited for its API child to exit. The saved evidence confirms native Windows getwch input and that the password was absent from the console immediately after entry. It does not contain a cancellation result or a completed argument, environment, output and artifact secrecy audit. Application started therefore did not mean the whole verification had passed.

The API child was independently identified as the verifier's native API process with the private stdin switch and stopped without changing the development database. The first harness then recorded an incomplete result. This is a verifier flow failure, not an observed application failure. No complete AC-6 pass is inferred from it.

The corrected campaign used a separately owned, migrated empty disposable store. After cancellation was independently verified, the success only console proved fully audited masked bootstrap on that store and authenticated the retained development administrator on ordinary launch. It retained only safe results. The original retained console buffer was compared locally with the reentered password, with only its availability, checked length and boolean result retained. No credential values were requested in chat.

## Preservation and remaining work

The completed preservation check matched all 822 preexisting repository files, 18 preexisting private files, the rollback archive and manifest, unrelated User Secrets keys, unrelated Docker resources and the running native PostgreSQL service. The development administrator currently remains one active ADMIN with one access profile and required password change. The final private comparison confirmed the same administrator identity. The disposable fixture was removed after verification. The development database must not be reset again without explicit authorization.

Feature 1 still has inherited whitespace findings in PhysicalMetricEndpoints.cs, AuditContracts.cs, PhysicalWorkloadContracts.cs, AuditLogConfiguration.cs, AuditStore.cs and ImportOptions.cs, plus frontend/AGENTS.md formatting. The existing light interface differs from DESIGN.md, authenticated Nuqs filters and browser history remain unverified, and GA test, review and documentation closing steps remain open. These are retained findings, not regressions attributed to spec 0003.

No implementation, existing scope checkbox or specification status was changed. No commit, push or other skill was started. This report records the actual successful final console result.

Cancellation update: the genuine masked prompt recorded Ctrl+C without password entry. A later KeyboardInterrupt stopped the temporary observer. Independent database queries proved zero users and profiles were created, and the development administrator identity remained unchanged. See ac6-cancellation-proof.json. No further cancellation attempt was needed.


## Completed console evidence

The first console attempt created the development account before cancellation was exercised. The later cancellation was real, but a second KeyboardInterrupt stopped the temporary verifier during its post cancellation work. Both incomplete verifier results are retained as ac6-initial-incomplete-result.json and ac6-cancellation-observer-incomplete.json. Neither is presented as an application failure or a completed AC-6 pass. Independent queries proved zero users and profiles in the cancellation store and the same development administrator identity.

The final success only console reused that empty disposable fixture. It invoked the genuine launcher API method and native Windows getwch prompt. Only the child process boundary was observed: the actual payload went once through redirected stdin and the pipe closed. The native API and genuine Identity implementation created the disposable administrator. The verifier compared the password in memory against arguments, environments, captured raw output and scanned files. Only redacted logs and safe results were retained. A normal API launch authenticated the retained development administrator. No development database reset occurred during either continuation.

The final secrecy check examined 886 files with zero plaintext password findings, checking UTF8, UTF16 and JSON escaped forms. No plaintext staff password, email, name, cookies or CSRF tokens were retained. The original console observation covered only its retained screen buffer and is supplementary. The fully captured empty fixture run supplies the complete output check.

The disposable store and its owned resources were removed. Verification API children stopped. Development retains 22 migrations, the same administrator, one access profile, ACTIVE status, ADMIN role and required password change. Repository, private file, rollback, User Secrets, unrelated Docker and native PostgreSQL preservation checks passed again.

Scope: Verify it remains unchecked because broader Feature 1 findings remain. Specs 0002 and 0003 retain their lifecycle status. This verification report does not declare Feature 1 done or formally supersede 0002. No implementation, commit, push or other skill was started.

The pinned Gitleaks 8.30.1 scanner separately inspected the newly consolidated evidence, 269178 bytes, with redaction enabled and exit 0. No finding was reported. This final artifact check did not repeat the retained history or staged fixture campaign.
