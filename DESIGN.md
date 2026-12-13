---
version: alpha
name: FK Velež Mostar Player Performance
description: Design tokens and interface guidance for the FK Velež staff application.
colors:
  primary: "#D3132C"
  primary-foreground: "#FFFFFF"
  primary-hover: "#B00D22"
  primary-active: "#930018"
  club-gold: "#FBBF24"
  light:
    background: "#EEF1F5"
    foreground: "#0F172A"
    card: "#FFFFFF"
    card-foreground: "{colors.light.foreground}"
    popover: "{colors.light.card}"
    popover-foreground: "{colors.light.foreground}"
    muted: "#F2F5F9"
    muted-foreground: "#475569"
    secondary: "#E2E8F2"
    secondary-foreground: "{colors.light.foreground}"
    secondary-hover: "#DBE4F0"
    secondary-active: "#CBD8E8"
    accent: "#E4EAF3"
    accent-foreground: "{colors.light.foreground}"
    input-surface: "#F6F8FB"
    link: "#9F1239"
    link-hover: "#881337"
    destructive: "#991B1B"
    destructive-surface: "#FEE2E2"
    destructive-hover: "#FECACA"
    destructive-active: "#FEB7B7"
    success: "#DCEFE9"
    success-foreground: "#195746"
    warning: "#F8E8BE"
    warning-foreground: "#6A470E"
    info: "#E0E9F8"
    info-foreground: "#304E78"
    chart-1: "#B00D22"
    chart-2: "#925400"
    chart-3: "#0F766E"
    chart-4: "#0369A1"
    chart-5: "#6D28D9"
    sidebar: "#E9EDF4"
    sidebar-foreground: "{colors.light.foreground}"
    sidebar-primary: "{colors.primary}"
    sidebar-primary-foreground: "{colors.primary-foreground}"
    sidebar-accent: "{colors.light.accent}"
    sidebar-accent-foreground: "{colors.light.foreground}"
    surface: "{colors.light.background}"
    surface-foreground: "{colors.light.foreground}"
    overlay: "#0F172A80"
    input-hover: "#ECF1F8"
    overlay-input: "{colors.light.input-surface}"
    overlay-choice: "{colors.light.secondary}"
    overlay-choice-hover: "{colors.light.secondary-hover}"
    overlay-choice-active: "{colors.light.secondary-active}"
    score-surface: "{colors.light.secondary}"
    score-hover: "{colors.light.secondary-hover}"
    tab-selected: "#78869B"
    tab-selected-foreground: "{colors.light.foreground}"
  dark:
    background: "#0B1326"
    foreground: "#F1F5F9"
    card: "#1D2840"
    card-foreground: "{colors.dark.foreground}"
    popover: "#27354D"
    popover-foreground: "{colors.dark.foreground}"
    muted: "#141F32"
    muted-foreground: "#94A3B8"
    secondary: "#26344E"
    secondary-foreground: "{colors.dark.foreground}"
    secondary-hover: "#2D3B54"
    secondary-active: "#344460"
    accent: "#28354D"
    accent-foreground: "{colors.dark.foreground}"
    input-surface: "#131D31"
    link: "#FECDD3"
    link-hover: "#FFE4E6"
    destructive: "#FDA4AF"
    destructive-surface: "#4C0519"
    destructive-hover: "#681228"
    destructive-active: "#7C1C35"
    success: "#203B35"
    success-foreground: "#8EDEC3"
    warning: "#46331D"
    warning-foreground: "#FFD478"
    info: "#22314E"
    info-foreground: "#BBD0F1"
    chart-1: "#FB7185"
    chart-2: "{colors.club-gold}"
    chart-3: "#5EEAD4"
    chart-4: "#93C5FD"
    chart-5: "#C4B5FD"
    sidebar: "#10192D"
    sidebar-foreground: "{colors.dark.foreground}"
    sidebar-primary: "{colors.primary}"
    sidebar-primary-foreground: "{colors.primary-foreground}"
    sidebar-accent: "{colors.dark.accent}"
    sidebar-accent-foreground: "{colors.dark.foreground}"
    surface: "{colors.dark.background}"
    surface-foreground: "{colors.dark.foreground}"
    overlay: "#020617B3"
    input-hover: "#1F2B42"
    overlay-input: "{colors.dark.background}"
    overlay-choice: "{colors.dark.overlay-input}"
    overlay-choice-hover: "{colors.dark.input-hover}"
    overlay-choice-active: "{colors.dark.input-surface}"
    score-surface: "{colors.dark.secondary}"
    score-hover: "{colors.dark.secondary-hover}"
    tab-selected: "#6F7F97"
    tab-selected-foreground: "{colors.dark.background}"
typography:
  page-title:
    fontFamily: Oswald
    fontSize: 2.25rem
    lineHeight: 1.25
  match-score:
    fontFamily: Oswald
    fontSize: 2.25rem
    fontWeight: 500
    lineHeight: 1
  panel-title:
    fontFamily: Fira Sans
    fontSize: 1.125rem
    fontWeight: 600
    lineHeight: 1.625rem
  control:
    fontFamily: Fira Sans
    fontSize: 0.875rem
    lineHeight: 1.25rem
  metadata:
    fontFamily: Fira Sans
    fontSize: 0.75rem
    lineHeight: 1rem
  reading:
    fontFamily: Fira Sans
    fontSize: 1rem
    lineHeight: 1.5rem
rounded:
  control: 8px
  panel: 12px
spacing:
  icon-gap: 8px
  compact-padding: 12px
  button-padding: 16px
  panel-padding-mobile: 20px
  panel-padding: 24px
  section-gap-max: 32px
  control-compact: 32px
  control-standard: 40px
  control-touch: 44px
components:
  match-score-club-digit:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    typography: "{typography.match-score}"
    rounded: "{rounded.control}"
  goals-comparison-club:
    backgroundColor: "{colors.primary}"
  goals-comparison-light:
    backgroundColor: "{colors.light.muted}"
    textColor: "{colors.light.foreground}"
  goals-comparison-dark:
    backgroundColor: "{colors.dark.muted}"
    textColor: "{colors.dark.foreground}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    typography: "{typography.control}"
    rounded: "{rounded.control}"
    padding: "{spacing.button-padding}"
    height: "{spacing.control-standard}"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.primary-foreground}"
  button-primary-pressed:
    backgroundColor: "{colors.primary-active}"
    textColor: "{colors.primary-foreground}"
  button-secondary-light:
    backgroundColor: "{colors.light.secondary}"
    textColor: "{colors.light.secondary-foreground}"
    rounded: "{rounded.control}"
    height: "{spacing.control-standard}"
  choice-light:
    backgroundColor: "{colors.light.secondary}"
    textColor: "{colors.light.foreground}"
    rounded: "{rounded.control}"
    height: "{spacing.control-standard}"
  choice-hover-light:
    backgroundColor: "{colors.light.secondary-hover}"
    textColor: "{colors.light.foreground}"
  choice-pressed-light:
    backgroundColor: "{colors.light.secondary-active}"
    textColor: "{colors.light.foreground}"
  text-input-light:
    backgroundColor: "{colors.light.input-surface}"
    textColor: "{colors.light.foreground}"
    rounded: "{rounded.control}"
    height: "{spacing.control-standard}"
  text-input-hover-light:
    backgroundColor: "{colors.light.input-hover}"
    textColor: "{colors.light.foreground}"
  tabs-filled-selected-light:
    backgroundColor: "{colors.light.tab-selected}"
    textColor: "{colors.light.tab-selected-foreground}"
  overlay-input-light:
    backgroundColor: "{colors.light.overlay-input}"
    textColor: "{colors.light.foreground}"
  overlay-choice-light:
    backgroundColor: "{colors.light.overlay-choice}"
    textColor: "{colors.light.foreground}"
  overlay-choice-hover-light:
    backgroundColor: "{colors.light.overlay-choice-hover}"
    textColor: "{colors.light.foreground}"
  overlay-choice-active-light:
    backgroundColor: "{colors.light.overlay-choice-active}"
    textColor: "{colors.light.foreground}"
  match-score-light:
    backgroundColor: "{colors.light.score-surface}"
    textColor: "{colors.light.foreground}"
  match-score-hover-light:
    backgroundColor: "{colors.light.score-hover}"
    textColor: "{colors.light.foreground}"
  button-secondary-dark:
    backgroundColor: "{colors.dark.secondary}"
    textColor: "{colors.dark.secondary-foreground}"
    rounded: "{rounded.control}"
    height: "{spacing.control-standard}"
  choice-dark:
    backgroundColor: "{colors.dark.secondary}"
    textColor: "{colors.dark.foreground}"
    rounded: "{rounded.control}"
    height: "{spacing.control-standard}"
  choice-hover-dark:
    backgroundColor: "{colors.dark.secondary-hover}"
    textColor: "{colors.dark.foreground}"
  choice-pressed-dark:
    backgroundColor: "{colors.dark.secondary-active}"
    textColor: "{colors.dark.foreground}"
  text-input-dark:
    backgroundColor: "{colors.dark.input-surface}"
    textColor: "{colors.dark.foreground}"
    rounded: "{rounded.control}"
    height: "{spacing.control-standard}"
  text-input-hover-dark:
    backgroundColor: "{colors.dark.input-hover}"
    textColor: "{colors.dark.foreground}"
  tabs-filled-selected-dark:
    backgroundColor: "{colors.dark.tab-selected}"
    textColor: "{colors.dark.tab-selected-foreground}"
  overlay-input-dark:
    backgroundColor: "{colors.dark.overlay-input}"
    textColor: "{colors.dark.foreground}"
  overlay-choice-dark:
    backgroundColor: "{colors.dark.overlay-choice}"
    textColor: "{colors.dark.foreground}"
  overlay-choice-hover-dark:
    backgroundColor: "{colors.dark.overlay-choice-hover}"
    textColor: "{colors.dark.foreground}"
  overlay-choice-active-dark:
    backgroundColor: "{colors.dark.overlay-choice-active}"
    textColor: "{colors.dark.foreground}"
  match-score-dark:
    backgroundColor: "{colors.dark.score-surface}"
    textColor: "{colors.dark.foreground}"
  match-score-hover-dark:
    backgroundColor: "{colors.dark.score-hover}"
    textColor: "{colors.dark.foreground}"
  app-canvas-light:
    backgroundColor: "{colors.light.background}"
    textColor: "{colors.light.foreground}"
  auth-shell-light:
    backgroundColor: "{colors.light.surface}"
    textColor: "{colors.light.surface-foreground}"
  card-light:
    backgroundColor: "{colors.light.card}"
    textColor: "{colors.light.card-foreground}"
  popover-light:
    backgroundColor: "{colors.light.popover}"
    textColor: "{colors.light.popover-foreground}"
  skeleton-light:
    backgroundColor: "{colors.light.secondary}"
  tabs-track-light:
    backgroundColor: "{colors.light.muted}"
    textColor: "{colors.light.muted-foreground}"
  button-disabled-light:
    backgroundColor: "{colors.light.muted}"
    textColor: "{colors.light.muted-foreground}"
  button-ghost-hover-light:
    backgroundColor: "{colors.light.accent}"
    textColor: "{colors.light.accent-foreground}"
  button-destructive-light:
    backgroundColor: "{colors.light.destructive-surface}"
    textColor: "{colors.light.destructive}"
  button-destructive-hover-light:
    backgroundColor: "{colors.light.destructive-hover}"
    textColor: "{colors.light.destructive}"
  button-destructive-pressed-light:
    backgroundColor: "{colors.light.destructive-active}"
    textColor: "{colors.light.destructive}"
  card-status-success-light:
    backgroundColor: "{colors.light.success}"
    textColor: "{colors.light.success-foreground}"
  card-status-warning-light:
    backgroundColor: "{colors.light.warning}"
    textColor: "{colors.light.warning-foreground}"
  card-status-info-light:
    backgroundColor: "{colors.light.info}"
    textColor: "{colors.light.info-foreground}"
  text-link-light:
    textColor: "{colors.light.link}"
  text-link-hover-light:
    textColor: "{colors.light.link-hover}"
  sidebar-light:
    backgroundColor: "{colors.light.sidebar}"
    textColor: "{colors.light.sidebar-foreground}"
  sidebar-current-light:
    backgroundColor: "{colors.light.sidebar-primary}"
    textColor: "{colors.light.sidebar-primary-foreground}"
  sidebar-hover-light:
    backgroundColor: "{colors.light.sidebar-accent}"
    textColor: "{colors.light.sidebar-accent-foreground}"
  modal-overlay-light:
    backgroundColor: "{colors.light.overlay}"
  chart-series-1-light:
    backgroundColor: "{colors.light.chart-1}"
  chart-series-2-light:
    backgroundColor: "{colors.light.chart-2}"
  chart-series-3-light:
    backgroundColor: "{colors.light.chart-3}"
  chart-series-4-light:
    backgroundColor: "{colors.light.chart-4}"
  chart-series-5-light:
    backgroundColor: "{colors.light.chart-5}"
  app-canvas-dark:
    backgroundColor: "{colors.dark.background}"
    textColor: "{colors.dark.foreground}"
  auth-shell-dark:
    backgroundColor: "{colors.dark.surface}"
    textColor: "{colors.dark.surface-foreground}"
  card-dark:
    backgroundColor: "{colors.dark.card}"
    textColor: "{colors.dark.card-foreground}"
  popover-dark:
    backgroundColor: "{colors.dark.popover}"
    textColor: "{colors.dark.popover-foreground}"
  skeleton-dark:
    backgroundColor: "{colors.dark.secondary}"
  tabs-track-dark:
    backgroundColor: "{colors.dark.muted}"
    textColor: "{colors.dark.muted-foreground}"
  button-disabled-dark:
    backgroundColor: "{colors.dark.muted}"
    textColor: "{colors.dark.muted-foreground}"
  button-ghost-hover-dark:
    backgroundColor: "{colors.dark.accent}"
    textColor: "{colors.dark.accent-foreground}"
  button-destructive-dark:
    backgroundColor: "{colors.dark.destructive-surface}"
    textColor: "{colors.dark.destructive}"
  button-destructive-hover-dark:
    backgroundColor: "{colors.dark.destructive-hover}"
    textColor: "{colors.dark.destructive}"
  button-destructive-pressed-dark:
    backgroundColor: "{colors.dark.destructive-active}"
    textColor: "{colors.dark.destructive}"
  card-status-success-dark:
    backgroundColor: "{colors.dark.success}"
    textColor: "{colors.dark.success-foreground}"
  card-status-warning-dark:
    backgroundColor: "{colors.dark.warning}"
    textColor: "{colors.dark.warning-foreground}"
  card-status-info-dark:
    backgroundColor: "{colors.dark.info}"
    textColor: "{colors.dark.info-foreground}"
  text-link-dark:
    textColor: "{colors.dark.link}"
  text-link-hover-dark:
    textColor: "{colors.dark.link-hover}"
  sidebar-dark:
    backgroundColor: "{colors.dark.sidebar}"
    textColor: "{colors.dark.sidebar-foreground}"
  sidebar-current-dark:
    backgroundColor: "{colors.dark.sidebar-primary}"
    textColor: "{colors.dark.sidebar-primary-foreground}"
  sidebar-hover-dark:
    backgroundColor: "{colors.dark.sidebar-accent}"
    textColor: "{colors.dark.sidebar-accent-foreground}"
  modal-overlay-dark:
    backgroundColor: "{colors.dark.overlay}"
  chart-series-1-dark:
    backgroundColor: "{colors.dark.chart-1}"
  chart-series-2-dark:
    backgroundColor: "{colors.dark.chart-2}"
  chart-series-3-dark:
    backgroundColor: "{colors.dark.chart-3}"
  chart-series-4-dark:
    backgroundColor: "{colors.dark.chart-4}"
  chart-series-5-dark:
    backgroundColor: "{colors.dark.chart-5}"
---

## Overview

This standard governs current and future player performance screens within approved scope. The main staff tasks are reviewing match reports, comparing player performance and entering match statistics accurately. Work within the existing responsive shell and page layouts. Use the same visual and interaction rules for a thesis defense demonstration and for daily club use.

Use [Sofascore](https://www.sofascore.com/) as an ongoing benchmark during design review. Compare a relevant workflow in Light and Dark for surface hierarchy, typography, controls, tabs, cards and the readability of statistics. Apply the useful interaction patterns through FK Velež typography, colors, crest and shared components.

## Colors

Use the FK Velež crest, club crimson and slate in both themes. Give the match score, report status and statistics the strongest visual emphasis. Use flat working surfaces, restrained separators and selective gold accents. Light uses cool slate, white working surfaces and dark slate text. Dark uses a deep navy canvas, raised slate work surfaces and a brighter overlay layer. Use crimson for the current destination, primary actions and progress. Keep gold for appropriate attention states and the established match comparison. Use the semantic roles below for staff screens.

### Semantic token matrix

The YAML token groups above define the Light and Dark fills, text and component roles. Shared brand crimson and gold sit in the top level color group. Tailwind v4 exposes roles from the shared stylesheet. Theme changes resolve the same roles for native controls and portaled surfaces. `@frontend/src/index.css`

CSS roles for visible strokes, focus, and compatibility aliases follow. A role name in a value cell is an alias in the same theme. The supported component token properties describe fills and text. The state rules below govern these CSS roles.

| CSS role | Light | Dark |
| --- | --- | --- |
| `border` | `#DCE3EE` | `#323C52` |
| `input` | `#78869B` | `#6F7F97` |
| `primary-border` | `primary` | `#FB7185` |
| `ring` | `#334155` | `#F1F5F9` |
| `ring-on-primary` | `primary-foreground` | `primary-foreground` |
| `destructive-foreground` | `#FFFFFF` | `#4C0519` |
| `sidebar-border` | `border` | `border` |
| `sidebar-ring` | `ring` | `ring` |
| `surface-muted` | `muted` | `muted` |
| `surface-elevated` | `card` | `card` |
| `tab-selected-focus` | `foreground` | `ring` |
| `shadow-app-lg` | `shadow-app-md` | `shadow-app-md` |
| `shadow-app-xl` | `shadow-app-md` | `shadow-app-md` |
| `shadow-app-2xl` | `shadow-app-md` | `shadow-app-md` |

- Use {colors.primary} and {colors.primary-foreground} for the filled main action. Keep the crimson fill continuous at rest, on hover and when pressed. Reserve the `primary-border` role for compact state marks that need a visible edge, such as a checked checkbox.
- Give selects and date triggers a slate fill, a visible disclosure icon and a readable value. Use the secondary hover and pressed roles for feedback. Keep the accessible label, visible invalid boundary and a visible control boundary in forced colors. Text inputs, textareas and Input Group keep a distinct input boundary and the input surface and hover roles. In dialogs and popovers, use the overlay input and overlay choice roles. In Dark they share the navy canvas tone inside the raised popover surface. Align text, select, date and time controls with the same control height and radius.
- Give dashboard and match detail scores the same slate score surface. Set the FK Velež tally on one filled crimson tile with white type and give the opposing tally ordinary foreground type. Use the score hover role when the panel is a link. Use club crimson for the Velež goals series on a muted plot surface with at least 3:1 mark contrast. Keep gold for the labeled, hatched opponent series and the existing attention roles. A filled active tab uses one slate selection surface with a semibold dark label. The fill has at least 3:1 contrast with the tab track. Use `tab-selected-focus` for its inset outline. A line tab uses the neutral ring color for its selection marker and semibold foreground text.
- Primary and secondary actions use their own hover and pressed colors. Outline and ghost actions use `accent` on hover and `secondary-hover` when pressed. Selected or expanded neutral items use `accent` and retain their existing state cue. Disabled controls use `muted` and `muted-foreground` with disabled semantics.
- Use `destructive` for inline error text on the surrounding form surface and for invalid borders. Use the shared destructive Alert with `destructive` text and icon on `destructive-surface` for a form failure. Tinted destructive actions use the approved surface, hover and active roles. Status text and icons use the matching status foreground. Use series colors for marks on chart surfaces, with ordinary foreground for axis text and labels and muted foreground for secondary labels. Series and states retain a cue beyond color.
- Use the theme ring for inset focus on neutral or tinted surfaces. Use the on-primary ring over crimson and the destructive foreground over a solid destructive fill. Decorative dividers use the border role.

## Typography

Use Oswald for page titles, the recent matches panel title and prominent match scores. Use 24 CSS px for the featured score at narrow widths and 36 CSS px from the small breakpoint. Use Fira Sans in sentence case for semantic section headings, navigation, controls, labels and data. Use 18/26 CSS px with semibold weight for panel headings, 14/20 CSS px for routine UI and key status labels, 12/16 CSS px for secondary metadata and 16/24 CSS px for longer reading. Right align comparable numeric values and render tabular figures. Keep the font and number treatment readable with Bosnian Latin text and at increased zoom.

## Layout

Use 24 CSS px padding for ordinary desktop panels and 20 CSS px on mobile. Allow 24 to 32 CSS px between major sections and 8 to 12 CSS px between related elements. Reserve 32 CSS px controls for repeated statistics entry and its row tools.

Shared Dialog uses 16 CSS px inner gutters below `sm` and 20 CSS px from `sm` to leave room for fields and wrapping actions. Its compact title uses 18 CSS px with a 1.375 line height. Auth card header and body use 20 CSS px horizontal padding below `sm` and 28 CSS px from `sm` to give the aligned single column room within its own card. Ordinary Card and ContentSection headings share the 18/26 scale. These exceptions apply to the named components and remain subject to reflow, text spacing, zoom and touch checks.

Apply touch sizing below the existing Tailwind `lg` shell breakpoint (64 rem, 1024 CSS px at the default initial font size) **or** whenever `any-pointer: coarse` matches. Touch sizing takes precedence over standard and compact minimum target dimensions. Standalone controls, including icon actions, have distinct actual target areas of at least 44 by 44 CSS px. Related checkbox and radio labels can share the target. Inline links in prose follow the applicable WCAG target size rule.

Preserve table semantics, player and metric context, numeric input hints and existing reading and tab order. Allow wider grids to scroll in their own region while the page reflows. Let rows grow for touch controls, long names, and inline errors. Preserve the existing chart text descriptions and equivalent tables or lists. Pair status and chart color with labels, icons, or other discernible cues where needed to convey meaning.

Pin the existing first identity column at the inline start of each player and goalkeeper statistics scroll region in edit and read only views. Use a column heading above semantic row headers that retain appearance name, minutes and completeness. Give the pinned cells an opaque semantic row surface. Their actual border box is at most the smaller of 12 rem and 44% of the scrollport and may be narrower to reserve room for the widest metric control and its focus outline. Wrap long identities and, where necessary, allow a wide metric trigger to grow vertically while fitting the available inline space. Keyboard scrolling keeps the focused control and its entire outline clear of the pinned layer. Keep the existing order of rows, metrics and focusable controls.

## Elevation & Depth

Use the canvas for headers and simple toolbars. Group work with surface changes, spacing and alignment. Use one card surface per working section. Let the auth card fill and spacing group its header and body without a perimeter or header rule. Use the existing decorative `border` role for separators that aid scanning, such as useful table row divisions. Preserve meaningful control edges, chart guides, invalid cues and boundaries in forced colors. Group related report counts on a shared muted surface when it aids scanning.

Use existing shadow roles sparingly to separate menus. Anchored popovers use a smaller soft shadow than Dialog. Use the overlay scrim and a dedicated soft shadow for Dialog. Give ordinary cards hierarchy through fill and spacing. Use a muted tonal footer with no separator, and let actions wrap in reading and focus order.

## Shapes

Use minimum heights of 40 CSS px for standard single line buttons, inputs and select triggers and 32 CSS px for explicit compact controls in repeated desktop statistics entry and its row tools. Standard and compact text buttons use 16 and 12 CSS px horizontal padding respectively and an 8 CSS px icon gap. Let labels wrap and grow with enlarged text, and let textareas grow with content. Controls have an 8 CSS px radius. Cards and dialog panels have a 12 CSS px radius.

At default text size, align neighboring single line fields of the same size by measuring their complete painted outer border boxes, including the shared Input Group edge. Use the 40, 32 or touch 44 CSS px baseline for the whole box. The boundary stays within that geometry. Every independently operable target still meets the touch minimum with no overlap, and focus and invalid states leave the box dimensions stable.

## Motion & Micro-interaction

Where motion helps communicate a state change, use short transitions of about 120 to 180 ms for color, opacity or a small transform. Maintain stability in form layout, focus and scroll. Respect reduced motion and preserve visible feedback when transitions are suppressed.

### Theme behavior

- Use the existing authentication shell and staff menu, including the mobile navigation, to expose a labeled single choice control. The visible label is `Tema` and the options are `Svijetla`, `Tamna`, and `Sistemska`. The current choice is conveyed in text or by the choice state exposed to assistive technology. Preserve native keyboard operation. After dismissal, focus returns to the opener that remains visible, including the mobile navigation trigger if the sheet closes. Applying a mode keeps the route, mounted edit session and page and grid scroll positions.
- Store the requested mode under `player-performance.theme` in `localStorage` as `light`, `dark`, or `system`. The current tab applies its own selection immediately. Other open tabs read the latest saved mode on reload and keep their current selection until then. Persistence is per origin and browser profile, across sign in and sign out. Missing, invalid or unreadable values resolve to Light. If a write fails, keep the new choice in memory for the lifetime of the current document. System resolves against `prefers-color-scheme: dark`, uses Light if the preference cannot be read, and reacts to OS changes while selected. Explicit Light and Dark ignore OS changes.
- Resolve and apply the mode synchronously in the document head before the document canvas can paint, including when the application bundle is delayed. The startup path and the running app use identical preference and fallback rules. Initialize app state from the boot result. Set the root `.dark` class only for resolved Dark, set the matching `color-scheme`, and paint the document canvas with the resolved background before the app bundle runs. Native controls, menus, dialogs, charts and toasts use that same resolved theme, including portaled content. Apply the resolved theme in one frame. Keep short interaction transitions for hover, pressed and selection changes.

## Voice & Content Strategy

Use Bosnian Latin text and sentence case for navigation, headings, labels and actions. Display kickoff times in local 24-hour HH:mm format and keep the submitted timestamp conversion. Use Bosnian calendar names and a Monday-first week. Name icon actions and keep visible text for the primary action. Express report status in words and preserve readable metadata at narrow widths.

Lead the dashboard with the first played result in its existing ordered recent matches data. Show the opponent, date, score and report status from that result with the current team and season. Omit an absent report status and use the existing empty state when no played result is available. The lead result and previous rows together represent each match once. Preserve the chart and the equivalent results. Give the dashboard lead and match detail the same semantic score surface and score type. On match detail, keep the score beside the team names and report context on narrow screens. Let long names and metadata wrap. Use directional arrows for internal links and an external destination icon for external links.

## Components

Use the shared Base Nova registry configuration. The component implementations and semantic variants live in `@frontend/src/components/ui/button.tsx`, `@frontend/src/components/ui/select.tsx`, `@frontend/src/components/common/date-picker.tsx`, `@frontend/src/components/ui/tabs.tsx`, `@frontend/src/components/ui/dialog.tsx`, `@frontend/src/components/common/time-input.tsx` and `@frontend/src/components/common/match-score.tsx`.

- Use solid `sidebar-primary` and `sidebar-primary-foreground` with semibold text and `aria-current` for the current route. The filled shape is the current route cue. Use `sidebar-accent` for ordinary hover and the shared inset focus outline on the crimson fill. Retain the existing protected shell, Sheet, permission filters and focus return.
- Use one shadcn Breadcrumb before the heading on match detail, player detail and Settings child pages. Give the landmark the Bosnian name `Putanja stranice`. Compose real ancestor destinations with router links. Use a plain current leaf with `aria-current="page"` and no link semantics or tab stop. Match detail always has `Utakmice` as its parent, including when opened from Reports. Player detail has `Igrači` as its parent. Settings uses plain `Postavke` as its section label and the current settings navigation label as the leaf. Use the authorized loaded match or player name in detail trails. Show the complete trail with its Dashboard root at `md` and above. Below `md`, keep the nearest parent and the current leaf visible, omit the Dashboard root and allow long names to wrap. Where a deeper real hierarchy needs it, compose Breadcrumb Ellipsis in a named ghost Dropdown Menu trigger for collapsed intermediate destinations. Tabs, filters, dialogs and query strings do not create hierarchy levels.
- Keep Select on the auth shell and Dropdown Menu Radio Group in the staff menu for appearance. Use the Sun, Moon and Monitor icons with their current Bosnian labels and one checked choice. The icon reflects the requested mode, including System. Use one separator between theme options and logout. Give icon actions accessible names and use visible text for primary actions. Keep existing keyboard order and permissions.
- Prefer the official shadcn Base UI components under the existing Base Nova configuration. Reuse Field and Label for persistent filter and form labels, Select for existing choices, and Popover and Calendar for the current date pickers. Keep the original filter state and validation. Let filter controls wrap with their labels and leave room for active values and quiet reset actions. Group related Dropdown Menu items, and use spacing, an accent on the active item and a check beside a selected choice as appropriate. Reuse Badge with explicit status text, Tabs with a filled selection or a line marker according to its variant, and Table with aligned data and the existing scroll region. Use readable chart axes, a compact goals chart with bounded bar width, a visible legend and equivalent data. Use shadcn Skeleton for the shape of initial content. Preserve settled data during a background refresh of the same view. Use shared Empty and Alert compositions for feedback. Keep the existing Dialog behavior for active flows. Use a shared Input Group, clock action and two labeled Base UI Selects in a Popover for 24-hour time selection. Keep direct time entry and associate its validation message. The shared score composition uses the existing data on both match surfaces. Add missing components through the shadcn CLI after reviewing the registry diff.
- Use shadcn Pagination for existing paged views. Enabled URL owned controls use real destinations that retain other query keys and the caller’s existing history policy. Callback owned controls use buttons. An unavailable action at the first or last page has no navigable destination. Keep visible page information and the current page size, filters and focus behavior.
- Compose password fields with the official Base UI Input Group, Input Group Input, and an inline end addon containing a ghost Input Group Button. The group owns the resting and invalid edge and shows the single text entry focus cue while the input has keyboard focus. Keyboard focus on the visibility action gives that action one inset outline and restores the group edge to its resting or invalid state. Retain the localized name, pressed state, autofill attributes and error associations. Size the visibility button to at least 44 × 44 px when touch sizing applies.
- Use the shared Field family. Append a visible asterisk to each label for a field the current form rules require. Show `* Obavezna polja` once before the fields in each form or dialog with required fields. Optional labels are unmarked. Keep the marker out of the accessible name when the control exposes its required state through native `required` or supported `aria-required`. If a trigger has a role that cannot express required state, associate localized required text as a description. Keep existing custom validation and payload rules.
- Give every field a programmatic label and explicitly reference its helper and currently displayed error by stable IDs. Expose the invalid state on the relevant control. Render inline validation as lightweight shared FieldError text without a separate panel. For form failures use the shared Alert, retain safe localized copy and preserve summary focus and announcement. Keep existing first invalid focus and ensure the field messages remain available when a summary appears.
- Use the shared Button variants. Use secondary for a filled supporting action and ghost for refresh, disclosure, row menus or cancel. Reserve outline for a control that needs its edge to be identified. Use destructive for an action with a harmful consequence and link for readable text actions. Keep distinct hover, expanded and pressed states and preserve native link semantics.
- Underline links in running prose and any other context where text would otherwise be identified by color alone. In navigation, table links and standalone actions, let a clearly identified navigation group, a dedicated action cell or a visible action icon supply a persistent cue. Let these links rest without an underline and show a hover cue, such as an underline or an accent fill, and the shared keyboard focus outline. Keep link semantics and use the contextual link or foreground roles in both themes.

## Do's and Don'ts

Use one visible keyboard focus indicator at a time. For text entry, including textareas and Input Group, a change to the existing 1 CSS px boundary using `ring` may carry focus when the shared variant passes the evidence rule below. The boundary keeps its resting dimensions and serves as the only focus cue. If that treatment falls short, use the shared 2 CSS px outline and keep the resting edge. An invalid field keeps its destructive edge and uses the outline for focus.

For buttons, links, choice and date triggers and other controls without an eligible text entry boundary, use the 2 CSS px `:focus-visible` outline with `ring` and a 2 CSS px outward offset. Use a 2 CSS px inset outline with `outline-offset: -2px` where the outline would clip, on compound field actions, and on filled selections that use inset focus. Check it against the actual fill. Use `ring-on-primary` over crimson, `tab-selected-focus` on filled selected tabs and `destructive-foreground` over solid destructive fills. In forced colors use a system `Highlight` outline. Preserve distinct selection and keyboard active option cues supplied by the composite component. Keep the full indicator visible at sticky and scrolling edges. Use an outline without a focus shadow or an additional focus driven border change.

Use WCAG 2.2 AA focus visibility and non text contrast as the baseline. Before choosing a 1 CSS px boundary for a shared variant, compare resting and keyboard focused states at the same size in Light and Dark on every supported form and overlay fill. Record the adjacent surface ratios, a clear visible state change, stable geometry and full indicator visibility. A missing or failed check uses the 2 CSS px outline. WCAG Focus Appearance is a separate AAA measure of indicator area and contrast between the same pixels before and after focus. Report those measurements separately if assessed. [Focus Visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html) · [Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) · [Focus Appearance](https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html)

For normal text use a minimum contrast ratio of 4.5:1. For boundaries and state cues required to identify a control, and for meaningful chart marks, use at least 3:1 against adjacent colors. Check the colors on the rendered surface with the relevant state applied.

For an existing rollout or future screen, review the shared components and their rendered states in both themes. Record any screen specific exception with the owning feature, reason and affected acceptance criterion. A required exception remains open until the criterion is met or the design is explicitly revised. Implementation ownership and verification are recorded in [spec 0004](docs/specs/0004-application-design-system-refinement.md).
