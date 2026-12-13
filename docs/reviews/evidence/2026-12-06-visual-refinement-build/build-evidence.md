# Application foundation visual amendment

Build self checks on December 7, 2026, Europe/Sarajevo. The working tree was based on `47ae40c` with configuration and the first design refinement already in progress. [Spec 0004](../../../specs/0004-application-design-system-refinement.md) and [DESIGN.md](../../../../DESIGN.md) governed the amendment.

## Baseline and local checks

Before the registry or source edits, the frontend build, lint, formatting check and Vitest all passed. Vitest passed 24 tests across five files. Edge measured the prior sign in canvas as `#F8FAFC`. The prior proposal and critic captured unpinned statistics grids and representative dashboard, report and sign in layouts. The new sign in capture used the existing unauthenticated Vite shell. [Sign in baseline](before-sign-in.png) · [Earlier browser observations](../../2026-12-06-application-visual-refinement-critic.md#browser-baseline)

The official Base Nova shadcn dry run and diff listed two new files, three replacements for Button, Input and Textarea, and a proposed `cn` package. The CLI generated the two files in a temporary copy. The application uses its existing `cn` helper and primitives, and the amendment adds no package dependency. The frontend build, lint, formatting check, 24 Vitest tests and Git whitespace check passed after the rollout.

## Browser self checks

Headless Edge 158 on Windows used the Vite proxy and a new receipt owned PostgreSQL fixture with explicit migrations. A synthetic administrator completed sign in and first password change. The fixture included a played draft with three player rows and two goalkeeper rows, a long Bosnian display name, two pages of reports and Media references, and two pages of players.

| Area | Observation |
| --- | --- |
| Theme and auth | Default Light, explicit Light against Dark OS preference, and System resolving Light all painted `#E7EDF3` before the delayed bundle and kept it after mount. The metadata and native color scheme agreed. The password group used the approved field fill and input edge. Its toggle reached 44 × 44 CSS px in a coarse pointer context. Keyboard toggling retained the selected text. Both auth screens completed using fields with their existing autocomplete attributes. |
| Shell and dashboard | The sidebar used neutral selection with the 3 CSS px marker. The dashboard opened with the newest existing played result, displayed it once across the lead and list, and kept the chart data. Desktop and mobile theme menus and a live System change preserved the mounted draft value and route. |
| Breadcrumbs | Match detail from Reports retained Utakmice as its parent. Player detail used Igrači. The administrator Settings child used the plain Postavke section. The current leaf was text in the localized landmark. At 320 and 767 CSS px the dashboard root was hidden. At 768 and 1440 CSS px it was visible. The three checked pages reflowed within the viewport. |
| Paging and Media | Reports and Media opened the first and second pages through real links, including a fresh tab from the link destination. They retained the team filter and an unrelated query key, replaced the current history entry, and preserved Back and Forward behavior. The disabled end controls had no destination. Players paged through buttons and kept their URL. The Media row menu opened and dismissed with Escape. |
| Draft and submitted report | Changed player goals to 6, cleared a previously populated assists value and changed goalkeeper saves to 9 in the interface. The save returned success and the editor reopened from PostgreSQL with all three changes. After completing and submitting the synthetic report, both themes showed the report as read only and retained player and goalkeeper row headers. |
| Grid focus | At the start, middle and end of scrolling the identity edge stayed within one CSS px of the scrollport edge. The identity cell stayed within its width cap. The narrow grid wrapped a long name with its minutes and completeness. At 320 CSS px, Tab and Shift+Tab reached the clean sheet selector and kept the 2 CSS px inset focus indicators fully visible in forced colors. The desktop goalkeeper grid fit without horizontal overflow. |

| Viewport width | Pinned width in both themes | Player scroll range | Goalkeeper scroll range |
| ---: | ---: | ---: | ---: |
| 1440 px | 192.00 px | 642 px | 0 px |
| 390 px | 156.63 px | 1337 px | 277 px |
| 320 px | 125.83 px | 1376 px | 316 px |

## Rollout inventory

| Composition | Current consumers and care points |
| --- | --- |
| Input Group | Sign in and all three first password change fields use the same boundary and visibility action. Existing invitation and recovery forms keep their existing flow. |
| Breadcrumb | Match detail, player detail and Settings children share the same localized trail. Top level screens have direct navigation. |
| Pagination | Matches, Reports, Media, Availability, Injury, Imports and the matched audit views retain their individual query keys. Players retain local filter and page state. Preview and validation issue paging retain their own import query keys. Training and GPS retain their earlier controls under dropped Feature 20, outside this amendment. |
| Tables, panels and actions | Shared Card, Content Section, Filter Select and the established shadcn primitives carry the treatment. Reports and Media have persistent link cues and quiet routine actions. Statistics retain their field boundaries, tab order and control types. Match detail displays the status from the existing statistics and review query. |

Sofascore showed the focused score on a distinct panel beside compact competition rows in both themes. Selected tabs supplied an underline, and surface fills carried most of the grouping. The staff dashboard uses the same hierarchy with its own crimson, slate, Oswald scores and report status. [Sofascore football results](https://www.sofascore.com/) · [Light reference](benchmark-light.png) · [Dark reference](benchmark-dark.png)

## Captures and independent verification

- Sign in [before](before-sign-in.png), [Light before the bundle](after-light-canvas-before-app.png) and [Light at 390 px](after-sign-in-light-390.png).
- Dashboard [Light](after-dashboard-light.png), [Dark](after-dashboard-dark.png), [mobile Light](after-dashboard-light-390.png) and [mobile Dark](after-dashboard-dark-390.png).
- Reports [Light](after-reports-light.png) and [Dark](after-reports-dark.png). Media [Light](after-media-light.png) and [Dark](after-media-dark.png).
- Mobile editor [player Light](after-players-light-390.png), [player Dark](after-players-dark-390.png), [goalkeeper Light](after-keepers-light-390.png) and [goalkeeper Dark](after-keepers-dark-390.png).

The independent GA pass still owns the complete AC-1 through AC-10 verdicts. It needs native 200% zoom, an environment that reports both a fine primary pointer and an available coarse pointer, separate text spacing evidence on the finished grid, and the complete state, contrast and role coverage. The build used an administrator fixture. Operator and reviewer repeats and a matched baseline across the inventory remain open. The first refinement and spec 0003 evidence retain their existing records.
