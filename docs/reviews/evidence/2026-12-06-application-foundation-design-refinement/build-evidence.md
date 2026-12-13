# Application foundation design refinement

Build self checks for spec 0004 on December 6, 2026, Europe/Sarajevo. The checkout is based on `47ae40c` with existing configuration and design work in the working tree. [Spec 0004](../../../specs/0004-application-design-system-refinement.md) and [DESIGN.md](../../../../DESIGN.md) govern the implementation.

The preserved November 30 frontend build passed build, lint, formatting and all 24 Vitest tests. On the disposable match fixture, the baseline editor used fixed Dark, 32 px inputs and JetBrains Mono for numeric entry. Chromium showed no theme chooser and confirmed that reduced motion was active. The resumed build used the same receipt owned PostgreSQL volume, explicit migrations, private storage paths and Vite API proxy. The administrator, operator, reviewer, players and match records were synthetic.

## Browser observations

| Criterion | Build evidence | Carry into independent verification |
| --- | --- | --- |
| AC-1 | Chromium screencast started before cold navigation. Eight delayed bundle cases matched the running canvas, root class and native color scheme. The cases covered explicit choices against the opposing system theme, both System outcomes, missing and invalid storage, a throwing read and an unavailable media query. A failed write applied in the current document and reverted to the saved choice on reload. Chrome confirmed two tabs update independently until reload. The operator used both staff menus and retained the preference after sign out. The Dark success toast used the approved status background. | Retain the delayed Dark capture and collect a complete paint filmstrip for all cases. Check additional toast variants. |
| AC-2 | Standard fields and buttons measured 40 px at 1440 px. Desktop grid inputs measured 32 px. The 390 px coarse pointer editor used 44 px grid controls and kept horizontal scrolling inside the table region. At 320 px the calendar fit from x=2 to x=318 with 44 × 44 px day targets. Both themes kept the validation message and grid operable at 320 px with the prescribed text spacing override. | Repeat at native 200% browser zoom and on a wide device that reports both a fine primary pointer and an available coarse pointer. |
| AC-3 | The protected number input and keyboard calendar day displayed a 2 px inset outline in Light and Dark. Staff form checkboxes displayed a 2 px outset outline with their checked state visible. Forced colors displayed the system highlight on the clipped input. Escape returned focus from the discard dialog and select, and closing the mobile sheet returned focus to the navigation button. | Walk the entire keyboard sequence and measure all configured interactive states and adjacent fills, including selected tabs and the selected crimson navigation item. |
| AC-4 | An operator changed player goals to 6, cleared a populated assists value and changed goalkeeper saves to 9. The draft, numeric error, route and horizontal position remained stable through the desktop, mobile and System changes. The desktop and mobile checks retained a nonzero page offset of 140 px. The match editor reopened from PostgreSQL with all three changes. In both themes the submitted report retained its read only state. An analyst with reviewer permission also saw the report as read only. | Check the same save and reload sequence with distinct fixture values and review the existing generic numeric validation message. Field level validation and conflict recovery belong to Feature 9. |
| AC-5 | Browser checks covered the sign in shell, protected navigation, theme choices, select, form inputs and checkbox, tabs, statistics table and tooltip triggers, match calendar, discard dialog, status badges, chart and equivalent match list. The browser measured `#0F172A` axis text in Light and `#F1F5F9` in Dark. Grouped chart bars use the approved series colors and distinguish opponents with a stripe pattern. | Exercise remaining inventory states and record their AC verdicts with the independent GA report. |

### Shared component inventory

| Family | Build observation |
| --- | --- |
| Auth shell, page heading, button, input, field, label, checkbox and inline link | Pass for sign in, native color scheme, linked labels, keyboard selection and administrator checkbox states. The baseline fixture completed first password change. Pending and server error states remain for the independent pass. |
| Sidebar, mobile header and sheet, staff dropdown and skip link | Pass for current route cues, keyboard dismissal and focus return on the staff menus and mobile navigation. Walk the full skip link and roster navigation sequence in the independent pass. |
| Table, tabs, breadcrumb, input, select, textarea, checkbox, tooltip, progress and icon button | Pass for the played and locked report paths, editor controls, validation, progress, table scrolling, save and reload. Include textarea, tooltip content and empty states in the independent pass. |
| Dialog, calendar, popover, alert, toast, badge, card, empty state, skeleton and chart | Pass for the observed overlays, themed status and error feedback, success toast, and chart with equivalent data. Exercise representative pending, empty and additional toast states in the independent pass. |
| Scroll area, collapsible and separator | The shared viewport uses inset focus and the overlay menus retain their separators. The fixture did not supply workload results or a full audit inventory. Their dedicated scroll and expanded states remain for the independent pass. |

## Captures

- Dashboard with match results and charts at 1440 × 900. [Light](dashboard-light.png) · [Dark](dashboard-dark.png)
- Statistics editor at 1440 × 900. [Light](statistics-light.png) · [Dark](statistics-dark.png)
- Discard dialog at 1440 × 900. [Light](statistics-discard-light.png) · [Dark](statistics-discard-dark.png)
- Sign in at 390 × 844. [Light](mobile-sign-in-light.png) · [Dark](mobile-sign-in-dark.png)
- Protected mobile views. [Navigation in Light](mobile-navigation-light.png) · [Statistics entry in Dark](mobile-statistics-dark.png) · [Calendar at 320 px](mobile-calendar-dark.png)
- [Dark canvas with the app bundle delayed](dark-before-app.png)

## Local gates and inherited behavior

Frontend `npm.cmd run build`, `npm.cmd run lint`, `npm.cmd run format:check` and `npm.cmd run test` passed. Vitest ran 24 tests across five files. The successful operator save and dashboard journeys reported zero browser errors.

Backend build and whitespace verification passed. VSTest reported 112 passing unit tests and 51 passing integration tests. The ordinary suite skipped the expected opt in PostgreSQL case. The authenticated browser journey used the migrated PostgreSQL fixture directly. Its receipt owned resources and temporary credentials were cleaned up after the browser checks. `git diff --check` passed.

On the matches and match reports lists, the operator received 403 responses from the settings endpoints for teams, seasons, competitions and opponents. The preserved prechange build returned the same responses with the same account against the same API. Both route comparisons recorded zero client exceptions. The protected lists, tables and date filters still rendered.

## Verification handoff

Use this evidence in `/check verify application foundation` with a fresh disposable fixture. Reuse the operator and analyst role shape, an editable report with populated and nullable player and goalkeeper fields, and a submitted read only report. Apply the same viewport and reduced motion settings from the capture labels when comparing before and after behavior.

Cover the open cases in the tables above before assigning a GA verdict. Keep the configuration and browser proxy evidence under [spec 0003](../../../specs/0003-application-configuration/index.md). The build milestone is ticked and both Feature 1 specifications retain their current lifecycle.
