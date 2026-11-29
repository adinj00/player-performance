# UI/UX tooling

## Setup and discovery

The project keeps skills in [`.agents/skills/`](../.agents/skills/). Codex discovers skills there. Claude Code uses relative directory symlinks in [`.claude/skills/`](../.claude/skills/) and loads repository guidance through the existing `CLAUDE.md` imports. On Windows, check that Git uses `core.symlinks=true` for the checkout and that Windows Developer Mode or the account permits directory symlinks. Open a new session from the repository root if a newly installed skill is missing from the picker. Check for `ui-ux-pro-max` in the Codex skills picker and Claude Code slash command autocomplete.

**AC-04, Claude Code runtime discovery — NOT RUN (accepted deferral).** Claude Code is intentionally absent from this Windows workstation. The relative skill symlink and its target were verified. This deferral does not block Alpha closure. When Claude Code is available on a workstation, open a fresh session from the repository root and confirm `/ui-ux-pro-max` appears in autocomplete and loads.

From the repository root, run the targeted installer to restore the community-maintained UI/UX Pro Max skill from its pinned [Next Level Builder source](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/tree/968fb3156775cd86f2b2be8652fa25971b9ecacd). The installer uses Vercel Skills CLI 1.7.0 to write the existing version 1 lockfile format and creates the Claude Code link if absent. Git preserves the vendored skill's LF line endings for a stable lock hash on Windows. The [upstream MIT notice](../.agents/skills/ui-ux-pro-max.LICENSE) accompanies the vendored skill.

```powershell
.\install-official-agent-skills.ps1 -UiUxOnly
python --version
python -B -X utf8 .agents/skills/ui-ux-pro-max/scripts/search.py "keyboard navigation focus visible" --domain ux
python -B -X utf8 .agents/skills/ui-ux-pro-max/scripts/search.py "memoization rerenders stable props" --stack react
python -B -X utf8 .agents/skills/ui-ux-pro-max/scripts/search.py "time series trend" --domain chart
```

Use `python` or `py` on Windows. Search with generic terms and assess each result against the project authorities in [frontend/AGENTS.md](../frontend/AGENTS.md). The upstream skill describes generation and persistence options for greenfield work. Keep Player Performance research to local domain and stack searches unless the user approves a design system change.

Use an available Playwright CLI (`playwright-cli --version`) or a connected Playwright MCP for runtime checks. Run the app from the dedicated worktree with local test data and use a separate browser session. For component discovery and installation, use the existing shadcn skill, `frontend/components.json`, the installed primitives, and the frontend's shadcn CLI. Chrome DevTools MCP is optional for a future need such as performance traces or detailed network debugging.

## Audit existing UI

Start with a read only audit of the authorized area. Read current scope, relevant specifications, `DESIGN.md`, and the implemented components. JSMastery `/audit` inventories repository context and conventions. A UI/UX audit also needs direct evidence from the running interface.

Use Playwright to reproduce representative staff journeys and capture screenshots and interaction evidence at desktop and mobile sizes. For a comprehensive review, cover shared layouts and navigation, forms, tables, charts, profiles, match screens, dashboards, and manual statistics entry. Assess usability, accessibility, responsiveness, hierarchy, information density, component consistency, entry efficiency, and error handling. Follow the frontend guidance for selecting design and review skills. Include the documented dark stadium night versus light implementation drift in the assessment.

Record prioritized findings in `docs/reviews/`. For each finding, capture the route or journey, reproduction steps, viewport or state, evidence, impact, and the relevant authority. Identify defects, specification drift, design drift, usability problems, and optional improvements so each can be approved and routed appropriately.

## Fix or build approved UI

Use `/debug` for reproducible bugs, `/architect` for unresolved design decisions or substantial redesigns, and `/scope` when product boundaries change. For new screens, use research and visual direction within the approved design system, then use `/develop` with the governing specification and `DESIGN.md` to implement the approved work. Apply the same implementation and verification steps to approved improvements.

Use `/check verify` to prove the affected journeys and acceptance criteria with Playwright. Follow the feature's workflow depth and risk for `/test` regression coverage and `/check review` independent review. Use `/document` when a PR description or other change note is needed and `/sync` around merge to reconcile durable project context. The project default is Beta.
