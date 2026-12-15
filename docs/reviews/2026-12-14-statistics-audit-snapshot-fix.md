# Statistics audit snapshot fix, Feature 11 and Feature 23 AC-4

The focused Feature 11 defect is fixed for player and goalkeeper statistics. Previous values are captured before entity mutation. The affected published PostgreSQL write now satisfies Feature 23 AC-4's audit data oracle. This addendum reconciles the earlier AC-4 and AC-5 attribution without editing the [original migration record](2026-12-13-dotnet-10-upgrade-build.md) or its evidence.

## Ownership and boundary

[Feature 11](../scope/core-player-match-loop.md#11-audit-history--in-progress--ga) owns meaningful audit change data. Its affected writer is the existing Feature 9 statistics service. The user authorized only this snapshot defect, focused regression coverage, affected checks and a refreshed publish. No other Feature 9 or Feature 11 backlog was changed. There is no schema, migration, API, package, SDK, authorization or frontend change in this followup.

## Root cause and fix

`MatchStatisticsService.SaveAsync` created deferred `Select` projections over the existing player and goalkeeper entities. It compared those projections before mutation, but enumerated them again when serializing the audit entry after mutation. Existing rows therefore serialized their updated values as previous values.

The production fix adds `.ToArray()` to the two previous projections. This captures the primitive values before either mutation loop. The audit serialization contract, actor, action, entity, metadata, transaction boundary, update timestamps and unchanged save behavior are retained. No historical audit row was repaired or overwritten.

Two new service regression cases resolve the real application service through its existing DI registration with controlled repository, access, clock and audit collaborators. Each updates an existing row, asserts the serialized previous and new payloads and the actor, entity and time, then repeats the identical request and requires no extra audit or save. The player case also checks null to zero assists; the goalkeeper case checks null to false clean sheet and null to zero penalty saves.

| Check | Before fix | After fix |
|---|---|---|
| Existing player update | Expected previous goals 1, actual 2 | Previous 1, new 2 |
| Existing goalkeeper update | Expected previous saves 3, actual 5 | Previous 3, new 5 |
| Focused statistics suite | New two cases fail deterministically | All seven cases pass, zero skipped |
| Changed file whitespace | Not an acceptance observation | Pass |
| Refreshed Release publish | Original artifact retained | Pass, existing SDK 10.0.405 |

[Failing reproduction](evidence/2026-12-14-statistics-audit-snapshot/test-counts.json) · [Passing statistics tests](evidence/2026-12-14-statistics-audit-snapshot/test-counts.json) · [Publish](evidence/2026-12-14-statistics-audit-snapshot/publish-manifest.json)

The affected commands were:

```powershell
dotnet test backend/tests/UnitTests/PlayerPerformance.UnitTests.csproj --no-restore --filter 'FullyQualifiedName~MatchStatisticsAuditTests' --logger trx --results-directory .env.audit-snapshot-fix/red
dotnet test backend/tests/UnitTests/PlayerPerformance.UnitTests.csproj --no-restore --filter 'FullyQualifiedName~MatchStatistics' --logger trx --results-directory .env.audit-snapshot-fix/green
dotnet format backend/PlayerPerformance.sln whitespace --no-restore --include backend/src/Application/Matches/MatchStatisticsService.cs backend/tests/UnitTests/Matches/MatchStatisticsAuditTests.cs --verify-no-changes
dotnet publish backend/src/Api/PlayerPerformance.Api.csproj -c Release --no-restore -o .env.audit-snapshot-fix/publish
```

The new test file was formatted before the passing run. No full regression suite, frontend check, SDK servicing, .NET 9 checkpoint or original recovery campaign was repeated.

## Refreshed published write proof

A new owned scratch target was provisioned. The original preupgrade archive digest was verified before restoring it into the empty target as restricted `app_user`, with `--no-owner --no-privileges --exit-on-error --single-transaction`. No existing database was reset or written. The original source and restored migration fixtures were left stopped and untouched.

The refreshed API used the absolute project local host and new publish directory from canonical `backend/src/Api`. Runtime preflight passed, readiness returned 200, and actual process and host trace evidence selected both `Microsoft.NETCore.App` and `Microsoft.AspNetCore.App` at 10.0.16. [Process proof](evidence/2026-12-14-statistics-audit-snapshot/net10-auditfix-process.json)

The imported fixture started with goals 1 and null assists. A separate setup save added goalkeeper saves 3 with null clean sheet and penalty saves. The affected save then updated the existing player and goalkeeper rows together. Authenticated requests used fresh CSRF tokens.

| Persisted and audited field | Previous | New |
|---|---|---|
| Player goals | 1 | 2 |
| Player assists | null | null |
| Goalkeeper saves | 3 | 5 |
| Goalkeeper clean sheet | null | false |
| Goalkeeper penalty saves | null | 0 |

Guarded SQL and API rereads matched. Exactly one audit row was appended for the changed save, with `MATCH_REPORT_STATISTICS_UPDATED`, the expected report, actor and appearance IDs, and correct previous and new payloads. Both statistics update timestamps advanced normally. Repeating the same save returned 200 without changing audit count or either timestamp. All historical audit rows remained byte for byte equal as query results. The complete normalized public schema and ordered migration history pairs matched the original capture before and after the write.

[Published database proof](evidence/2026-12-14-statistics-audit-snapshot/published-proof.json) · [Run outcome](evidence/2026-12-14-statistics-audit-snapshot/published-proof.json)

The API was stopped and only the newly created owned target was cleaned through its receipt. No development database, original fixture or original key ring was modified. [Cleanup](evidence/2026-12-14-statistics-audit-snapshot/cleanup.json)

## Evidence reconciliation

| Criterion | Current disposition |
|---|---|
| AC-4 | The focused audit before value blocker is resolved by the new published proof. The other schema, history, typed read, scope, uniqueness and atomicity observations retain their original evidence and were not rerun. |
| AC-5 | The original browser, session, credential, CSRF, readiness and diagnostics observations remain valid. The inherited audit defect was a direct AC-4 data oracle failure, not a separate AC-5 failure. The earlier AC-5 row's audit wording is corrected by this addendum. |
| AC-6 | Original recovery and independent restore evidence is preserved. This narrow writer fix does not change the payload schema, storage schema, authentication or recovery mechanism. No claim of a repeated recovery campaign is made. |
| AC-8 and GA | The inherited audit blocker is removed. Formal verification, testing, independent review and documentation workflow signoffs remain unchecked. This followup does not accept spec 0005 or mark either feature done. |

Feature 23's remaining build milestone and Build box are complete using the original migration evidence plus this focused addendum. Feature 11's focused defect box is complete, while its wider audit history work remains in progress.

## Artifact and preservation record

The refreshed artifact is in the ignored `.env.audit-snapshot-fix/publish` directory. Only `PlayerPerformance.Application.dll` and its PDB differ from the original .NET 10 publish. The application assembly SHA256 is `ccd6fa161106d630245bf16b87dd5db604d55a357f5407313380123693cc122f`. The API DLL, dependencies and public configuration files are unchanged. The complete refreshed artifact manifest records every file. [Publish manifest](evidence/2026-12-14-statistics-audit-snapshot/publish-manifest.json)

All 121 tracked preservation entries were hashed before this fix and verified unchanged afterward. They cover the original migration report, all original retained evidence files, both original publish directories, original source archive and source manifest, and the recorded backup digest. The private database archive was also verified against its original SHA256 before restore. The preserved .NET 8 reproduction remains historical evidence of the inherited defect. [Preservation manifest](evidence/2026-12-14-statistics-audit-snapshot/original-evidence-preservation.json)

No original migration evidence was rewritten, no database reset occurred, and no commit, push or hosted CI ran.

Evidence link correction, 2026-12-15: the [companion inventory](evidence/2026-12-14-statistics-audit-snapshot/portable-inventory.json) distinguishes portable summaries from intentionally local captures. The original index and captures are preserved. The [original report](evidence/2026-12-15-dotnet-review-fixes/original-reports/2026-12-14-statistics-audit-snapshot-fix.md) retains the exact earlier bytes. Historical results and acceptance attribution are unchanged.
