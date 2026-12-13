# Spec 0004 palette for final review

This proposal refines the approved brand direction. The representative views run the app with temporary Playwright styles. The engineer approved this direction and requested further component and Dark surface refinements. The activated values are recorded in [DESIGN.md](../../../../DESIGN.md#semantic-token-matrix).

Light uses cool slate and white work surfaces. Dark keeps the deep navy hierarchy from the earlier design. Crimson marks the current destination, the primary action and statistics progress. Rose and plum appear on score panels and in the selected tab treatment. Gold remains visible where a comparison or attention state earns it. The tab marker, visible status labels and keyboard outline work alongside those colors. [Earlier running dashboard and rationale](revised-palette.md#earlier-application)

| Role | Light | Dark |
| --- | --- | --- |
| Canvas, card, popover | `#EEF1F5`, `#FFFFFF`, `#FFFFFF` | `#0B1326`, `#171F33`, `#222A3D` |
| Sidebar, muted grouping | `#E9EDF4`, `#F2F5F9` | `#10192D`, `#131B2E` |
| Secondary, hover, pressed | `#E2E8F2`, `#DBE4F0`, `#CBD8E8` | `#222C43`, `#28354D`, `#344460` |
| Accent hover, decorative divider | `#E4EAF3`, `#DCE3EE` | `#28354D`, `#323C52` |
| Field edge, resting fill, hover fill | `#78869B`, `#F6F8FB`, `#ECF1F8` | `#6F7F97`, `#131D31`, `#1F2B42` |
| Score panel, optional hover, score text | `#F5EEF2`, `#EEE3E9`, `#8A1842` | `#281E30`, `#33263B`, `#F4BDCE` |
| Selected tab fill, text, marker | `#E9E6F0`, `#9F1239`, `#A21843` | `#2B263C`, `#FECDD3`, `#F37C9F` |
| Success fill and text | `#DCEFE9`, `#195746` | `#203B35`, `#8EDEC3` |
| Warning fill and text | `#F8E8BE`, `#6A470E` | `#46331D`, `#FFD478` |
| Information fill and text | `#E0E9F8`, `#304E78` | `#22314E`, `#BBD0F1` |

The field fill provides separation. The one CSS px edge measures 3.47:1 in Light and 4.13:1 in Dark at rest, and 3.26:1 and 3.48:1 against the hovered field fill. The tested edge against the neutral accent fill reaches 3.06:1 in Light and 3.02:1 in Dark. Preserve the single independent keyboard outline and the destructive edge for invalid fields. Use a filled secondary action for a supporting destination and ghost for routine actions. Working panel and table separation uses fill and spacing with dividers only where rows need alignment.

The score text measures 8.03:1 and 9.87:1. The current sidebar and primary actions retain `#D3132C`, white text and the inset white focus indicator where applicable. The selected sidebar row retains a white marker and current page semantics. Charts retain the established series, a gold comparison and the stripe on opponent goals.

## Representative previews

| Workflow | Light | Dark |
| --- | --- | --- |
| Dashboard at 1440 × 900 | [Light](final-preview-dashboard-light-1440.png) | [Dark](final-preview-dashboard-dark-1440.png) |
| Dashboard at 390 × 844 | [Light](final-preview-dashboard-light-390.png) | [Dark](final-preview-dashboard-dark-390.png) |
| Statistics entry at 1440 × 900 | [Light](final-preview-entry-light-1440.png) | [Dark](final-preview-entry-dark-1440.png) |
| Statistics entry at 390 × 844 | [Light](final-preview-entry-light-390.png) | [Dark](final-preview-entry-dark-390.png) |

The benchmark uses subdued working surfaces, a distinct score panel, compact result rows and a clear selected tab cue in both appearances. The staff interface applies that balance with Velež colors, match data and report actions. [Sofascore football results](https://www.sofascore.com/)
