# Review, chore/dotnet-10-upgrade, 2026-12-15

**Reviewed by**: GPT 6.3 Astra medium, independent session (implementation author unconfirmed)  
**Scope**: 105 files, branch vs main at `2bf1694`, including 24 tracked changes and 81 untracked files  
**Verdict**: Approve

## Summary

All seven projects target .NET 10, and the Feature 11 fix preserves the previous statistics in the published PostgreSQL write. The original verdict was **Changes requested**. The focused recheck on 2026-12-15 closes all three major findings and the minor finding.

## Focused recheck

I reviewed only the four original findings against the [fixes and focused verification](2026-12-15-dotnet-review-fixes.md). All eight indexed evidence hashes and all four recorded source hashes matched. I reused the recorded runs without repeating the migration or browser campaigns.

| Original finding | Current disposition |
| --- | --- |
| Windows checkout | **Resolved.** Git now preserves LF throughout both skill trees. [Two installer runs](evidence/2026-12-15-dotnet-review-fixes/installer-results.json) with existing copies, automatic CRLF conversion and symlinks enabled preserved the bytes, links and lock entries. |
| SDK reuse | **Resolved.** The installer captures an array and checks the listing exit code before matching. The [regression suite](../../scripts/tests/test_upgrade_tools.py) covers six listing cases, including a single older SDK and failed output containing the requested version. [All three focused tests passed.](evidence/2026-12-15-dotnet-review-fixes/green.txt) |
| Guarded SQL JSON | **Resolved.** The self check now compares the parsed helper output directly. The [two binary results](evidence/2026-12-15-dotnet-review-fixes/helper-json-results.json) agree on date, time, UTC and null. The regression checks reject a change to each value. |
| Evidence links | **Resolved.** All seven destinations now point to portable results. The [migration inventory](evidence/2026-12-13-dotnet-10-upgrade/portable-inventory.json) and [audit inventory](evidence/2026-12-14-statistics-audit-snapshot/portable-inventory.json) distinguish the 21 local captures from repository evidence. |

## Original major findings (resolved)

### 🟠 A clean Windows checkout can fail both skill installation modes, `install-official-agent-skills.ps1:145`

**Problem**: The installer compares the raw bytes of each existing skill with the upstream hash before setting the temporary Git override. This checkout uses `core.autocrlf=true` and `core.symlinks=true`. The Git attributes protect the UI skill only. Recomputing over all 11 files per migration skill with LF gives the locked hashes beginning `37628ac3` and `74bfbd47`. With CRLF those become `f6f2b0b3` and `f4df2a06`.

**Why it matters**: Once the two skill trees are checked in, a clean Windows clone can have valid relative links and still fail AC-7 before the first upstream fetch. The recorded installation from absent trees and repeat on the resulting LF files bypass that starting state.

**Suggested fix**: Pin both skill trees to LF in `.gitattributes`. Keep the exact byte checks. Verify the documented command twice in a fresh Windows checkout with both trees and links already present and both Git settings enabled.

### 🟠 A single older SDK can be mistaken for the pinned version, `scripts/install-dotnet.ps1:7`

**Problem**: With one line of output from `--list-sdks`, PowerShell applies scalar `-match` and returns a Boolean. Even a false Boolean has a count of one. I reproduced this with a single `10.0.303 [path]` line against the `10.0.405` pattern.

**Why it matters**: An existing local host reporting only an earlier SDK can cause the script to announce success and skip servicing. The subsequent SDK resolution fails if no eligible installation exists.

**Suggested fix**: Capture the command output as an array before matching, check the command exit status and test single older, single matching and multiple installed versions.

### 🟠 The typed PostgreSQL test bypasses the changed JSON writer, `backend/tools/PostgresCheck/Program.cs:67`

**Problem**: The new PostgreSQL case reads `DateOnly` and `TimeOnly` directly through Npgsql. It never runs the helper's new date and time branches. The retained pre/post fixtures contain the date, but neither contains the required `07:08:09` time observation.

**Why it matters**: Reverting to the provider's default date representation would still pass the typed assertions. Spec 0005 AC-4 requires a comparison of raw parsed helper output before normalization.

**Suggested fix**: Add one assertion to the existing disposable PostgreSQL self check using the guarded helper for the specified date, time, UTC instant and null. Compare the parsed values with the .NET 8 output and retain the small redacted tuple.

## Original minor finding (resolved)

### 🟡 Evidence links disappear in a clone, `docs/reviews/2026-12-13-dotnet-10-upgrade-build.md:50`

**Problem**: Seven links across the build report and the [audit addendum](2026-12-14-statistics-audit-snapshot-fix.md#root-cause-and-fix) point to ignored logs. The two evidence indexes include 16 and five ignored files respectively.

**Why it matters**: All 62 indexed hashes matched locally. A clone will lack those 21 files, so readers cannot follow the links or fully verify the indexes. The redacted summaries still support the reported results.

**Suggested fix**: Link to portable redacted summaries and distinguish local-only artifacts in a companion inventory, preserving the original captures. There is no need to publish raw logs.

## Strengths

- The two eager projections capture primitive values before mutation. Both source digests match the focused addendum. Its published proof shows goals changing from 1 to 2 and saves from 3 to 5, with one audit event and unchanged timestamps on repeat.
- The middleware cases exercise both address families and verify one-hop forwarding and host preservation. The scoped endpoint test checks stored data after both the rejected and authorized writes.

## Original test coverage assessment

I reused the recorded builds, migration and restore rehearsals, browser observations, test counts and published audit proof. The original .NET 10 run recorded 112 unit passes, 136 integration passes, two opt-in skips and two PostgreSQL passes separately. The focused addendum records two failing reproductions followed by seven passing statistics cases. Those historical counts predate the latest endpoint assertions. I checked the source and evidence digests and the Windows failure cases without repeating the database or browser campaign. The [focused recheck](#focused-recheck) closes the original gaps in checkout, SDK selection and helper serialization coverage.
