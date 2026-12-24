# Foundations and access

These features support every staff workflow. Their order reflects the real dependency path from the application foundation through authenticated and accessible use.

## Foundation

### 1. Application foundation · done · GA

The frontend, backend, database, error handling, forms, tests, file storage abstraction, and development configuration provide the working base for later features.

**Done when:** the documented application structure builds, core health and error paths are covered, and later slices can use the shared data, API, and interface foundations.

Check the explicit PostgreSQL migration chain and live schema, including settings, venue and opponent repairs, Identity and player assignments. Carry that evidence into the dependent checks.

Historical implementation remains recorded by legacy specs Units 01 to 13 and 40 and the [as-built inventory](../reviews/2026-11-23-as-built-feature-inventory.md#1-application-foundation--existing--beta). The accepted [spec 0003](../specs/0003-application-configuration/index.md) governs configuration and deployment readiness for Feature 1. Its [configuration verification](../reviews/2026-11-29-application-foundation-configuration-verification.md#acceptance-record) records PASS for AC-1 through AC-10.

The accepted [spec 0004](../specs/0004-application-design-system-refinement.md) covers the design refinement published in [DESIGN.md](../../DESIGN.md). The [first build evidence](../reviews/evidence/2026-12-06-application-foundation-design-refinement/build-evidence.md) and [amendment build evidence](../reviews/evidence/2026-12-06-visual-refinement-build/build-evidence.md) record the implementation and browser self checks. The [independent critic handoff](../reviews/2026-12-06-application-visual-refinement-critic.md) records review of the amendment contract. The [final runtime assessment](../reviews/2026-12-08-application-foundation-verification.md#december-13-f5-repair-verification) records PASS for AC-1 through AC-10 after the approved AC-6 evidence reconciliation and the F5 numeric field repair.

The [spec 0002 PostgreSQL verification report](../reviews/2026-11-29-application-foundation-postgresql-verification.md) records PASS for AC-1 through AC-8. Its overall foundation and inherited formatting verdicts remain part of the historical record. [Spec 0002](../specs/0002-postgresql-docker-development/index.md) is superseded by spec 0003 and remains a reference for compatible rollback.

The November 24 baseline at `55528a6` recorded 17 passes, five failures and one unrun check. The [spec 0002 rationale](../specs/0002-postgresql-docker-development/rationale.md#context) summarizes it. The [November 29 focused error verification](../reviews/2026-11-29-application-foundation-error-verification.md) confirms three fixes: the frontend example API origin matches the native HTTP profile, malformed JSON returns a safe 400, and the shared browser client normalizes ProblemDetails. The regression suite covers the report's [test handoff](../reviews/2026-11-29-application-foundation-error-verification.md#regression-coverage-handoff-for-test) for safe backend errors and status paths, browser error normalization, the password change event, and authentication and CSRF. The November 29 report retains the native origin smoke. The [completed foundation verification](../reviews/2026-12-08-application-foundation-verification.md#december-13-f5-repair-verification) retains the successor Vite proxy and disposable PostgreSQL evidence.

Backend whitespace and frontend formatting passed the current build checks. The broader authenticated Nuqs URL state campaign remains **NOT RUN**. The scoped URL paging checks in spec 0004 passed as part of its final runtime assessment.

- [x] Design it (spec): `/architect application foundation` confirmed spec 0003.
- [x] Build it: `/develop application foundation`
  - [x] Prove the path on disposable PostgreSQL. Verify fresh and resumed credential preparation, owned Docker resources and guarded configuration, rejected write targets, explicit migrations, and browser access through Vite (AC-1 through AC-3 and AC-5).
  - [x] Rehearse cutover and interrupted rollback on the same disposable database. Verify the compatible source snapshot, preserved volume and private path overrides, masked bootstrap and rejected input paths, legacy migration repair, scratch cleanup and credential rotation (AC-2 through AC-4 and AC-6 through AC-8).
  - [x] Prove the local gates and update the Windows guide. Verify isolated Production settings binding and rejected inputs, the relative browser path in development and production builds, and pinned Gitleaks scans and fixture checks (AC-5 through AC-10).

- [x] Build the design refinement in spec 0004 through `/develop application foundation`. Apply the shared theme and control rules, prove the path from sign in to saving match statistics, and cover the shared component inventory (spec 0004 AC-1 through AC-5).
- [x] Build the approved visual amendment in spec 0004 through `/develop application foundation`. Apply the shared composition and responsive breadcrumb plan, and keep player and goalkeeper context visible throughout horizontal entry (AC-6 through AC-10).
- [x] Build the December 8 resolution items assigned to `/develop`. See the [amendment build evidence](../reviews/evidence/2026-12-08-application-foundation-amendments/build-evidence.md).
- [x] Verify the design refinement and visual amendment in spec 0004 through `/check verify application foundation`. See the [browser and regression evidence for AC-1 through AC-10](../reviews/2026-12-08-application-foundation-verification.md#december-13-f5-repair-verification).

For GA verification, record fresh outcomes for all ten criteria with redacted PostgreSQL, Playwright and configuration evidence. Capture a baseline before edits and require zero new failures. Run backend build, whitespace verification and xUnit, plus frontend build, lint, formatting verification and Vitest locally. Exercise ordinary tests without Docker or development secrets and the explicit scratch PostgreSQL tests separately. Use the checksum verified Gitleaks 8.30.1 locally on reachable history and intended staged changes before commit. Keep redacted evidence for the detecting and clean fixture runs. A hosted workflow requires separate engineer approval.

- [x] Verify it: `/check verify application foundation`. See the [final foundation runtime verdict](../reviews/2026-12-08-application-foundation-verification.md#december-13-f5-repair-verification).
- [x] Test it: `/test application foundation`
- [x] Review it: `/check review application foundation`. The [independent review](../reviews/2026-12-13-chore-application-foundation.md) approved with nits. Its date label finding was resolved before `/sync`, and `/sync` reconciled the remaining [backend guidance](../../backend/AGENTS.md#gotchas).
- [x] Document it: `/document application foundation`. See the [foundation documentation](../development/application-foundation.md) for rollout, the final verification and review outcomes, and open items.

**Feature handoffs.** Feature 2 owns staff sign in, CSRF, first password change, protected reload and logout. Feature 3 owns explicit provisioning, legacy recovery and retirement of interim startup bootstrap after verification. Feature 5 owns club reference data initialization. Feature 11 owns an application audit actor for operator provisioning if required. Feature 19 owns hosting, approved adapters and deployed readiness, including proxy trust, storage, Data Protection and production operations.

Legacy specs Units 01 to 13 and 40 · code in `backend/`, `frontend/`, and root configuration

Docker enhancement code in [compose.yaml](../../compose.yaml), [owned launcher and self checks](../../scripts/), [shared target guard](../../backend/src/Infrastructure/Persistence/PostgresTargetGuard.cs), [guarded SQL tool](../../backend/tools/PostgresCheck/), and [PostgreSQL integration entry point](../../backend/tests/IntegrationTests/PostgreSqlTests.cs). Setup and recovery commands are in the [Windows guide](../development/postgresql.md).

The [spec 0003 build evidence](../reviews/evidence/2026-11-29-application-foundation-configuration/build-evidence.md) records the local gates, Chromium smoke and disposable PostgreSQL results.

The authorized reset proved fresh persistent PostgreSQL startup on port 5433, credential recovery, explicit migrations, persistence, masked administrator bootstrap and the Chromium session request through Vite.

<a id="23-net-10-lts-upgrade--in-progress--ga"></a>

### 23. .NET 10 LTS upgrade · done · GA

Move the backend, its tests and its PostgreSQL tooling to the supported .NET 10 stack before the wider verification campaign. Use the completed Feature 1 evidence to establish a fresh baseline for the existing data, API and staff workflows.

**Done when:** all backend projects and tools use the approved .NET 10 stack, Windows setup resolves the intended serviced SDK, both migration skills reinstall reproducibly, and clean build, publish, regression, PostgreSQL and staff browser checks pass with no new failures. Record recovery evidence, independent review and the updated setup and servicing guide.

- [x] Design it (spec): `/architect .NET 10 LTS upgrade` confirmed [spec 0005](../specs/0005-dotnet-10-lts-upgrade/index.md).
- [x] Build it: `/develop .NET 10 LTS upgrade`
  - [x] Capture the .NET 8 baseline, prove the narrow .NET 9 checkpoint and service the approved .NET 10 toolchain. Prove the PostgreSQL, API and Vite path and the shared runtimes executing the published API. Covers AC-1 to AC-3 and the first pass of AC-4 and AC-5.
  - [x] Prove PostgreSQL and staff compatibility, including fixture preservation, backup and restore, local session continuity and recovery on .NET 8. Verify the proxy and configuration matrix. Covers AC-4 to AC-6 and the configuration checks in AC-8.
  - [x] Make the two pinned Microsoft migration skills reproducible through the Windows installer and verify repeat restoration and discovery. Covers AC-7.
- [x] Verify it: `/check verify .NET 10 LTS upgrade`
- [x] Test it: `/test .NET 10 LTS upgrade`
- [x] Review it (fresh model): `/check review .NET 10 LTS upgrade`
- [x] Document it: `/document .NET 10 LTS upgrade`. See the [changelog](../../CHANGELOG.md), [Windows guide](../development/dotnet-upgrade.md#ga-completion-and-evidence) and [GA completion record](../reviews/2026-12-15-dotnet-10-ga-completion.md).

Code in `backend/`, the root SDK and EF manifests, `scripts/`, and the Windows skill installer. The original [build and compatibility record](../reviews/2026-12-13-dotnet-10-upgrade-build.md) preserves the migration, recovery and inherited audit failure observations. The [focused audit fix addendum](../reviews/2026-12-14-statistics-audit-snapshot-fix.md) resolves the remaining AC-4 build dependency with affected checks and a refreshed publish. The owned original source and restored fixtures remain stopped and unchanged. The [Windows SDK guide](../development/dotnet-upgrade.md) covers setup, servicing and recovery.

The focused fix is owned by [Feature 11](core-player-match-loop.md#11-audit-history--in-progress--ga). Its dependency on AC-4's audit data oracle is satisfied by the addendum. The original AC-5 browser and security observations remain valid; the inherited audit defect was not a separate AC-5 failure. All original migration evidence is preserved. Other compatibility evidence is unchanged. The [approved independent review](../reviews/2026-12-15-chore-dotnet-10-upgrade.md) closes all four findings using the [focused fixes](../reviews/2026-12-15-dotnet-review-fixes.md). Feature 23 has completed its GA workflow, including documentation. Wider Feature 9 and Feature 11 work remains open.

<a id="2-staff-authentication-and-sessions--existing--ga"></a>

### 2. Staff authentication and sessions · done · GA

Club staff can sign in through secure cookie sessions, complete the required first password change, use protected routes, and sign out. Public registration and player accounts do not exist.

**Done when:** an active staff account can sign in, establish a protected session, change a required temporary password, and sign out with server owned authorization and CSRF protection.

- [x] Design it (spec): `/architect ending a session so a late reply cannot restore it` confirmed [spec 0006](../specs/0006-server-side-session-records.md) after verification found that a [late cookie renewal](../reviews/2026-12-17-cross-account-mutation-fix.md#late-cookie-renewal-open) could restore an earlier account.
- [x] Build it: `/develop staff authentication and sessions`. The migration ran, all seven disposable PostgreSQL tests passed with zero skips, and the Vite smoke check confirmed sign in, required password change, protected reload, and sign out with an ended database record.
  - [x] Record each sign in: session table and store, browser cookie, check on every request, end on sign out (AC-1, AC-3 and AC-6).
  - [x] Handle overlapping sign ins and password change: only the last received sign in stays live, and a password change keeps its session (AC-2, AC-5 and AC-14).
  - [x] Hold expiry on the server: refuse expired sessions, renew in one step and clean up old records, proven on PostgreSQL (AC-4, AC-8 and AC-10 through AC-12).
  - [x] Stop old work after signing in again as the same account: `sessionKey`, the CSRF binding and the browser change (AC-13).
  - [x] Prove the release path: sign out failure, existing protections, the migration run through Vite and the [release note](../development/postgresql.md#staff-sessions-release-note) on signing in again and blocked rollback (AC-7, AC-9 and AC-15).
- [x] Verify it: `/check verify staff authentication and sessions`. AC-1 through AC-15 passed after a fresh disposable PostgreSQL check confirmed the corrected foreign key from `staff_sessions.user_id` to `staff_users.Id`, cascade delete and the user index. The [GA evidence record](../reviews/2026-12-24-staff-auth-ga-completion.md#preserved-verification) links the original PostgreSQL and Edge captures.
- [x] Test it (`/test staff authentication and sessions`). All 119 frontend tests and 270 .NET tests passed. The separate disposable PostgreSQL run passed seven tests, and the later focused run passed nine after adding the expiry and account checks. Both ran with zero skips. Frontend regressions cover browser Back and a fresh app mount (AC-13), and retry after a sign in security check fails (AC-14). [Test results](../reviews/2026-12-24-staff-auth-ga-completion.md#preserved-verification)
- [x] Review it: `/check review staff authentication and sessions`. The [December 16 Major findings](../reviews/2026-12-16-staff-auth-session-fixes.md) and the December 24 Major are closed. The [final verdict](../reviews/2026-12-24-chore-staff-auth-verification.md#reconciliation-december-24-2026) is **Approve with nits**. The [closeout](../reviews/2026-12-24-staff-auth-ga-completion.md#deferred-findings) resolves the evidence finding and records six deferred Minors and four deferred Nits, including the rate limit still due before release.
- [x] Document it: `/document staff authentication and sessions`. See the [changelog](../../CHANGELOG.md#unreleased) and [staff sessions release note](../development/postgresql.md#staff-sessions-release-note).

[Spec 0006](../specs/0006-server-side-session-records.md) · legacy specs Units 14 to 20 · code in `backend/src/Api/Endpoints/Auth/` and `frontend/src/features/auth/`

### 3. Staff access and account administration · in-progress · GA

Administrators can invite staff, assign one role, set team scope and explicit permissions, and disable or reactivate accounts. The implementation exists, but the progress record still identifies focused lifecycle and team scope verification as incomplete.

**Done when:** invitations, role changes, team scopes, permissions, disable and reactivate behavior, and the final active administrator safeguard pass the real application check and focused tests.

Exercise invited and inactive administrators and concurrent changes to active administrators. The inventory flags the guard behavior for runtime reproduction.

- [x] Build the current backend and interface from legacy specs Units 23 and 24
- [ ] Verify it: `/check verify staff access and account administration`
- [ ] Test it: `/test staff access and account administration`
- [ ] Review it: `/check review staff access and account administration`
- [ ] Document it: `/document staff access and account administration`

Legacy specs [Unit 23](../legacy/context/feature-specs/23-staff-users-team-scope-account-lifecycle-backend.md) and [Unit 24](../legacy/context/feature-specs/24-staff-users-roles-ui.md) · code in `backend/src/Api/Endpoints/Users/` and `frontend/src/features/users/`

### 4. Responsive shell and accessibility · existing

The Bosnian Latin staff interface provides the club shell, responsive navigation, route focus, keyboard access, readable tables, accessible charts, and practical WCAG 2.2 AA hardening.

**Done when:** protected routes retain clear landmarks and headings, keyboard and narrow viewport use remains practical, and privacy restricted content never leaks through hidden or focusable interface state.

Feature 1 owns implementation of the approved theme and shared control rules under [spec 0004](../specs/0004-application-design-system-refinement.md). Verify the shell against [DESIGN.md](../../DESIGN.md) as part of the existing responsive and accessibility checks.

- [ ] Verify it: `/check verify responsive shell and accessibility`
- [ ] Test it: `/test responsive shell and accessibility`

Legacy spec [Unit 56](../legacy/context/feature-specs/56-responsive-accessibility-hardening.md) · code in `frontend/src/app/`, `frontend/src/components/`, and `frontend/src/index.css`
