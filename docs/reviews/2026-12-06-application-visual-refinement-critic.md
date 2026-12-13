# Application visual refinement critic handoff

**Date**: 2026-12-06

**Decision**: Feature 1, spec 0004 visual amendment

**Review scope**: Design and verification contract before implementation

Review the [spec 0004 amendment](../specs/0004-application-design-system-refinement.md#approved-visual-amendment), the [visual direction and component plan](evidence/2026-12-06-visual-refinement-proposal/proposal.md), and [DESIGN.md](../../DESIGN.md) together. The engineer approved the direction and asked that player context stay visible during horizontal entry.

## Browser baseline

Playwright ran the current frontend at 390 × 844 with a synthetic operator session and report returned through browser interception. The draft was in its viewing state. The player and goalkeeper identity cells started at 208 px wide. The same first column is rendered when the editor is active.

| Grid | Scrollport width | Maximum horizontal offset | Identity visible at the far edge |
| --- | ---: | ---: | ---: |
| Player statistics | 341 px | 467 px | 0 px |
| Goalkeeper statistics | 341 px | 107 px | 102 px |

The figures establish the current loss of context. They do not exercise the proposed pinned column, live authorization or persistence.

## Independent review brief

1. Check that AC-6 through AC-10 can be implemented from the named sources and verified independently alongside AC-1 through AC-5. Identify missing values, ambiguous measurements and conflicts with the original acceptance criteria.
2. Stress test the bounded identity column at 320 CSS px. Check row header semantics, long names, focus clearance, forced colors and horizontal extremes for both grids in edit and read only views.
3. Check that breadcrumb routing, paging composition, password focus and selected theme keep existing route, history, state and authorization behavior.
4. Confirm that the amendment fits Feature 1 and that the configuration contract and existing evidence stay under spec 0003.

The critic reads the specification and returns findings. The implementation changes and final runtime verification belong to separate work.

## Findings and resolutions

| Finding | Resolution in the documentation |
| --- | --- |
| The identity width ceiling alone did not guarantee a visible focused control. The goalkeeper selector is 8 rem wide and the current identity content has a 12 rem minimum. | AC-9 measures the actual pinned border box, reserves space for the widest control and its complete outline, and permits the selector and long names to wrap. It exercises two distinguishable goalkeepers and tests headers, inputs, the selector and the final row action in both keyboard directions. |
| Breadcrumb and pagination needed explicit semantics and history rules. | DESIGN.md names the Matches parent even when opened from Reports, the plain Settings section label and the current breadcrumb leaf semantics. AC-7 checks the breakpoint on both sides. AC-8 preserves the caller’s query keys and history policy, and verifies that unavailable paging actions have no destination. |
| The pilot was described as proving criteria that also require other screens. | The build plan records a fresh baseline before CLI or source changes. It distinguishes the pilot from rollout and independent verification. AC-10 records migrated call sites and owned exceptions, names Media as a non pilot sample, and keeps native 200% zoom and wide hybrid pointer observations open. |

The independent recheck found all three substantive groups resolved. It also identified two stale status statements, which were reconciled with the recorded first build and the current In Progress lifecycle for spec 0004. The approved design and the amended verification contract are active documentation in this checkout. Feature 1 records an unchecked amendment build milestone.

## Final neutral token and craftsmanship recheck

The engineer approved the [Light neutral token decision and previews](evidence/2026-12-06-neutral-token-proposal/light-neutral-tokens.md). The canonical matrix differs from its prior fingerprint by exactly the four approved Light roles. The spec 0003 index fingerprint matches the previous check.

| Cue | Light | Dark |
| --- | ---: | ---: |
| Resting input edge against field fill | 3.91:1 | 6.52:1 |
| Neutral focus outline against the sampled surrounding surface | 8.78:1 on canvas | 13.35:1 on card |
| Invalid edge against field fill | 7.94:1 | 8.83:1 |
| Link text against card | 8.02:1 | 10.37:1 |

The Light resting input edge also measured 3.47:1 against the canvas. Decorative dividers serve visual grouping and do not carry a required identification cue.

Playwright exercised the proposed treatment in the isolated visual preview in both themes. A table link retained link semantics and a visible arrow at rest, gained an underline on hover, and showed a single 2 px keyboard outline. Forced colors displayed the system highlight. The example color transition measured 150 ms and was suppressed with reduced motion. The text only recovery link retained its underline. The password group showed one 2 px keyboard outline alongside the separate invalid email edge. These observations support the design contract. Production behavior remains for the implementation and verification runs. [WCAG use of color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) · [WCAG non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)

## Final /develop handoff

**Entry command** `/develop application foundation`

1. Read the active [DESIGN.md](../../DESIGN.md) and [spec 0004 amendment](../specs/0004-application-design-system-refinement.md#approved-visual-amendment). Capture the current browser and local quality baseline before registry or source changes. Use the disposable setup in spec 0003 for authenticated fixture work.
2. Inspect the official Base Nova registry diff for Input Group and Pagination. Apply the approved semantic roles in [the shared stylesheet](../../frontend/src/index.css) and make the Light canvas agree from first paint through the running theme, including the [document head and browser theme metadata](../../frontend/index.html). Keep the four approved Light neutral values in their assigned roles.
3. Prove the existing sign in, report navigation and match statistics save and reopen journey. Use the approved breadcrumb, theme menu, link and action states, and the bounded pinned identity columns in the player and goalkeeper grids. Retain the existing controls and current data sources. Roll the same shared treatment through the remaining consumers against AC-6 through AC-10.
4. Carry AC-1 through AC-10 into `/check verify application foundation` after the build. Record both themes, real saved values and locked report behavior, on screen focus and exact contrast measurements, and genuine zoom, pointer and reduced motion observations. Keep the existing spec 0003 configuration and evidence.
