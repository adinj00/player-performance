# Revised spec 0004 visual direction

This is a review proposal. The previews use temporary styles in Playwright.

## Earlier application

The earlier frontend at `47ae40c` was run from a disposable source export. Its Light canvas used a warm rose tint. The current navigation item used solid club red, routine badges used gold, and the goals chart paired red with gold. The earlier DESIGN.md also specified deep navy and distinct raised surfaces. The historical frontend rendered Light in the browser. The previous Dark design values are design history.

The strongest visual cues were the red navigation and the red and gold comparison. Both return in the proposal. The current interface contributes the score first layout, Oswald scores, Fira Sans, stable component geometry, focused inputs and quiet surfaces. [Earlier implementation](history-47ae40c-dashboard.png)

## Proposed roles

| Use | Light | Dark |
| --- | --- | --- |
| Canvas, card, popover | `#EFEDF5`, `#FFFCFE`, `#FFFCFE` | `#0B1326`, `#171F33`, `#222A3D` |
| Sidebar, muted grouping | `#EEE7F3`, `#F2EDF5` | `#10192D`, `#131B2E` |
| Secondary, hover, pressed | `#E9E2F1`, `#EAD9E9`, `#E4CDE0` | `#222C43`, `#392C49`, `#4B3658` |
| Accent hover surface, decorative divider | `#F1E4F1`, `#DFD6E8` | `#2D253F`, `#323C52` |
| Input edge, field fill | `#76839A`, `#F9F7FC` | `#718096`, `#151E33` |
| Lead score fill, hover fill, score text | `#F9E4EF`, `#F5D7E7`, `#8A1842` | `#432139`, `#522745`, `#FFD4E4` |
| Active tab fill, text, marker | `#F5DEE8`, `#8A1842`, `#A21843` | `#422239`, `#FFD4E4`, `#FF7DA7` |
| Success badge fill and text | `#CDEFE4`, `#14584A` | `#153D37`, `#80E2C3` |
| Warning badge fill and text | `#FFEBB1`, `#714400` | `#4A3114`, `#FFD478` |
| Information badge fill and text | `#DDE9FC`, `#244B8E` | `#22335B`, `#B9D4FF` |

Use official shadcn variants and shared tokens for these roles. Apply the existing crimson `#D3132C` to primary actions, progress and the current sidebar item. The sidebar item retains its current page semantics, white marker and an inset focus indicator that contrasts on crimson. Use the rose and plum fills for the score and selected tabs. Graphs keep the approved crimson and gold comparison with a striped opponent series. Use amber for a correction or an unsaved draft, blue for a report ready to review, and teal for a verified report. Each status keeps its visible text. The data, ordering, chart series, button geometry, focus thickness and touch targets follow the existing contract.

The proposed field edges measure 3.60:1 in Light and 4.13:1 in Dark against their fills. The score text measures 7.59:1 in Light and 10.42:1 in Dark against its resting panel. The active tab markers measure 6.00:1 in Light and 5.75:1 in Dark against the selected fill. The proposed badge text pairs measure 6.76:1 or higher. Verification also measures the actual adjacent colors, including hover, focus, disabled, invalid and forced colors.

Sofascore puts the match score on a distinct surface, keeps rows compact and uses a clear active tab cue. The proposal uses those hierarchy choices in the staff workspace with Velež colors, type, filters and report status. [Sofascore football results](https://www.sofascore.com/)

## Running app previews

| Workflow | Light | Dark |
| --- | --- | --- |
| Dashboard at 1440 × 900 | [Light](revised-dashboard-light-1440.png) | [Dark](revised-dashboard-dark-1440.png) |
| Dashboard at 390 × 844 | [Light](revised-dashboard-light-390.png) | [Dark](revised-dashboard-dark-390.png) |
| Statistics entry at 1440 × 900 | [Light](revised-entry-light-1440.png) | [Dark](revised-entry-dark-1440.png) |
| Statistics entry at 390 × 844 | [Light](revised-entry-light-390.png) | [Dark](revised-entry-dark-390.png) |
