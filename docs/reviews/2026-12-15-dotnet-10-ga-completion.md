# .NET 10 LTS upgrade, GA completion, 2026-12-15

Feature 23 has completed documentation and sync using the [approved independent review](2026-12-15-chore-dotnet-10-upgrade.md), the [original migration evidence](2026-12-13-dotnet-10-upgrade-build.md), the [statistics audit addendum](2026-12-14-statistics-audit-snapshot-fix.md) and the [focused review fixes](2026-12-15-dotnet-review-fixes.md). No completed migration or runtime campaign was repeated for closure.

## Documentation and sync

The [changelog](../../CHANGELOG.md) covers the runtime upgrade and the focused fixes. The [Windows guide](../development/dotnet-upgrade.md) covers setup, servicing, migration skills, build and launcher commands, published runtime selection, recovery and acceptance evidence. README links to that guide.

Root and backend guidance now name .NET 10 and the local EF command. The Feature 23 documentation box is complete, its scope heading and index row are `done`, and only spec 0005's Status line changed to `Accepted`. A compatibility anchor preserves existing specification links. No acceptance criterion was rewritten. The remote freshness check succeeded with zero commits behind `origin/main`.

Feature 9 and Feature 11 remain `in-progress`. Their scope file is unchanged in this closure. The completed Feature 11 statistics snapshot fix satisfies the AC-4 audit data oracle; wider statistics and audit history coverage is still open. AC-5 retains the original browser and security evidence. Production operations remain with Feature 19.

## Final local gates

| Gate | Result |
| --- | --- |
| Backend solution and explicit helper build | PASS, zero warnings and errors, no restore |
| Backend whitespace | PASS, verification only |
| Backend xUnit | PASS, 114 unit, 137 integration, two expected PostgreSQL opt in skips |
| Focused tooling regressions | PASS, three tests including six SDK cases |
| Frontend build, lint and formatting | PASS |
| Vitest | PASS, 53 tests in 16 files |
| Gitleaks proposed commit scan | PASS, no unreviewed finding after 18 verified artifact digest fingerprints |
| Whitespace, documentation links and preservation | PASS, staged candidate whitespace, 103 links and anchors, preserved evidence |

[Commands, exit codes and timings](evidence/2026-12-15-dotnet-10-ga-completion/quality-gates.json) retain the executed gates. The VSTest temporary artifact fallback notice remains informational. Database tests, browser journeys, SDK servicing, .NET 9 migration, skill installation and recovery use the existing evidence, not another campaign.

The original evidence files and indexes are unchanged. The focused review evidence is unchanged too. The specification changed only its lifecycle status. [Preservation](evidence/2026-12-15-dotnet-10-ga-completion/preservation.json)

## Commit handoff

The [exact staging paths](evidence/2026-12-15-dotnet-10-ga-completion/staging-paths.txt) enumerate the complete proposed change. They exclude ignored logs, private receipts, credentials, archives, local SDKs and published binaries. The original indexes intentionally include local captures that are classified by their companion inventories. No actual staging, commit, push or hosted CI was performed.

Recommended Conventional Commit subject:

```text
chore: upgrade backend to .NET 10 LTS
```

## Final candidate evidence

The [Gitleaks result](evidence/2026-12-15-dotnet-10-ga-completion/gitleaks.json) records the scanner version and initial findings. Each of the 18 matches is a SHA256 digest that was checked against its actual preserved artifact. Only those exact fingerprints are excluded through a temporary ignore file. The repository scanner policy is unchanged. Earlier history and synthetic scanner control evidence is retained without repeating it.

The [candidate validation](evidence/2026-12-15-dotnet-10-ga-completion/validation.json) records links, staged whitespace and preservation. Exact Git whitespace exceptions retain the captured schema, regression output and intentional Markdown line breaks in the approved review. The evidence bytes remain intact.

## Readiness

Ready for your commit using the 141 exact paths in the staging manifest. Gitleaks 8.30.1 completed with exit 0 after the documented exact artifact digest exclusions. The real staging index stayed unchanged.

The completed `/sync` reconciled root and backend runtime guidance, the Feature 23 documentation checkbox and done statuses, and the spec 0005 Accepted status. No tool discovery was needed because the migration skills were already installed and the runtime upgrade added no other significant tool. Feature 9 and Feature 11 remain in progress. Their scope file and all 78 captured preservation entries are unchanged, with the spec status change separately verified against its original bytes.

You can stage the proposed paths from the repository root when you choose:

```powershell
git add --pathspec-from-file=docs/reviews/evidence/2026-12-15-dotnet-10-ga-completion/staging-paths.txt
```
