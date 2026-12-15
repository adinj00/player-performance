# .NET 10 review fixes, 2026-12-15

All three major findings and the documentation finding in the [review](2026-12-15-chore-dotnet-10-upgrade.md) are resolved. The fixes cover checkout bytes, SDK selection and the missing guarded helper regression. Application code and published artifacts are unchanged by this follow up.

## Causes and fixes

| Finding | Cause | Smallest fix and proof |
| --- | --- | --- |
| Windows migration skill checkout | Git converted upstream LF bytes before the installer checked their exact hashes. | `.gitattributes` pins both migration skill trees to LF. The installer hash checks and upstream lock are unchanged. A fresh Windows Git index checkout, with `core.autocrlf=true`, `core.symlinks=true`, both trees and relative links already present, passed the documented `powershell.exe -NoProfile -File install-official-agent-skills.ps1 -MigrationOnly` command twice. Both runs preserved complete skill contents, relative links, lock entries and an unrelated skill. No commit was created for the fixture. [Results](evidence/2026-12-15-dotnet-review-fixes/installer-results.json) |
| SDK reuse | Scalar PowerShell `-match` returned a Boolean whose count was one even when false. The command exit code was also ignored. | `scripts/install-dotnet.ps1` captures an array and refuses a failed listing before matching. Six cases exercise the actual reuse branch: single older, single matching, older plus matching, multiple older, empty and matching output with a failed command. No SDK installation or download ran. |
| Guarded SQL output coverage | Typed Npgsql reads did not exercise the helper JSON writer. | `scripts/postgres_self_check.py` now asserts the literal DATE, TIME, UTC instant and null through `OwnedRun.check` and retains the parsed tuple in its evidence. The focused regression rejects each representation drift. The preserved .NET 8 binary and current .NET 10 binary also returned identical raw parsed tuples on one new owned scratch target, without normalization. Only SELECT literals ran, with no migrations or application write. That target was removed through its receipt. [Tuple and binary digests](evidence/2026-12-15-dotnet-review-fixes/helper-json-results.json) |
| Evidence navigation | Seven links referenced intentionally ignored local logs. | Both reports now link to portable summaries. Companion inventories distinguish the original 16 and five local captures from portable evidence, without changing either original index. Exact original report bytes are archived. [Migration inventory](evidence/2026-12-13-dotnet-10-upgrade/portable-inventory.json), [audit inventory](evidence/2026-12-14-statistics-audit-snapshot/portable-inventory.json) |

## Focused verification

`python -m unittest discover -s scripts/tests -p test_upgrade_tools.py -v` passed three tests in 5.419 seconds, including six SDK cases and four rejected helper tuple variants. The original reproduction failed on checkout byte conversion, false SDK reuse, ignored command failure and the missing helper assertion. [Failing reproduction](evidence/2026-12-15-dotnet-review-fixes/red.txt), [passing checks](evidence/2026-12-15-dotnet-review-fixes/green.txt)

The checkout regression runs the shared migration installer precheck without fetching. The two additional real `-MigrationOnly` invocations above verify the documented command with existing copies. This is evidence for the shared gate used by both installer modes, not a claim that unrelated full installation was rerun.

The helper comparison adds the missing AC-4 raw date and time observation. AC-4 statistics audit evidence remains owned by the [Feature 11 addendum](2026-12-14-statistics-audit-snapshot-fix.md#evidence-reconciliation). AC-5 retains its existing security and browser attribution. No acceptance criterion, specification status or scope checkbox was changed.

The preservation check confirms all 64 original evidence files (including both indexes) and both spec files are unchanged. Only the seven link destinations and a preservation note changed in the two reports. Their archived originals match the hashes captured before this work. [Preservation](evidence/2026-12-15-dotnet-review-fixes/preservation.json)

No completed migration, SDK servicing, .NET 9 checkpoint, browser, restore or recovery campaign was repeated. No development database reset, application rebuild, publish refresh, commit, push or hosted CI was needed for these tooling and documentation fixes.

Final affected checks passed: Git whitespace validation, LF attributes for both trees, Python syntax, all 49 active local report links, original evidence digests and the two companion inventories. [Verification details](evidence/2026-12-15-dotnet-review-fixes/verification.json)
