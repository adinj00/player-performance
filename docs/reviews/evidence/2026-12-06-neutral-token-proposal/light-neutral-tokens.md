# Light neutral token decision

**Status**: Approved and active in the design documentation  
**Date**: 2026-12-06

| Light role | Previous | Approved | Use |
| --- | --- | --- | --- |
| `background` | `#F8FAFC` | `#E7EDF3` | A slate canvas that gives white cards more separation. The existing canvas and sidebar aliases inherit it. |
| `border` | `#CBD5E1` | `#D8E1EA` | Quiet decorative dividers and optional frames. |
| `input-surface` | `card` (`#FFFFFF`) | `#F8FAFC` | A subtle fill for fields and select triggers. |
| `input` | `#526176` | `#6F7F93` | A softer 1 px resting edge for controls that need a visible boundary. |

The comparison uses Sofascore’s separation of canvas, cards and filled controls as a reference. The FK Velež composition uses its own colors, fonts, score hierarchy and shared components. [Sofascore football](https://www.sofascore.com/)

White card separation increases from 1.05:1 to 1.18:1 against the canvas. The proposed input edge measures 3.47:1 against the canvas, 3.91:1 against its fill and 4.09:1 against white. The previews use the approved 2 px keyboard cue and destructive validation edge. Use spacing and surface fills for ordinary cards, and reserve shadows for floating overlays. [WCAG non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)

| Representative comparison | Before | After |
| --- | --- | --- |
| Dashboard cards, filters and chart | [Before](dashboard-before.png) | [After](dashboard-after.png) |
| Mobile sign in with an invalid email and keyboard focus on the password group | [Before](sign-in-states-before.png) | [After](sign-in-states-after.png) |
