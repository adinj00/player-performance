# Frontend

## Overview

This area contains the React 19 and Vite staff application. It owns route composition, shared UI, feature modules, browser data access, and the FK Velež visual system.

## Key files

| File                     | Owns                                                                      |
| ------------------------ | ------------------------------------------------------------------------- |
| `package.json`           | Dependencies and frontend commands                                        |
| `src/app/app-routes.tsx` | Router composition, lazy route loading, and access boundaries             |
| `src/app/providers.tsx`  | Stable application providers and TanStack Query defaults                  |
| `src/index.css`          | Semantic design tokens, fonts, focus styles, and implemented theme values |
| `components.json`        | shadcn configuration and source aliases                                   |
| `vite.config.ts`         | Vite, React, Tailwind, and the `@/` alias                                 |
| `vitest.config.ts`       | Vitest and browser test setup                                             |

## Commands

Run these from `frontend/`.

```powershell
npm ci
npm run dev
npm run format
npm run format:check
npm run lint
npm run test
npm run build
```

## Conventions

- Keep application setup and routing in `src/app/`, route wrappers in `src/pages/`, feature code in `src/features/`, and genuinely shared code in `src/components/` or `src/lib/`.
- Use `@/` for source imports. Same folder relative imports are acceptable when clearer.
- Keep server state in TanStack Query. Use the existing Nuqs adapter only for URL search state that the documented ownership rules say should be shareable.
- Use React Hook Form with Zod for validated forms.
- Treat `src/components/ui/` as generated shadcn primitives. Add primitives with the CLI, then compose application behavior outside that folder.
- Use only semantic token utilities backed by `src/index.css`. Write visible product copy in Bosnian Latin with the correct characters.
- Keep protected route pages lazy loaded through `src/app/app-routes.tsx` unless the route is part of the initial authentication shell.
- Bind pending staff requests and cached data to the account and `sessionKey` using `src/lib/api/session-scope.ts`. A password change preserves that session. [Session contract](../docs/specs/0006-server-side-session-records.md)

## UI/UX design workflow

- Apply the root project authority order. Use `DESIGN.md`, the applicable specification, and established conventions to guide design. Report design drift and accessibility conflicts. Route unresolved design decisions through `/architect`.
- Use [ui-ux-pro-max](../.agents/skills/ui-ux-pro-max/SKILL.md) for usability, accessibility, responsive layouts, interaction patterns, design system research, and data visualization. Use [frontend-design](../.agents/skills/frontend-design/SKILL.md) for visual direction, typography, layout, and a distinctive sports interface. Combine them for initial planning, major redesigns, complex decisions, and comprehensive audits when beneficial. Use [web-design-guidelines](../.agents/skills/web-design-guidelines/SKILL.md) for supplementary quality and accessibility review.
- Keep UI/UX research advisory. Generating, persisting, replacing, or overriding the project design system or tokens requires explicit approval. Keep `DESIGN.md` as the design authority and avoid creating a competing `design-system/MASTER.md`.
- Reuse shared components, shadcn/ui primitives, existing interaction patterns, and Tailwind CSS v4 semantic tokens. Keep hierarchy, typography, spacing, navigation, and behavior consistent. Prioritize accessible interaction, readable statistics, and fast manual data entry. Avoid generic SaaS styling, unnecessary motion, visual clutter, and UI abstractions without a concrete use.
- Cover loading, empty, error, success, disabled, permission dependent, and responsive states as applicable. Use Playwright CLI or MCP during `/check verify` to exercise actual behavior at relevant desktop and mobile sizes. Check keyboard and focus behavior, accessibility, console errors, and layout. Record observed results against the acceptance criteria.
- Use the supplementary skills selectively within the JSMastery workflow. See the [UI/UX tooling guide](../docs/ui-ux-tooling.md) for setup and how to audit existing screens, act on findings, and build new screens.

## Gotchas

- `VITE_*` values are public browser configuration. Never put a secret in `frontend/.env.local` or a Vite variable.
- When a shadcn `Button` renders a React Router link or an anchor, preserve link semantics with the supported Base UI composition and `nativeButton={false}`.
- Route focus management should react to path changes. Search, filter, tab, and pagination updates must not steal focus.
- Charts need a text description and an equivalent bounded table or list. Workload charts must not combine incompatible comparison groups.
- [DESIGN.md](../DESIGN.md) is the design authority. Map its semantic roles in `src/index.css` and use them through the shared components. Native controls and notifications follow the resolved theme.
- Nuqs is installed and current Users filters use URL state. A future feature specification should name whether each new filter is local or shareable instead of treating every filter the same way.

_Drafted by /audit from the repo, worth a quick human pass. Edit freely: once a line stops matching this draft, later runs treat it as curated and will flag rather than overwrite it._
