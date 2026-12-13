# Spec 0004 palette review

The earlier design used deep navy surfaces starting at `#0B1326` with club crimson and small gold accents. Its contrast and hierarchy suit football statistics. The current approved palette uses cool slate in both appearances, including `#E7EDF3` on the Light canvas and `#0F172A` on the Dark canvas. The proposal restores the earlier Dark surface depth and moves Light toward warm stone.

| Role | Approved Light | Proposed Light | Approved Dark | Proposed Dark |
| --- | --- | --- | --- | --- |
| Canvas | `#E7EDF3` | `#E8E4E1` | `#0F172A` | `#0B1326` |
| Card | `#FFFFFF` | `#FFFCFA` | `#1E293B` | `#171F33` |
| Popover | Card | Card | Card | `#222A3D` |
| Muted grouping | `#F1F5F9` | `#F2EBE8` | `#141E30` | `#131B2E` |
| Secondary | `#E2E8F0` | `#EDE1DF` | `#253348` | `#222C43` |
| Secondary hover | `#CBD5E1` | `#E2D2CF` | `#334155` | `#35425C` |
| Secondary active | `#BCCCDC` | `#D6C1BD` | `#3B4B63` | `#41506C` |
| Decorative separator | `#D8E1EA` | `#DCD0CD` | `#334155` | `#323C52` |
| Input edge | `#6F7F93` | `#756565` | `#94A3B8` | `#94A3B8` |
| Input fill | `#F8FAFC` | `#F9F4F1` | `#151E2E` | `#11192B` |

The proposal retains the FK Velež crest, crimson `#D3132C`, status and chart colors, focus roles and text colors. The proposed Light input edge measures 5.06:1 against its fill and 4.37:1 against the canvas. The Dark input edge measures 6.84:1 against its fill and 6.40:1 against the card. Light and Dark links have at least 6.80:1 against the sampled muted or secondary result surfaces.

The dashboard comparisons use the same fixture and browser geometry. The proposed color values were injected only into the Playwright document. This lets the engineer review the direction before approving activation in DESIGN.md, spec 0004 and the application.

| Appearance | Approved | Proposed |
| --- | --- | --- |
| Light desktop | [Approved](approved-light-1440.png) | [Proposed](proposed-light-1440.png) |
| Dark desktop | [Approved](approved-dark-1440.png) | [Proposed](proposed-dark-1440.png) |
| Light mobile | [Approved](approved-light-390.png) | [Proposed](proposed-light-390.png) |
| Dark mobile | [Approved](approved-dark-390.png) | [Proposed](proposed-dark-390.png) |
