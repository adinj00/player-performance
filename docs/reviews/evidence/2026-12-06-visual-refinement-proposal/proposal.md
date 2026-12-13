# Application design system visual refinement

**Status**: Proposed for review  
**Date**: 2026-12-06  
**Applies to**: Feature 1, Application foundation, as an amendment to [spec 0004](../../../specs/0004-application-design-system-refinement.md).

## Review the direction

Make the score the first thing staff notice on a match view. Put the report state and the next action close to it. Use surface changes and spacing to organize the rest of the work. The approved Light and Dark palette, theme rules and accessibility dimensions stay in force. [Current design standard](../../../../DESIGN.md)

| Preview | What to review |
| --- | --- |
| [Dashboard Light](dashboard-light.png) · [Dashboard Dark](dashboard-dark.png) | The latest fixture leads with its score. The filter bar sits on the canvas. Past results, the chart and the report workflow use surface changes and selective row dividers. The active sidebar row uses a quiet fill and a clear edge marker. |
| [Reports Light](reports-light.png) · [Staff menu Dark](staff-menu-dark.png) | Labeled filters, status badges and row actions share the same spacing and button hierarchy as the dashboard. The staff menu shows the three appearance choices and the selected mode. |
| [Mobile statistics Dark](statistics-mobile-dark.png) | The breadcrumb keeps the parent and current match visible on a narrow screen. The score, report state and draft status have clear places. The table keeps the editable field boundaries, right aligned figures and its own scroll region. |
| [Mobile sign in Light](sign-in-mobile-light.png) · [Mobile sign in Dark](sign-in-mobile-dark.png) | A single password field contains the visibility action. The form panel and spacing establish the hierarchy. |

The [HTML preview](preview.html) illustrates composition with synthetic match data. It is separate from the application. Playwright checked both dashboard and sign in themes, the report filters and table, the staff menu’s keyboard selection and Escape focus return, and the mobile editor. At 320 px a long Bosnian breadcrumb wrapped within the page and the parent link retained a 44 px target. Production uses the existing components and routes specified below.

## Findings from the current implementation

I reviewed the four supplied screenshots and the current component inventory. In Playwright I rendered the current Vite application, intercepted its API reads with synthetic session and match responses, and inspected sign in at 390 CSS px, the protected dashboard at 1440 CSS px in both themes, and the editable statistics grid at 390 CSS px. The browser audit exercised the frontend. The test fixture issued no database writes and provides no fresh evidence about live authentication or persistence.

| Finding | Classification and evidence |
| --- | --- |
| Independent password eye affordance | Implementation defect against the requested composition. The older sign in screenshot shows the eye outside the input. The current sign in and password change use a separate sibling button. Playwright measured a 44 px input and a separate 44 px button with its own 1 px resting border. Space still toggled the actual input type and keyboard focus drew a 2 px outline. The new standard should name the shared Input Group explicitly. [Sign in](../../../../frontend/src/features/auth/components/sign-in-page.tsx) · [Password change](../../../../frontend/src/features/auth/components/change-password-page.tsx) |
| Ordinary dashboard section titles use Oswald and lack heading semantics | Implementation defect. Playwright observed the recent matches section title as a `div` in 20 px Oswald in both themes. The current standard already limits the display face to page titles and prominent scores. The dashboard should expose actual ordered headings for its sections. [Shared Card](../../../../frontend/src/components/ui/card.tsx) · [Dashboard](../../../../frontend/src/pages/dashboard-page.tsx) |
| Report counts, recent results and filters carry nested visual boundaries | Implementation drift from the existing restraint guidance. Each report count has a decorative 1 px border even within a distinct card. The results list also places an outer border inside a bordered or ringed panel. The search and filter controls still need accessible boundaries. The amendment makes that distinction explicit. [Dashboard](../../../../frontend/src/pages/dashboard-page.tsx) |
| Refresh, account controls and other quiet actions look like fields | Underspecified variant policy with an implementation opportunity. Playwright measured a 1 px input color border on Refresh in both themes. The current standard permits outline buttons without explaining when to choose them. Name a consistent default and reserve outlines for an action that needs added discoverability. [Dashboard](../../../../frontend/src/pages/dashboard-page.tsx) · [Staff menu](../../../../frontend/src/features/auth/components/user-menu.tsx) |
| The active sidebar item is solid crimson and the Dark edge is pink | Approved behavior that requires a standards change. The live row matches the matrix and specific edge rule. The new selected treatment should be explicitly authorized. [Sidebar](../../../../frontend/src/components/layout/app-sidebar.tsx) · [Current standard](../../../../DESIGN.md) |
| The mobile editor shows many individually bordered fields | The live 44 px targets, 2 px focus cue and contained horizontal scroll are working. Keep these. Reduce the frames around the table, section heading and progress summary. Constrain explicit compact sizes to actual repeated desktop entry. Specify more space around ordinary staff workflows. [Statistics editor](../../../../frontend/src/features/matches/components/statistics-tab.tsx) |

The design review uses UI/UX Pro Max findings on contained table scrolling and unobscured focus, Frontend Design guidance on giving the football result primary emphasis, the shadcn component inventory and registry guidance, and Web Interface Guidelines checks on semantics, group focus, accessible names and error handling. [Web Interface Guidelines](https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md)

## Proposed wording for DESIGN.md

### Surfaces and borders

Use the canvas for page headers and light toolbars. Use one card surface for each meaningful working section. Inside it use spacing, aligned type and simple row separators. Group related report counts within one muted surface where the grouping helps scanning. Keep the contrast edge on text fields, selects, editable grid fields and any control whose shape is needed to recognize it. Reserve the outline button for a bordered alternative that must be found among surrounding controls. Refresh, mobile menu access, staff menu disclosure and cancel are quiet actions with a clear label or icon, an accent hover or expanded state and a pressed state. Use neutral secondary fill when a second action needs emphasis. Keep destructive semantics and the approved crimson primary button treatment.

### Type, spacing and match context

Use Oswald for page titles and prominent match scores. Use Fira Sans for panel headings, navigation, labels, feedback and data. Use 18/26 px at medium or semibold weight for panel headings, 14/20 px for ordinary UI and labels, 12/16 px for secondary metadata, and 16/24 px for explanatory copy. Headings use their semantic HTML level. Use 24 px padding for ordinary desktop panels and 20 px on mobile. Use 24 to 32 px between major work sections with 8 to 12 px between related elements. The existing 40 px standard, 32 px dense desktop minimum and 44 px touch minimum still apply. Reserve the 32 px variant for the repeated statistics fields and their row tools. Keep numbers aligned, keep existing table and chart semantics, and retain the approved chart series and their additional cues.

Use the first played result in the existing ordered recent matches response for the dashboard score strip. Source team and season from the current dashboard selection and source opponent, timing, score and report status from that result. Omit the report badge when the source status is absent and keep the existing empty state when there are no played results. Keep each result represented once in the visible match list, across the lead result and the previous result rows. The chart still uses the same data, dates, axes, legend and equivalent results. Group the match detail score, identity, date and available report context using the existing match and report data. Other dashboard sections and all current actions retain their data sources and access rules.

### Navigation and compound inputs

Use `sidebar-accent` with readable foreground text for the active route. Add a short 3 px marker using the existing `link` role, semibold text and `aria-current`. Retain the neutral keyboard outline and touch target. The palette values and theme logic stay fixed. Remove only the requirement to use the crimson fill and its edge for selected sidebar rows. The `primary-border` rule still governs crimson action controls.

Use official shadcn Base UI Input Group for password fields. The group owns the single 1 px resting boundary and carries the invalid edge when the input is invalid. Use `InputGroupInput` and an inline end `InputGroupAddon` with a ghost `InputGroupButton` and the Lucide visibility icon. The button has a localized accessible name, reflects its pressed state, and stays at least 44 × 44 px when touch sizing applies. Keyboard focus on the field draws one standard group outline. Keyboard focus on the eye draws one inset outline around the button. Preserve password manager attributes, paste support, field error associations and the current tab order. Verify any Base Nova registry generated border, focus ring or size defaults against these rules. [Official Base UI Input Group](https://ui.shadcn.com/docs/components/base/input-group)

The existing palette gives the neutral selected marker a computed contrast of 6.50:1 in Light and 9.05:1 in Dark against its selected fill. Input edges against their fills measure 6.31:1 and 6.52:1 respectively. These comparisons support the proposed roles. Verify the actual adjacent fills and combined states in the application. [WCAG non-text contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)

### Responsive breadcrumbs

Use the installed Base UI Breadcrumb family once near the top of a hierarchical page, before the page heading. Give the navigation the Bosnian name `Putanja stranice`. Compose a list of real ancestors with router links through `BreadcrumbLink` and the Base UI `render` prop. Use `BreadcrumbPage` for the current leaf. The leaf identifies the page with `aria-current="page"` and stays out of the tab order. Use decorative chevron separators and 14/20 px text.

At the existing `md` breakpoint show the full trail. Below it keep the nearest parent and the current leaf visible, omit the optional dashboard root and allow long names to wrap. Keep separators with the following item and preserve the approved touch target for ancestor links. If a trail contains multiple real intermediate ancestors that need to collapse, expose those destinations using the installed `BreadcrumbEllipsis` inside a named ghost Dropdown Menu trigger. The disclosure has a visible keyboard focus cue and returns focus to its trigger on dismissal. Keep a two item trail direct and avoid duplicate navigation landmarks. [Official Base UI Breadcrumb](https://ui.shadcn.com/docs/components/base/breadcrumb)

| Current hierarchy | Breadcrumb values and behavior |
| --- | --- |
| `/matches/:matchId` | Dashboard root, `Utakmice` at `/matches`, then the loaded team and opponent names. The statistics and audit tabs stay on that match route. Entry from the reports list uses the same hierarchy. Keep the existing route tab and back behavior. |
| `/players/:playerId` | Dashboard root, `Igrači` at `/players`, then the loaded player display name. Keep the existing loading, error and access checks. Render the name only from a successful authorized response. |
| Settings seasons, competitions, teams, venues and opponents | Dashboard root, `Postavke` as the section label, then the active entry from `settingsNavigation`. The settings index already redirects to Seasons. The section label remains plain text to avoid sending staff to an unrelated child. The existing tabs and mobile selector still choose the child, and the existing administrator gate still applies. |

Top level lists, auth screens, dialogs and overlays retain their current navigation. A tab, filter, search value or dialog does not add a breadcrumb level. UI Pro Max guidance on location and heading hierarchy informs the route map, and its reflow guidance informs wrapping and overflow choices.

## Component reuse and additions

The checkout has 27 shared UI primitive files and uses the `base-nova` shadcn preset. The repository already has Breadcrumb with Link, Page, Separator and Ellipsis. Only match detail currently composes the breadcrumb. The player detail success page starts at its heading and Settings uses tabs on desktop and Select on mobile. Matches, reports, players, media, availability, imports and audit have repeated local previous and next controls. [Component registry configuration](../../../../frontend/components.json) · [Player detail](../../../../frontend/src/features/players/players-page.tsx) · [Settings layout](../../../../frontend/src/features/settings/components.tsx) · [Audit pagination](../../../../frontend/src/features/audit/components.tsx)

### Add through the CLI after approval

| Official Base UI component | Where it earns its place |
| --- | --- |
| [Input Group](https://ui.shadcn.com/docs/components/base/input-group) | Sign in and first password change. Compose the existing visibility action inside the field. Adopt the installed Base Nova styles deliberately and keep the current form registration and submission. |
| [Pagination](https://ui.shadcn.com/docs/components/base/pagination) | Start with the existing match and report lists and use the same pattern for the other lists with previous and next. Use the shared navigation, list and items. Compose real links where the existing page state is URL owned and Buttons for existing callback driven paging. Preserve the source of page, page size, total, disabled state, history and focus. Keep the existing previous, current page readout and next pattern. |

Use the shadcn CLI in the frontend with the current configuration. Inspect the registry diff for `input-group` and `pagination` before adding either. Keep current dependency versions and review any registry dependency change before applying it. Alert Dialog and Sidebar are also absent. Alert Dialog is a fit for blocking confirmations, but the current discard and archive dialogs have existing dismissal and focus behavior. Keep Dialog for these flows within this pass. The protected shell already uses Sheet and Dropdown Menu and owns route filtering and scroll preservation. Keep that composition. [shadcn CLI](https://ui.shadcn.com/docs/cli) · [Alert Dialog](https://ui.shadcn.com/docs/components/base/alert-dialog) · [Sidebar](https://ui.shadcn.com/docs/components/base/sidebar)

### Apply the installed primitives

| Surface | Composition and interaction |
| --- | --- |
| Appearance and user controls | Keep the sign in Select and staff Dropdown Menu Radio Group, with Sun, Moon and Monitor icons, full Bosnian labels and one checked choice. Icons describe the requested mode even when System resolves to a different palette. Make the staff trigger quiet with its existing identity, role and disclosure cue. Separate appearance and sign out with the existing menu separator. Keep the selected mode, storage rules, focus return, Escape handling and the mounted statistics editor intact. |
| Navigation and actions | Keep router links and Sheet for navigation. Use ghost Buttons with purposeful icons and accessible names for menu, refresh and row actions. Keep a visible label for primary actions. Reuse Dropdown Menu for row actions, grouping existing choices and retaining destructive styling, keyboard navigation and permission checks. |
| Filters and forms | Compose Field, Field Group, Label, Input, Select and the existing Popover and Calendar date picker. Give filters persistent labels and group date ranges visually. Let the form wrap or stack before reducing target sizes. Use a quiet reset action for existing reset behavior. Keep current URL ownership, values, error associations and validation. |
| Status and section views | Use the approved Badge variants with explicit status text. Use readable 14/20 px labels when status is central to a decision. Reserve 12/16 px for short secondary metadata. Use Tabs for existing sections and the existing mobile Select where it already substitutes for a wide row of tabs. Keep the selected state independent of focus and maintain labels when they wrap. |
| Tables and charts | Compose Table inside the existing named scroll region for wide data. Use a single top level surface and horizontal dividers, with normal row rhythm outside dense entry. Preserve sortable header controls, row actions and numeric alignment. Keep Chart, Tooltip and Legend, using plain labels, the current palette and patterned opponent marks with an equivalent table or list. |
| Feedback and dialogs | Reuse Card, Alert, Dialog, Empty, Skeleton, Progress and Sonner for their existing states. Use one purposeful icon and text where the state needs prominence. Keep dialog titles and descriptions, focus return and existing cancellation behavior. |

Use Fira Sans for these controls and content clusters. Keep the Oswald display line and score distinct. Aim for comfortable vertical spacing and a clear focus and hover response before adding decoration. Follow the existing reduced motion preference. Frontend Design informs the score and report hierarchy, shadcn guidance informs the composition, and Web Interface Guidelines informs persistent labels, link semantics, keyboard focus and reachable controls.

## Proposed amendment to spec 0004

After approval, publish the wording above in `DESIGN.md` and add a focused visual milestone to spec 0004. Retain its existing AC-1 through AC-5 and add the following checks to the linked verification inventory. Keep Feature 1 ownership and the spec 0003 contract.

| Check | Acceptance evidence |
| --- | --- |
| Visual hierarchy | Compare both desktop themes for dashboard, matches and reports. The latest score leads where a played result exists. Review states, routine actions and headings remain identifiable. Nested decorative outlines are removed from the representative forms, results and report summaries. Field edges, meaningful status cues, charts and equivalent data remain legible. |
| Shared components and typography | Inventory the changed call sites for Card, Button, Breadcrumb, Input Group, Pagination, Tabs, Table, Sheet and Dropdown Menu. Confirm semantic panel headings use Fira Sans, page titles and prominent scores use Oswald, and standard and touch controls use the approved dimensions. Include match list filters, the report grid and one existing staff form. |
| Hierarchy and paging | Inspect all three breadcrumb page families at desktop and 320 px with a long Bosnian name. Verify one localized landmark, real ancestor destinations, a noninteractive current item, no clipped focus, and exactly one current leaf. For the existing report list and a callback driven list, verify previous and next, disabled extremes and current page; verify URL history and focus where state is URL owned. |
| Auth interaction | In both themes exercise sign in and first password change with resting, keyboard focused, invalid, disabled and pending fields. Verify visible error association, toggle name and state, preserved values and selection, autofill attributes, focus remaining on the toggle after activation, and exactly one visible focus cue at a time. |
| Protected interaction | Recheck active navigation with keyboard and forced colors. Compare 1440 px desktop, 390 px mobile, 320 px reflow, the prescribed text spacing, native 200% zoom and a wide hybrid pointer device. Confirm the statistics draft, validation, scroll, save and reopen path and a locked report in both themes. Preserve the chart axis, text description and equivalent data. |

## Build order after approval

1. Inspect the Input Group and Pagination registry changes using the existing Base Nova configuration. Apply the existing focus, sizing and semantic token rules to the adopted components.
2. Prove one existing staff journey from sign in through the dashboard, reports, match breadcrumb and real draft save and reopen. Extend the confirmed breadcrumb and component patterns to existing player and settings hierarchies, authenticated forms, table toolbars, dialogs and navigation using the current route and permission controls.
3. Run the two theme verification matrix on a disposable spec 0003 fixture. Record before and after screenshots at the same viewport sizes, actual accessibility measurements and behavior from the existing operator and reviewer roles. Reuse the current test and local quality gates.

**Tradeoff.** Keeping strong field boundaries means a dense editable grid will retain visible edges. That reflects which cells accept data. Flattening the surrounding panels and ordinary actions lets those edges signal where staff can type.
