# Application foundation

The application foundation gives you a guarded Windows setup for PostgreSQL, a consistent API error format, and shared interface controls for the staff application. [Feature 1](../scope/foundations-and-access.md#1-application-foundation--done--ga) completed its GA workflow. Accepted [spec 0003](../specs/0003-application-configuration/index.md) governs configuration and supersedes [spec 0002](../specs/0002-postgresql-docker-development/index.md). The interface follows accepted [spec 0004](../specs/0004-application-design-system-refinement.md) and [DESIGN.md](../../DESIGN.md).

## Local setup and upgrades

Use the [Windows PostgreSQL guide](postgresql.md) for first setup, everyday operation and disposable verification. Docker Desktop runs PostgreSQL. ASP.NET Core and Vite run as native Windows processes. Public options come from ASP.NET Core JSON settings. The persistent application connection lives in API User Secrets, the PostgreSQL administrator password lives in a separate private Compose secret file, and disposable runs use private inputs tied to their receipt. The first staff administrator uses the launcher’s masked prompt and a private pipe. The backend and frontend dotenv examples are for the compatible legacy setup.

The launcher inspects Docker resource ownership, and the API, EF and guarded SQL check the live PostgreSQL target. Apply the existing migration chain explicitly before starting the API. Vite serves the browser on `localhost:5173` and proxies relative `/api` requests to `localhost:5051`. The production bundle also uses relative `/api` paths and depends on its serving host to route them. The browser handles `application/problem+json` with field errors and trace identifiers when supplied, and shows a generic message for server errors.

If you have a spec 0002 environment, keep the original volume, receipt, compatible source snapshot and private recovery inputs. The cutover and rollback were rehearsed on an owned disposable copy. The [migration plan](../specs/0003-application-configuration/index.md#migration-plan) covers replacement in both directions and recovery after interruption. Use the [local checks](postgresql.md#local-checks-before-commit) for the final intended staged changes, including the checksum verified Gitleaks 8.30.1 scan.

## Staff interface

Staff can select Light, Dark or System before and after sign in. The browser profile keeps the preference across sessions. Light is the fallback. Both themes use the same shared form controls, feedback, breadcrumbs and paging patterns. Player and goalkeeper statistics keep the row identity visible while you scroll across metrics. Numeric errors identify the affected field, and staff can switch appearance while editing, correct the draft, save it and reopen the report.

## Verification and review

| Area | Recorded outcome |
| --- | --- |
| Configuration and PostgreSQL | Spec 0003 passed AC-1 through AC-10. Evidence covers guarded setup, explicit migrations, cutover and rollback, health and browser routing, bootstrap, isolated Production settings, and scanner fixtures. [Configuration verification](../reviews/2026-11-29-application-foundation-configuration-verification.md#acceptance-record) |
| Design and real statistics entry | Spec 0004 passed AC-1 through AC-10 in the final runtime assessment. F5 passed on real PostgreSQL in both grids and themes, including error association, draft retention, correction, save, reload and optional clearing. AC-6 used authentic historical captures where available and current runtime evidence where matching historical captures could not be recovered under the approved policy. [Final verification](../reviews/2026-12-08-application-foundation-verification.md#december-13-f5-repair-verification) and [AC-6 reconciliation](../reviews/2026-12-08-application-foundation-verification.md#december-13-approved-ac-6-reconciliation) |
| Final review | Approve with nits. The targeted backend run passed 46 of 46. The first frontend run passed 51 of 53 with two timeouts under concurrent load. The complete run with one worker passed 53 of 53. The followup confirmed persistent Matches and Imports date labels in source. The eight Edge cases used synthetic API reads and were reported by the implementer. The reviewer did not reproduce those cases or find linked artifacts. [Final review and followup](../reviews/2026-12-13-chore-application-foundation.md#narrow-followup-review-december-13-2026) |

The documentation sync resolved the remaining review finding. The [backend guidance](../../backend/AGENTS.md#gotchas) now describes public JSON defaults, API User Secrets, receipt based disposable process inputs, and the legacy dotenv example. The dated review retains its original verdict.

## Open items

- The broader authenticated Nuqs URL state campaign remains outstanding. Spoken screen reader output, real password manager integration and a full site WCAG audit remain outside the recorded evidence. [Final verification](../reviews/2026-12-08-application-foundation-verification.md#december-13-f5-repair-verification)
- Feature 9 still owns statistics relationship validation, conflict recovery, navigation protection for unsaved work and focused automated coverage. [Manual match statistics scope](../scope/core-player-match-loop.md#9-manual-match-statistics--in-progress--ga)
- Production deployment remains blocked under Feature 19 pending approved hosting and operating decisions and a production storage adapter. The separate .NET 10 LTS upgrade precedes wider feature verification. [Production deployment scope](../scope/deferred-and-excluded.md#19-production-deployment--in-progress--needs-a-decision--ga) · [Verification order](../scope/index.md#verification-order)
