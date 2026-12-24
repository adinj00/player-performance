# Staff authentication and sessions GA completion, December 24, 2026

Feature 2 completed build, verification, regression testing, independent review and documentation. The final verdict was **Approve with nits** after two PostgreSQL regressions closed the sole Major finding. [Independent review](2026-12-24-chore-staff-auth-verification.md#reconciliation-december-24-2026)

## Preserved verification

| Stage | Original result |
| --- | --- |
| December 23 build | The [initial PostgreSQL build run](evidence/2026-12-23-to-24-staff-auth/dec23-postgresql-build.trx) and [build recheck](evidence/2026-12-23-to-24-staff-auth/dec23-postgresql-build-recheck.trx) each passed 7 of 7 with zero skips. |
| December 23 verification | [Focused authentication integration](evidence/2026-12-23-to-24-staff-auth/dec23-focused-auth.trx) passed 31 of 31. [Disposable PostgreSQL](evidence/2026-12-23-to-24-staff-auth/dec23-postgresql-verification.trx) passed 7 of 7 with zero skips. The [Edge and Vite verification log](evidence/2026-12-23-to-24-staff-auth/staff-auth-verification.txt) records browser observations and the initial schema mismatch. |
| December 24 schema recheck | **PASS.** A fresh migration and live SQL confirmed `staff_sessions.user_id` references `staff_users.Id`, with cascade delete and a user index. The spec's table name was corrected and the earlier runtime results carried forward. [Original recheck output](evidence/2026-12-23-to-24-staff-auth/staff-auth-schema-recheck.txt) |
| December 24 regression and review | 114 unit, 156 integration and 119 frontend tests passed. A separate [PostgreSQL regression run](evidence/2026-12-23-to-24-staff-auth/dec24-postgresql-regression.trx) passed 7 of 7 with zero skips. The later [focused PostgreSQL run](evidence/2026-12-23-to-24-staff-auth/dec24-postgresql-review-fix.trx) passed 9 of 9 with zero skips, including the exact expiry boundary and account ownership checks added for the Major. |

The original Codex build, verification, regression and focused review fix runs supplied these artifacts. The browser captures and schema logs are byte copies. The test result copies remove local account, machine and directory metadata while preserving run times, test names, outcomes and counters. The original browser verification used fixture accounts and records. The closeout used the existing evidence.

The [Playwright console and page captures](evidence/2026-12-23-to-24-staff-auth/playwright/) include the initial session request `502`, the unknown route screen and the later simulated logout `500`. The verification log records the completed browser flow and the real logout result of `204`.

| Spec 0006 criteria | Evidence |
| --- | --- |
| AC-1, AC-2, AC-3, AC-5, AC-6, AC-7, AC-9 | API tests cover delayed cookie replies, replacement, independent sessions, password change, absent records, logout failure, lockout and CSRF. Edge and Vite confirmed the [protected redirect](evidence/2026-12-23-to-24-staff-auth/staff-protected-redirect.png), [required password change](evidence/2026-12-23-to-24-staff-auth/staff-required-password.png), [protected reload](evidence/2026-12-23-to-24-staff-auth/staff-protected-reload.png), [logout failure message](evidence/2026-12-23-to-24-staff-auth/staff-logout-error.png) and [signed out screen](evidence/2026-12-23-to-24-staff-auth/staff-signed-out.png). The runtime log records the protected `401` after logout and the independent browser staying signed in. |
| AC-4, AC-8, AC-10, AC-11, AC-12 | API tests cover lifetime and renewal. Disposable PostgreSQL proves exact expiry, conditional renewal, both renewal and end orders, concurrent renewals and cleanup with real row locks. |
| AC-13, AC-14 | API and PostgreSQL tests cover CSRF binding, delayed replies and overlapping sign ins. The [same account replacement](evidence/2026-12-23-to-24-staff-auth/staff-session-replacement.png) and [cross account replacement](evidence/2026-12-23-to-24-staff-auth/staff-cross-account.png) captures accompany the browser log for dropped stale work, cancelled uploads and isolated data. Vitest covers browser Back, a fresh app mount and retry after CSRF rejection. |
| AC-15 | The [release note](../development/postgresql.md#staff-sessions-release-note) requires staff to sign in again and blocks rollback to an earlier build. Proving a safe rollback build belongs to [Feature 19](../scope/deferred-and-excluded.md#19-production-deployment--in-progress--needs-a-decision--ga). |

The Edge run also passed the limited Feature 4 shell smoke. Escape restored focus to the account button and navigation opened `/players`.

## Deferred findings

The December 24 evidence records finding is resolved by this record and the preserved artifacts. The six other Minor findings and all four Nits are deferred from Feature 2 GA closeout. [Original findings](2026-12-24-chore-staff-auth-verification.md#minor)

| Severity | Finding | Disposition |
| --- | --- | --- |
| Minor | Closing the tab can cancel the server write for sign out | Deferred for session hardening. |
| Minor | Current password guesses during password change have no rate limit | Deferred from GA closeout. Fix **before release**, as recorded in the [December 16 triage](2026-12-16-staff-auth-session-fixes.md#minor-and-nit-triage). |
| Minor | A sign in response reveals account state before password verification | Deferred for a decision to change the response or accept the exposure. |
| Minor | Production cookie security and sign in and sign out rate limits lack targeted tests | Deferred for security regression coverage. |
| Minor | Reload can pass the previous account's return address and search text to the next account | Deferred for a fix or an explicit acceptance decision. |
| Minor | Cancelling an import upload leaves the upload promise pending | Deferred to [Feature 18](../scope/supporting-capabilities.md#18-generic-import-preview--in-progress--ga). |
| Nit | The message for exceeding the browser cookie limit suggests refreshing | Deferred for error message work. |
| Nit | Losing only the browser cookie can leave the previously accepted session live | Deferred for session hardening. |
| Nit | Password and required change flag are saved in two writes | Deferred to the next change to the authentication service. |
| Nit | The password change page lacks a test for the sign out failure message | Deferred for screen regression coverage. |

## Release conditions

The current password rate limit remains due before release. Apply `AddStaffSessions` before deploying the API and frontend together, schedule the release outside match time and plan for one sign in per staff member. Feature 19 owns production HTTPS and proxy verification and proof of safe rollback. Revisit the single application clock assumption before running more than one API instance. Fix forward while rollback to the earlier build is blocked. [Release note](../development/postgresql.md#staff-sessions-release-note) and [spec 0006 tradeoffs](../specs/0006-server-side-session-records.md#consequences)
