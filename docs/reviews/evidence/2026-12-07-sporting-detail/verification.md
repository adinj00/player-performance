# FK Velež sporting detail and raised controls

December 7, 2026. The refinement follows the approved palette and the shared Base Nova component set. The benchmark match page keeps the score and competition context easy to scan before the detailed analysis. FK Velež uses its own crimson tally, Oswald figures, and labeled goals comparison. [Sofascore match overview](https://www.sofascore.com/football/match/everton-arsenal/RY) · [Spec 0004](../../../specs/0004-application-design-system-refinement.md)

## Runtime verification

Playwright drove the running Vite frontend in Microsoft Edge at 1440 × 900, 820 × 1024, 390 × 844 and 320 × 760 in both themes. The browser timezone was Europe/Sarajevo. Playwright supplied local fixture responses and intercepted the match saves to inspect their real request payloads. All eight theme and viewport cases passed with zero browser errors. The production build, ESLint, Prettier and Git whitespace checks passed. Vitest passed 24 tests across 5 files.

| Surface | Checks |
| --- | --- |
| Dashboard | Score and link name agree. The goals chart has a visible heading, reference guides, and the existing hatched opponent series. The initial Skeleton follows the theme and reduced motion. Repeated refresh retains the settled result and disables the refresh action while pending. |
| Match detail | Shared score treatment, localized kickoff time, active tab state, and narrow layout. Mobile navigation opens independently and returns focus to its trigger on dismissal. |
| Match edit | The scrim appears behind the popup with a soft shadow and tonal footer. The date and clock popovers use a smaller shadow. Select, Date Picker, text and Time Input Group use the raised control roles. Date hover and keyboard focus remain visible. The calendar shows `dec` and a Monday-first Bosnian week. |
| Kickoff time | `17:00` displays without a period marker. Typing `1845` yields `18:45`. The editor rejects `17:60` with an associated message and invalid group edge. Selecting `21:59` in the clock causes the expected `2026-12-06T20:59:00.000Z` match update for Sarajevo. |
| Sign in | The same Input Group retains the password field boundary and invalid state in both themes. |

## Contrast and token alignment

All 65 CSS color roles in each theme resolve to the matching values in DESIGN.md.

| Pair | Light | Dark |
| --- | ---: | ---: |
| Editable boundary and raised field fill | 3.47:1 | 4.54:1 |
| Editable boundary and dialog surface | 3.70:1 | 3.03:1 |
| Disclosure icon and raised choice fill | 6.16:1 | 7.21:1 |
| Focus outline and dialog surface | 10.35:1 | 11.26:1 |
| Invalid edge and raised field fill | 7.81:1 | 9.78:1 |
| Crimson tally and white numeral | 5.39:1 | 5.39:1 |
| Club crimson goals bar and plot | 4.93:1 | 3.07:1 |
| Gold comparison bar and plot | 5.50:1 | 9.89:1 |

## Official DESIGN.md lint

The Windows-compatible `designmd` alias reported version `0.4.0`. The final lint command exited **0** with **0 errors, 0 warnings and 1 informational finding**. The informational count lists 105 colors, 6 typography scales, 2 rounding levels, 9 spacing tokens and 83 component entries. [Google Labs DESIGN.md specification](https://github.com/google-labs-code/design.md/blob/main/docs/spec.md)

```powershell
npm.cmd exec --offline --yes --package="@google/design.md@0.4.0" -- designmd --version
npm.cmd exec --offline --yes --package="@google/design.md@0.4.0" -- designmd lint DESIGN.md
```

## Screenshots

| Screen | Light | Dark |
| --- | --- | --- |
| Desktop dashboard | [Light](dashboard-light-1440.png) | [Dark](dashboard-dark-1440.png) |
| Mobile result and goals comparison | [Light](results-light-390.png) | [Dark](results-dark-390.png) |
| Mobile match detail | [Light](match-light-390.png) | [Dark](match-dark-390.png) |
| Desktop match edit | [Light](match-edit-light-1440.png) | [Dark](match-edit-dark-1440.png) |
| Mobile 24-hour picker | [Light](time-picker-light-390.png) | [Dark](time-picker-dark-390.png) |

[Dark dashboard initial loading](dark-mobile-loading.png)
