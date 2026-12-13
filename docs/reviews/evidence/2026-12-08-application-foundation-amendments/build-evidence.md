# Application foundation amendment build evidence

December 8, 2026. Feature 1. Work began at revision `47ae40c` with existing configuration and UI edits and the F1 fix already in the working tree. The [resolution](../../2026-12-08-application-foundation-resolution.md) assigns the implementation items. The separate GA verification under [spec 0004](../../../specs/0004-application-design-system-refinement.md) remains open.

## Local checks

The frontend build, lint, formatting check and all 24 Vitest tests passed on the working tree before and after the amendments. The baseline browser ran the production bundle built before edits. The updated browser ran Vite with its relative API proxy. Both used local Chromium through Edge and the same receipt owned PostgreSQL fixture and native API for the matched sign in and staff forms. A separate newly created disposable instance supplied the first password change journey.

## Browser observations

| Finding | Observed result |
| --- | --- |
| F2, D1 and F7 | Both themes exposed the names, required state or localized date description, and stable error associations in Settings, Users, Medical, Media and match forms sampled on the real routes. Empty Settings and match submissions focused the first invalid control. In Users, selecting a restricted team scope required at least one team, focused the checkbox group, and cleared its error after selection. A rejected Media file referenced its size helper and inline error. Clearing the file removed the error. The match dialog left venue and round unmarked. |
| F3 | A real synthetic invitation rejected a short password and mismatched confirmation. The first invalid password received focus, the error descriptions resolved, the keyboard toggle changed visibility, and `new-password` remained available to autofill. A valid password accepted the invitation through the running API. The token was removed from the address bar. |
| F4 | A real invalid sign in returned HTTP 401 in both themes. A duplicate team name produced a form failure in both themes. The canonical destructive Alert received focus and exposed its alert role and polite live setting. Existing inline errors remained available through their associated controls. |
| F6, D2 through D4 and R1 | At 1440 px, the baseline email field and password group were 40 and 42 px high. At 390 and 320 px they were 44 and 46 px. The updated fields aligned at 40 and 44 px respectively. The visibility action retained its distinct 44 × 44 px touch target. The recovery link grew from 20 to 44 px high at narrow widths and led to the recovery page. At 1440 px with coarse pointer available, it measured about 133 × 44 px. The auth perimeter and header divider were removed, with horizontal gutters of 20 and 28 px. Ordinary panel headings share the 18/26 CSS px style. The named compact Dialog styles were retained. |
| R1 focus | Both themes used one 2 px outline on the password group during text focus and a separate inset outline on the toggle during action focus. The invalid edge remained visible. Chromium forced colors rendered the system Highlight outline without waiting for a color transition. Both themes reflowed at 320 CSS px with the tested text spacing overrides. Tab and Shift+Tab samples stayed clear of the pinned identity cells in both editable grids at 390 px. |
| F1 and statistics path | On a dirty editor at 320 px, the page stayed at 300 px and the grid at 310 px from before navigation opened through choosing a theme and closing it. Focus returned to the visible opener and the draft survived. The desktop chooser and a live System appearance change preserved the draft and the sampled scroll positions. A separate save and reopen retained player goals of 8, goalkeeper saves of 10, and empty assists. The existing numeric error and missing per-field association reproduced before the save. |
| First password change | Signing in with the new fixture administrator's temporary password redirected to the required password change page. All three fields exposed required and autocomplete semantics. Submitting empty fields focused the first invalid input with its associated error. Valid submission completed the password change and opened the protected application. |

Focused invalid password field at 320 px in [Light](light-auth-focus.png) and [Dark](dark-auth-focus.png).

## Open coverage

F5 remains with [Feature 9](../../../scope/core-player-match-loop.md#9-manual-match-statistics--in-progress--ga). F1 passed the sampled mobile path with its existing fix. The resolution assigns no other finding to `/debug`.

The independent GA campaign still covers native 200% browser zoom, wide hybrid input with both a fine primary pointer and coarse pointer available, screen reader announcements and password manager autofill, the remaining role and state inventory, and the configuration and benchmark work listed in the resolution. The wide coarse emulation reported `any-pointer: coarse` with `pointer: fine` false. The browser evidence for announcements covers live region markup and focus.

The retained browser fixture contains synthetic invitation, team and statistics writes from the probes. Development PostgreSQL was untouched. No commit, push or hosted CI occurred.
