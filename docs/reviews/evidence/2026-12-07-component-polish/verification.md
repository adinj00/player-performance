# Spec 0004 component polish verification

December 7, 2026. Tested the running Vite frontend in Playwright with Microsoft Edge. Playwright supplied deterministic local API responses for the session, dashboard, match and lookup data. That made it possible to delay the initial load and the background refresh without writing to a database. This pass covers the final component treatments. [Spec 0004](../../../specs/0004-application-design-system-refinement.md)

## Running application

| Screen | Both themes at 1440 × 900, 820 × 1024 and 390 × 844 |
| --- | --- |
| Dashboard | Tonal team and season selects, pointer and hover feedback, 2 px keyboard outline, keyboard opening and selected option semantics. The disabled refresh action retains existing dashboard data while the request is pending. Initial load uses the theme's Skeleton fill and suppresses animation with reduced motion. |
| Match detail | The score shares the dashboard score roles. Page width fits the viewport. The desktop and tablet tablists expose the selection and support arrow key focus, with a 2 px inset outline. The mobile view uses the labeled tonal select. |
| Match edit | The labeled date trigger opens and dismisses its calendar. The filled primary action and ghost cancel rest without a contrasting edge. Forced colors retains a visible date trigger boundary at desktop size. |
| Sign in | Mobile verification in both themes confirmed the invalid email and password Input Group boundaries after empty submit. |

The final browser run completed with zero page or console errors. Mobile and tablet dashboard selects measured at least 44 CSS px high. The local production build, ESLint, Prettier check, and Git whitespace check passed. Vitest passed 24 tests across 5 files.

## Rendered contrast and token parity

All 61 CSS color roles in each theme resolve to the values in DESIGN.md. The contrast ratios below use the resolved roles. The selection fill is the single visible tab selection surface. The labeled select and date controls use their visible disclosure icons for identification so their resting edges can remain transparent. [WCAG 2.2 Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)

| Pair | Light | Dark |
| --- | ---: | ---: |
| Selected tab fill and track | 3.38:1 | 4.06:1 |
| Selected tab label and fill | 4.83:1 | 4.54:1 |
| Selected tab focus outline and fill | 4.83:1 | 3.72:1 |
| Score and control text and tonal fill | 14.50:1 | 11.39:1 |
| Select disclosure icon and tonal fill | 6.16:1 | 4.86:1 |
| Standard focus outline and tonal fill | 8.41:1 | 11.39:1 |
| Editable resting boundary and field fill | 3.47:1 | 4.13:1 |
| Invalid boundary and field fill | 7.81:1 | 8.90:1 |
| Primary label and crimson fill | 5.39:1 | 5.39:1 |

## Official DESIGN.md lint

Ran the Google Labs package from the repository root using its Windows-compatible `designmd` alias. The CLI reported version `0.4.0`. No project dependency or lint suppression was added. The final summary reports **0 errors, 0 warnings, and 1 informational token count** with exit code **0**. The count is 97 colors, 5 typography scales, 2 rounding levels, 9 spacing tokens, and 71 component entries. The released CLI supports component fill and text tokens. Stroke, focus and motion guidance sit in the appropriate canonical prose sections. [Google Labs specification](https://github.com/google-labs-code/design.md/blob/main/docs/spec.md)

```powershell
npm.cmd exec --offline --yes --package="@google/design.md@0.4.0" -- designmd --version
npm.cmd exec --offline --yes --package="@google/design.md@0.4.0" -- designmd lint DESIGN.md
```

## Screenshots

| Screen | Light | Dark |
| --- | --- | --- |
| Dashboard, desktop | [Screenshot](dashboard-light-1440.png) | [Screenshot](dashboard-dark-1440.png) |
| Dashboard, mobile | [Screenshot](dashboard-light-390.png) | [Screenshot](dashboard-dark-390.png) |
| Match detail, desktop | [Screenshot](match-light-1440.png) | [Screenshot](match-dark-1440.png) |
| Match detail, mobile | [Screenshot](match-light-390.png) | [Screenshot](match-dark-390.png) |
| Match edit, desktop | [Screenshot](match-edit-light-1440.png) | [Screenshot](match-edit-dark-1440.png) |
| Sign in validation, mobile | [Screenshot](sign-in-validation-light-390.png) | [Screenshot](sign-in-validation-dark-390.png) |

The [Dark mobile dashboard loading state](dashboard-dark-mobile-loading.png) shows the Skeleton treatment.
