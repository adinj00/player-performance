# Application foundation visual refinement checks

December 7, 2026, Europe/Sarajevo. The local frontend was exercised in Edge with the Vite proxy and a receipt owned PostgreSQL fixture. The fixture used a synthetic administrator, two played matches, a draft report, three players, two goalkeeper rows and a Media reference. The frontend layout and behavior checks used the running app. Playwright delayed genuine responses to inspect loading and intentionally returned a temporary failure to exercise retry.

## Design and component audit

The earlier frontend was run from `47ae40c` using equivalent dashboard responses. It showed a solid red active route, gold secondary badges and a red and gold chart. The earlier design described deep navy surfaces. The latest palette review preserves the earlier brand cues alongside the current score hierarchy and controls. [Earlier running dashboard](history-47ae40c-dashboard.png) · [Final palette preview](final-palette.md)

The current changes reuse the installed Base Nova Card, Table, Tabs, Field, Select, Empty, Alert and Skeleton. Password Input Group, Pagination, Breadcrumb and the Base UI menu and dialog compositions stay in use. No new primitive or package was needed. The custom loading spinner and generic loading blocks on the representative paths gave way to content shaped Skeleton compositions. The Error State and Empty State wrappers now compose the installed primitives.

Four lists use the existing named Table region as their single scroll container. Readable row destinations remain native links, including keyboard and browser link behavior, with a visible arrow and a pointer target over the row. Row menus remain separate controls. Statistics keep the opaque pinned row headers and independently scrollable tables. Working panels, ordinary controls and state feedback use shared roles, variants and spacing.

## Runtime observations

| Check | Observation |
| --- | --- |
| Responsive routes | Dashboard, Reports, Players, player profile, match statistics, Media and Settings rendered in Light and Dark at 1440 × 900, 820 × 1024 and 390 × 844. The checked pages had no viewport overflow. The Settings breadcrumb retained its plain current leaf. |
| Mobile Dark surfaces | The earlier capture showed pale transitioning filter, badge and score surfaces after Dark had already applied to the shell. In the current build, the first measured animation frame after switching matched the settled Dark colors on the same elements. Normal hover and keyboard focus still responded. |
| Initial loading | Dashboard, Reports, player detail and match detail displayed content shaped Skeleton layouts while their responses were delayed at 390 CSS px. With reduced motion enabled, the placeholders had no animation. |
| Background work | Dashboard data stayed visible during a delayed refresh and the refresh control was disabled and busy with a stable label. Opening the Media sheet kept the list mounted and issued no new Media list request. |
| Empty and error | A filter with no Media results used the shared Empty composition. Both themes presented the player list failure and retry, and retry returned to the live table. |
| Navigation and forms | The report row target opened the existing match review tab and its breadcrumb. The row menu opened independently and dismissed with Escape. A synthetic administrator completed sign in and first password change. The password group exposed the invalid input state, and its visibility action measured at least 44 × 44 CSS px in the touch context. |
| Statistics persistence | At 320 CSS px both grids overflowed within their scrollports, kept the identity edge within one CSS px, and kept their width caps. An editor change saved through the app and reopened with the expected value after reload. |

[Dark dashboard loading](checked-loading-dashboard-dark-390.png) · [Dark reports loading](checked-loading-reports-dark-390.png) · [Dark profile loading](checked-loading-profile-dark-390.png) · [Dark match loading](checked-loading-match-dark-390.png) · [Dark dashboard refresh](checked-refresh-dark-390.png) · [Light error](checked-error-light-390.png) · [Dark error](checked-error-dark-390.png)

The published web guidelines informed link semantics, visible focus, reduced motion, form feedback, and stable loading geometry. The earlier app and both appearances of Sofascore were used to compare the score panel, result density and selected tab cues. [Web Interface Guidelines](https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md) · [Sofascore football results](https://www.sofascore.com/)

The frontend build, ESLint, Prettier verification and 24 Vitest tests passed. `git diff --check` passed. The controlled interaction run recorded no application console errors. The deliberate failure stimulus generated the expected HTTP error in the separate retry run.

## Activated refinement

The engineer approved the palette direction and the final component changes. [DESIGN.md](../../../../DESIGN.md) and [spec 0004](../../../specs/0004-application-design-system-refinement.md#december-7-palette-and-component-refinement) record the activated roles and treatment. A source check resolved 118 role values against the design matrix and checked both canvas values in the synchronous initializer.

On a fresh disposable fixture, the activated dashboard, Reports, Players, profile, match statistics and Media passed the 1440, 820 and 390 CSS px layout checks in Light and Dark. The desktop sidebar used its crimson fill and current page semantics. Filled statistics tabs had no second marker. The match score aligned beside the heading, with date and competition spanning the width of the mobile card. The goals chart measured 192 CSS px tall on mobile and 224 CSS px at tablet and desktop widths. Its legend and both series remained available.

Cold navigation with a delayed app bundle matched the running canvas, native color scheme and theme metadata for Light, Dark, both System resolutions and the default fallback. The mobile Dark switch produced the same colors on the first measured frame as in the settled view. The activated dashboard refresh retained the results while the control was busy. The delayed dashboard, Reports, match and profile loads used shaped Skeletons with reduced motion. Clickable report rows, their separate menu, and the Media sheet passed. Both statistics grids stayed pinned at 320 CSS px and an edit saved and reopened from PostgreSQL. The controlled run recorded zero application console errors.

[Light dashboard](activated-dashboard-light-1440.png) · [Dark dashboard](activated-dashboard-dark-1440.png) · [Light mobile match](activated-statistics-light-390.png) · [Dark mobile match](activated-statistics-dark-390.png) · [Dark mobile loading](activated-loading-dashboard-dark-390.png) · [Dark mobile refresh](activated-refresh-dark-390.png)
