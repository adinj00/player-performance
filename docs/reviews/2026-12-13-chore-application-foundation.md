# Review, chore/application-foundation, 2026-12-13

**Reviewed by**: GPT-6.1 Sol Medium (primary implementation authored on GPT-6.2 Sol Medium; GPT-6.1 Sol Medium also performed earlier verification and documentation amendments)
**Scope**: 148 substantive files, branch vs main, including intended untracked source, tests, tools and documents
**Verdict**: Approve with nits

## Summary

The branch replaces local dotenv configuration with guarded native configuration and owned PostgreSQL operations, normalizes API failures, and applies the approved Light/Dark design refinement across the staff interface. The database identity and resource ownership checks are deliberately defensive, and the new regression tests assert observable errors, accessibility semantics and saved payloads. No blocker or major defect was established; two minor documentation and rollout inconsistencies remain. This review does not accept either specification or close the remaining GA workflow.

## Minor

### 🟡 Finish persistent labels for the date filters, `frontend/src/features/matches/matches-page.tsx:344`

**Problem**: The Matches date range still renders two standalone DatePicker controls. The newly added `aria-label` supplies an accessible name, but once dates are selected the visible trigger text becomes the dates and no persistent visible `Datum od` / `Datum do` label remains. Imports repeats the same pattern at `frontend/src/features/imports/imports-page.tsx:307` and `:315`. Reports has already migrated its date filters to Field/FieldLabel. DESIGN.md:495 expressly calls for persistent filter labels.

**Why it matters**: Staff reviewing an active date range must infer which date is the lower or upper bound, and the shared filter rollout remains inconsistent with its published standard. The absence of persistent labels is inherited presentation retained during this branch's rollout, not a newly introduced loss of accessible naming; this branch improves the accessible names. It is a limited usability/design issue, not a demonstrated authorization, data integrity or WCAG failure.

**Suggested fix**: Apply the existing Reports Field/FieldLabel composition to the Matches and Imports date filters, retaining their IDs, state ownership and date behavior. Recheck selected values and narrow layout, and reconcile the corresponding rollout evidence; the representative Reports pass does not itself establish persistent labels on these other consumers.

**Resolution and rollout evidence (spec 0004 AC-5 and AC-10)**: Matches and Imports now use the Reports Field/FieldLabel pattern for both date filters. All eight Playwright cases passed in Edge at 1440 × 900 and 390 × 844 in Light and Dark. The linked labels stayed visible above selected dates. The controls aligned within wrapped desktop rows and stacked on mobile without horizontal overflow. Keyboard opening, Escape focus return, selecting both dates, the existing range rules, pagination reset, URL reload and clearing passed. The browser intercepted API reads with synthetic responses and confirmed the outgoing date bounds. The frontend build and formatting and lint checks for both changed pages passed.

### 🟡 Reconcile the backend configuration authority, `backend/AGENTS.md:49`

**Problem**: Backend guidance still states that local settings come from ignored `backend/.env`. This branch deletes `ConfigurationExtensions.cs`, removes DotNetEnv, and uses native settings plus User Secrets and guarded scratch environment inputs. The new Windows guide describes that correctly, but AGENTS.md has higher authority than that guide under the repository's own source order.

**Why it matters**: An engineer or later agent following the backend instructions can edit a file the API no longer reads, or reintroduce the retired provider to resolve the apparent contradiction. The stale sentence existed before this branch; its contradiction with the implemented configuration is introduced by this cutover.

**Suggested fix**: Reconcile backend/AGENTS.md through `/sync` with spec 0003 and the Windows guide. Identify the persistent User Secrets connection, public JSON defaults, scratch process inputs and legacy-only dotenv examples without including private values. No authority file was changed by this review.

## Strengths

- PostgreSQL writers validate explicit connection fields and probe the actual database OID, session identity and cluster identifier. The launcher separately inspects Docker engine, labels, recorded resource identity, mounts, ports and foreign attachments, while preserving receipt-based recovery.
- Bootstrap inputs are excluded from ordinary providers and delivered through a bounded, timed private pipe; safe errors identify categories instead of supplied values. Ordinary tests remain separate from explicitly opted-in PostgreSQL writes.
- The theme initializer is the running application's source of truth. Tests execute the actual head script, while form and grid tests check accessible descriptions, invalid-state removal, draft retention, optional blanks and submitted payloads rather than component snapshots alone.

## Test coverage

The targeted local backend run passed **46/46** tests, with no skips, using:

```powershell
dotnet test backend/tests/IntegrationTests/PlayerPerformance.IntegrationTests.csproj --no-restore --filter "FullyQualifiedName~LocalConfigurationTests|FullyQualifiedName~PostgresTargetGuardTests|FullyQualifiedName~ProblemDetailsTests|FullyQualifiedName~AuthEndpointsTests|FullyQualifiedName~ProductionOptionsValidatorTests" --verbosity quiet
```

The initial frontend command `npm.cmd --prefix frontend run test -- --configLoader runner` discovered 53 tests in 16 files: **51 passed and two reached the default 5-second timeout** while the backend and frontend checks ran concurrently. The tests were `mobile navigation returns focus and retains the draft when switching themes` and `numeric errors identify the affected cells and edited statistics can still be saved`. One complete serial-worker rerun, `npm.cmd --prefix frontend run test -- --configLoader runner --maxWorkers 1`, passed **53/53 tests in all 16 files** (199.54 seconds). This establishes a successful local run but does not erase the initial timeout sensitivity; no implementation or test timeout was changed.

Coverage is meaningful for protected configuration argument rejection, connection ambiguity and endpoint mismatches, malformed request redaction, CSRF, lockout, native Production option binding, theme fallback, password handling, breadcrumb semantics, pagination destinations and the F5 numeric association repair. The retained browser and PostgreSQL verification campaigns cover behavior that JSDOM and in-memory Identity tests cannot establish. They are recorded evidence, not database/browser campaigns rerun by this reviewer.

## Scope and evidence limits

- Compared the working tree against merge base `47ae40c82b41246e6ea595a8dd3acb5b32681cdf` on `main`; HEAD equals that merge base. The inventory contained 100 tracked changed paths and 595 untracked paths before this report. The substantive count excludes the package lockfile, 503 retained evidence files and 43 transient Playwright/output paths or the stray `[e.tagName` file. The lockfile dependency delta was inspected; evidence and scratch output were inventoried separately rather than counted as application source.
- Review covered the configuration/startup/bootstrap and error paths, LocalPrivatePath and PostgresTargetGuard, Compose, PostgresCheck, all three PostgreSQL scripts, shared frontend controls/theme/layout, affected feature consumers and new regression tests against root/backend/frontend guidance, scope, specs 0003/0004 and DESIGN.md. The predecessor 0002 contract and its rollback/legacy evidence were considered where relevant. Training remains excluded product scope; shared-component amendments there do not reopen it.
- The December 8 verification report's dated failures, December 13 AC-6 reconciliation and final F5 repair assessment were read as successive assessments. The final F5 assertions agree with the current numeric cell implementation and regression test. Historical comparison gaps remain disclosed under the approved policy rather than being treated as fabricated baseline captures. Evidence ledgers and provenance were examined selectively; this review does not independently reproduce every retained screenshot, contrast measurement, native zoom or hybrid-pointer observation, nor certify a full-site WCAG audit.
- No new security exposure was established from the artifact inventory. Scratch browser files and duplicate output are artifact hygiene, not by themselves evidence of credential disclosure. This review did not rerun Gitleaks or claim a fresh clean scan. The pinned scanner and precommit staged-scan obligations remain as documented, alongside retained configuration/security evidence.
- No Docker command, database mutation/reset, migration, browser fixture launch, hosted CI, commit or push was performed. Only this report was authored; test runs produced normal local build/test output. No scope checkbox, specification, DESIGN.md, AGENTS.md, source or test was edited.

**Scope closure**: `Review it` was deliberately left unchanged under the user's read-only instruction. Specs 0003 and 0004 remain In Progress; review approval is not formal feature acceptance or production readiness.

## Narrow followup review, December 13, 2026

**Reviewed by**: GPT-6.1 Sol Medium. **Scope**: only the date filter label correction following the review above. **Result**: the first minor, persistent date filter labels, is resolved at source level. **Overall verdict remains Approve with nits**; the second minor at `backend/AGENTS.md:49` remains open. The original review and its evidence are preserved above.

Newly checked source:

- Matches now has persistent `Datum od` and `Datum do` FieldLabel elements at `frontend/src/features/matches/matches-page.tsx:345` and `:368`, associated with the unchanged `matches-date-from` and `matches-date-to` IDs. Each DatePicker sits within a responsive Field, with `w-full` on the trigger and the existing desktop width on the wrapper.
- Imports uses the same composition at `frontend/src/features/imports/imports-page.tsx:307` and `:317`, associated with the unchanged `import-date-from` and `import-date-to` IDs. The labels render independently of the selected date text, so choosing dates cannot remove the visible identification of each range bound.
- Compared the correction with the existing Reports Field/FieldLabel composition and DESIGN.md:495. Inspected the shared DatePicker forwarding: its `id` reaches the rendered Button, while the selected date replaces only the trigger's child text. The Matches range handlers and disabled-date bounds, and the Imports URL filter handlers and page reset, remain intact in the corrected call sites. No unresolved defect was identified in this correction.

The implementer's **Resolution and rollout evidence** paragraph above supplies the eight-case Edge observations and build, formatting and lint results. Those claims were preserved, but this followup did not rerun the browser or commands. A targeted search of retained repository evidence and Playwright output found no new linked date-label artifact set, and the paragraph itself has no artifact links; therefore those new runtime/build claims were not independently reproduced or artifact-audited here. Source inspection establishes closure of the reported label omission; responsive measurements, keyboard operation and URL round trips remain supplied observations rather than new reviewer observations.

Only this report was appended. No implementation, scope, specification, database, commit, push or hosted CI action was performed, and no full suite or whole-branch review was repeated.
