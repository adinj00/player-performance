# Application foundation debug handoff

November 30, 2026, Europe/Sarajevo.

The remaining confirmed formatting failures and shared design system drift are corrected. This is a debug result and a handoff to `/check verify application foundation`, not whole feature acceptance. Feature 1 and the specification lifecycle remain open.

## Findings and corrections

The [configuration verification](2026-11-29-application-foundation-configuration-verification.md) records spec 0003 PASS for all ten criteria. The [focused error verification](2026-11-29-application-foundation-error-verification.md) already closes the original API origin, malformed JSON and shared ProblemDetails client findings. Those implementation paths were preserved.

Both inherited formatting failures reproduced before edits. Backend whitespace verification returned exit 1 for PhysicalMetricEndpoints.cs, AuditContracts.cs, PhysicalWorkloadContracts.cs, AuditLogConfiguration.cs, AuditStore.cs and ImportOptions.cs. Each needed one blank line after its using directives. Frontend formatting returned exit 1 for AGENTS.md. The backend formatter inserted those six blank lines, and Prettier aligned the guidance table.

Chromium reproduced the visual drift at `/sign-in`: a near white body, Manrope body and headings, and 14px input corners. The cause was the shared light token map, old font imports and radius, plus the notification component explicitly selecting light mode. The current request authorizes this correction to DESIGN.md, superseding the older instruction to defer the confirmed drift.

The shared token map now uses the named Pitch Slate canvas, slate panels, Terrace Light text, Club Crimson actions and Stadium Gold accents from DESIGN.md. Oswald headings and Fira Sans body fonts are bundled through two added font packages. Existing dependency versions are unchanged. Readable primary tint links use the structured palette's primary pair, while action buttons use the named crimson and white pair. This maps existing design values without rewriting DESIGN.md or resolving its broader structured versus prose palette differences.

Controls use 4px corners and panels use 8px corners. Shared inputs and native authentication inputs use the documented dark input surface. Primary and outline buttons, compact badges, table stripes, modal framing, checkboxes and notification mode follow the same system. Labels retain a body face. Tables retain body copy and tabular figures. Authentication, routing, form validation and data access behavior were not changed.

The browser focus check exposed an inherited `outline-none` utility suppressing the replacement outline. Explicit solid focus outlines corrected it. The crimson input focus border follows DESIGN.md. A solid gold outer keyboard outline supplies stronger contrast against slate cards (crimson against the card is only 2.72:1). Repeating keyboard Tab on sign in produced a 2px solid gold outline with a 2px offset on the email input.

## Local quality results

Commands ran from the corresponding frontend or backend directory.

| Check | Result |
| --- | --- |
| `dotnet build PlayerPerformance.sln --no-restore` | PASS, zero warnings and errors |
| `dotnet format PlayerPerformance.sln whitespace --no-restore --verify-no-changes` | PASS, exit 0 |
| `dotnet test PlayerPerformance.sln --no-restore --no-build` | PASS, 112 unit and 51 integration tests, one expected PostgreSQL opt in skip |
| `npm.cmd run build` | PASS |
| `npm.cmd run lint` | PASS |
| `npm.cmd run format:check` | PASS, all matched files |
| `npm.cmd run test` | PASS, five files and 24 tests |
| `git diff --check` | PASS |

An intermediate formatting check overlapped active style edits and reported those files. Formatting was reapplied and the final check passed. No remaining formatting failure is carried forward from that intermediate run.

## Browser evidence and limits

The real Vite served sign in page loaded Fira Sans and Oswald. Computed styles showed body `#0f172a`, text `#f1f5f9`, input `#151e2e`, primary button `#d3132c` with white text, 4px controls and an 8px panel. Sign in had no horizontal overflow at widths 320, 390, 768 and 1440. Keyboard focus remained visible.

An ephemeral browser fixture rendered the actual shared React components with synthetic content. It confirmed dark shared inputs, 4px badges, alternating `#0f172a` and `#141e30` table rows, and a checked 18px checkbox with a 2px border, crimson fill and white check. This fixture supplies visual component evidence only. An initial fixture import needed the Vite module's default export; correcting the observer allowed the fixture to render. No application source or authentication defect is inferred from that observer error. Notification dark mode was checked in source; no successful toast runtime observation is claimed.

The API was not running for this browser smoke. Its session request returned 502 through Vite. The sign in interface still rendered. This run does not claim a working authenticated session, proxy revalidation, real data workflow, protected shell acceptance or successful login. Those claims remain with the existing spec 0003 report and the next independent verification.

Screenshots: [mobile sign in](evidence/2026-11-30-application-foundation-debug/sign-in-mobile.png) and [desktop sign in](evidence/2026-11-30-application-foundation-debug/sign-in-desktop.png).

## Preservation

A before and after SHA256 comparison covered backend C# source outside build output, Python launcher scripts, Compose, Vite configuration and the shared browser API client and errors. Only the six expected backend formatting files changed in that set. Their diffs contain one inserted blank line each. Spec 0003 configuration, bootstrap, target guards, storage paths, API error corrections, proxy and launcher behavior remain as received. The existing working tree already contained extensive spec 0003 work, which was preserved.

No database command, reset, migration, account mutation, hosted CI, commit or push was performed. No API was started. No database acceptance campaign was repeated for these formatting and presentation changes.

The frontend guidance's obsolete light theme warning was corrected through surgical `/sync` maintenance. Existing scope statuses, verification boxes, historical reports and specification statuses were preserved. Scope still contains historical descriptions of the former drift; the next verification can reconcile those descriptions against this report after independently assessing the corrected interface.

## Handoff to /check verify

You can run `/check verify application foundation` with this report and the prior configuration and error reports as evidence.

1. Independently rerun the formatting gates and inspect the corrected sign in interface, shared controls and protected shell against DESIGN.md. Include keyboard focus, narrow layouts, validation and server errors, dropdowns, dialogs, charts and notifications with representative data. The component smoke above does not certify every protected surface or all accessibility requirements.
2. Retain spec 0003's verified AC-1 through AC-10 evidence. Check affected browser paths on the available native API through Vite. No database reset is authorized. Avoid repeating destructive setup or provisioning campaigns for this visual correction.
3. Complete the still unrun authenticated Nuqs checks: Users filters and pagination, URL changes, reload, back and forward history, and focus preservation during search state changes. Treat this as verification. Route only a reproduced defect back to `/debug`.
4. Preserve the earlier `/test` regression handoff for safe backend errors and status paths, shared client normalization, password change events, authentication and CSRF. These visual fixes do not close that handoff or the remaining GA review and documentation steps.
5. Reconcile current scope prose and the Feature 1 Verify checkbox only after the independent campaign establishes its actual outcome. Spec acceptance and spec 0002 supersession retain their existing lifecycle requirements.
