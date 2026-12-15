# Feature 23 .NET 10 upgrade build record

The seven projects now target .NET 10. The .NET 8 baseline, isolated .NET 9 checkpoint, release build, published runtime, PostgreSQL paths, staff browser checks and recovery rehearsals ran locally. Feature 23 remains **in progress** because the required statistics audit before value is incorrect in both the preserved .NET 8 artifact and .NET 10. No application audit fix or acceptance change was made.

This is the `/develop` record for [spec 0005](../specs/0005-dotnet-10-lts-upgrade/index.md). The separate GA verification, test, independent review and documentation workflow signoffs remain unchecked. This record does not claim GA acceptance.

## Source and servicing

The starting revision was `2bf1694d460653e68f7da7e44fc10dc433fd3e6f`. The existing scope, spec, migration skill, Claude link and lockfile work was preserved. No development database operation, reset, commit, push or hosted CI ran. No model, migration, schema, API route, cookie policy, authorization policy or frontend source change was introduced.

| Stage | SDK and host installation | Shared API frameworks | EF CLI / Microsoft packages | Npgsql EF provider |
|---|---|---|---|---|
| Original `net8.0` | Machine SDK `10.0.303`, x64 | Both `8.0.29` | `8.0.10` | `8.0.10` |
| Disposable `net9.0` | Isolated SDK `9.0.321`, x64 | Both `9.0.23` | `9.0.23` | `9.0.4` |
| Release `net10.0` | Project local SDK `10.0.405`, x64 | Both `10.0.16` | `10.0.16` | `10.0.4` |

Microsoft's [10.0 release metadata](https://builds.dotnet.microsoft.com/dotnet/release-metadata/10.0/releases.json) and [9.0 release metadata](https://builds.dotnet.microsoft.com/dotnet/release-metadata/9.0/releases.json) matched the approved versions at servicing. Both exact Windows archives passed the published SHA512 checks. Each SDK archive also contains its matching Windows Desktop runtime. Those bundled components were installed only in the isolated directories and are unused by the API. Existing machine SDKs `9.0.316` and `10.0.303` and machine runtimes were retained. No IDE or machine wide servicing ran.

The provider package metadata requires EF `[9.0.1, 10.0.0)` for provider `9.0.4` and EF `[10.0.15, 11.0.0)` for provider `10.0.4`. The selected Microsoft package versions satisfy these bounds. The resolved release Npgsql driver is `10.0.4`. The [published provider metadata](https://www.nuget.org/packages/Npgsql.EntityFrameworkCore.PostgreSQL/10.0.4) and retained [solution graph](evidence/2026-12-13-dotnet-10-upgrade/net10-packages.json) and [helper graph](evidence/2026-12-13-dotnet-10-upgrade/net10-helper-packages.json) support the package selection. Both vulnerability audits found no vulnerable packages. Other direct dependencies, VSTest, xUnit 2, TRX and Vitest were retained.

The private original source archive, source manifest, complete publish manifests and database archive remain outside retained evidence. Their SHA256 values and both API DLL digests are in [artifact digests](evidence/2026-12-13-dotnet-10-upgrade/artifact-digests.json). The original source archive digest is `89239c8e15f1efaf5d5d1dd323b2954ce73406ee4b3541376a9dd64971bd4b6b`. The original API DLL digest is `0db1f8bf4bfc6ff07af501abaafd2ae6d2e8f1567c7833d25bc9dc466a5da944`.

## Compatibility dispositions

| Surface | Disposition and proof |
|---|---|
| EF test provider registration | EF 9 retained `IDbContextOptionsConfiguration<AppDbContext>` after the old options removal, causing 30 test failures. Remove that production provider configuration only in the in memory test replacement. The .NET 9 and .NET 10 suites then passed without losing discovery. |
| EF model and design tools | Both actual launcher migration paths loaded the design assemblies with `--no-build`. No extra Design publish flag was needed. Fresh migration and repeat migration succeeded with pending model diagnostics enabled. No snapshot or historical migration edits were needed. |
| Forwarded headers | Use `KnownIPNetworks` and runtime `System.Net.IPNetwork`. Explicit modes clear default loopbacks and contain only their validated list. Preserve direct mode loopback trust, one hop, only forwarded for and proto, and unchanged host. Thirteen real middleware cases passed. Automatic environment forwarding was unset. |
| JSON configuration | Array initializers can survive JSON null binding. Inspect the effective provider value so explicit null remains invalid. Reject noncanonical network addresses and family specific invalid prefixes and `/0`. Forty four JSON provider cases passed before private path initialization. Existing Production rejections also passed. |
| Guarded SQL JSON | Npgsql 10 changed an untyped date from `"2026-07-01T00:00:00"` to `"2026-07-01"`. Explicit `GetDateTime` and `GetTimeSpan` reads in PostgresCheck restore the original date and time JSON contract. Typed application mappings remain unchanged. |
| Compiler and query translation | Both migration skills and their applicable compiler, core, SDK, ASP.NET Core, EF, hosting, serialization, networking, cryptography, deployment and interop references were reviewed. Builds needed no span or compiler source fixes. Real collection predicates and staff scope queries passed on PostgreSQL. |
| Other runtime changes | Native ASP.NET Core owns hosting and shutdown. No application image, custom background startup dependency, BinaryFormatter, XML serialization, custom TLS cipher policy or obsolete cryptographic constructor required migration. Existing kernel32 bootstrap interop and explicit exception logging were retained. SQL Server and SQLite specific EF changes do not apply to this Npgsql application. Match and venue have no configured concurrency token; the existing import configuration revision token and regression coverage were retained. |

## Local results

| Gate | Discovered | Executed and passed | Failed | Skipped |
|---|---:|---:|---:|---:|
| .NET 8 unit | 112 | 112 | 0 | 0 |
| .NET 8 integration baseline | 78 | 77 | 0 | 1 |
| .NET 9 unit | 112 | 112 | 0 | 0 |
| .NET 9 integration | 78 | 77 | 0 | 1 |
| .NET 10 unit | 112 | 112 | 0 | 0 |
| .NET 10 integration | 138 | 136 | 0 | 2 |
| Explicit PostgreSQL, on both original and release stacks | 2 | 2 | 0 | 0 |
| Final Vitest | 53 | 53 | 0 | 0 |

The 60 additional integration cases are 44 JSON cases, 13 forwarded header cases, two cookie and diagnostics cases and one PostgreSQL case. The ordinary suite skips only the two PostgreSQL cases. Its existing opt in gate executed both successfully and retains its refusal of zero executed cases. See [TRX counts](evidence/2026-12-13-dotnet-10-upgrade/test-counts.json).

Clean solution and explicit helper builds passed with zero warnings at all three stages. Release publish and final whitespace checks passed. A disposable Windows clone received the candidate source without prior application outputs, reused the checksum verified SDK through a local directory junction, then passed clean restore and both builds. Its actual Python child commands resolved SDK `10.0.405` from root, `backend/` and API content root, and local EF `10.0.16`. This was a candidate overlay on a local clone, not a new committed revision. [Clean build](evidence/2026-12-13-dotnet-10-upgrade/portable-results.json) · [Python resolution](evidence/2026-12-13-dotnet-10-upgrade/portable-results.json)

Frontend build, lint and formatting passed. One statistics Vitest case first exceeded its existing five second timeout during concurrent builds. The unchanged complete suite passed on repeat with all 16 files and 53 tests. Its timeout was not increased. Other initial failures were a sandbox network refusal, a publish flag correction and Windows output locking while the baseline API was running. Restores were repeated with network access and the API was stopped before rebuilding; the final gates are clean.

## Runtime, database and staff evidence

The release publish was launched by absolute `.dotnet/dotnet.exe` and absolute DLL path from canonical `backend/src/Api`. The final process was PID `5864`, x64, with readiness `200`. Windows process metadata confirmed its actual working directory. The host trace selected both `Microsoft.NETCore.App` and `Microsoft.AspNetCore.App` at `10.0.16` from that same installation. `DOTNET_ROOT` selected `.dotnet`; runtime and preview roll forward overrides were unset. [Process proof](evidence/2026-12-13-dotnet-10-upgrade/net10-final-process.json) · [Launch settings](evidence/2026-12-13-dotnet-10-upgrade/net10-final-launch-settings.json)

The isolated runtime preflight cases used real `10.0.11` framework directories or omitted a framework, with the counterpart at `10.0.16`. Each named the missing or inadequate framework and refused before database inspection or API process creation. The SDK resolver rejected an isolated catalog containing actual `10.0.303` and synthetic directory entries for `10.0.404` and `10.0.405-preview.1`. The latter two are resolver catalog simulations, not executions of those SDK binaries. Same band later stable patch selection is established by `latestPatch` policy inspection; no newer installed patch was claimed. [Resolver refusal](evidence/2026-12-13-dotnet-10-upgrade/runtime-preflight-results.json)

The [launcher self check](evidence/2026-12-13-dotnet-10-upgrade/launcher-self-check.json) passed fresh startup refusal before migration, 22 fresh migration IDs, exact legacy repair with 23 rows, repeat history, target and connection override refusals, bootstrap provider refusals, real Npgsql tests, credential recovery and readiness outage recovery. Its owned scratch resources were cleaned. Historical `8.0.10` metadata was preserved.

The original synthetic fixture contains two active teams and matches, selected team staff, an editable report and appearance, Unicode season `Čelik Željezničar`, date `2026-07-01`, exact UTC kickoff `2026-08-15T17:30:00Z` and null venue. Admin and selected team complete match sets matched the baseline. SQL typed reads, named `23505` rejection from `IX_venues_normalized_name`, unchanged original venue and atomic multirow EF failure passed. [Fixture](evidence/2026-12-13-dotnet-10-upgrade/fixture.json) · [Original oracle](evidence/2026-12-13-dotnet-10-upgrade/pre-release-oracle.json)

The original normalized schema and ordered history pairs stayed identical. The release write changed only the statistic from `goals=1`, `assists=null` to `goals=2`, `assists=null`, its normal timestamp and one audit row. That row has the correct action, report, actor and new payload, but its previous payload is incorrect as detailed below. [Schema](evidence/2026-12-13-dotnet-10-upgrade/net8-schema.sql) · [History](evidence/2026-12-13-dotnet-10-upgrade/net8-history.jsonl) · [Release oracle](evidence/2026-12-13-dotnet-10-upgrade/post-release-oracle.json)

Chromium proved sign in, statistics save and reload at .NET 8, .NET 9 and .NET 10 through Vite. The release smoke passed Light and Dark at 1440 × 900 and 390 × 844. Invalid numeric input had the localized associated error and sent no PUT; valid input saved and reloaded with null assists. The built frontend then served an `/assets/` bundle through the same origin with a single `/api` prefix. [Browser ledger](evidence/2026-12-13-dotnet-10-upgrade/net10-browser.json)

No cookie and browser logout produced exact safe `401` ProblemDetails without redirect. Selected staff received exact `403` for users. Logout returned `204` and removed the cookie. The changed password succeeded and temporary password failed on both release and recovered original builds. Missing CSRF returned `400` without changing statistics. Malformed JSON remained safe. Maintained test host cases additionally verified expired tickets and a handled `500` with an explicit server log matching the response trace ID. [Release security ledger](evidence/2026-12-13-dotnet-10-upgrade/security-browser-net10.json) · [Recovered security ledger](evidence/2026-12-13-dotnet-10-upgrade/security-browser-net8.json)

The stopped cutover rehearsal first returned to .NET 8 after the release pin and before release traffic. Later the separately preserved original host and both `8.0.29` frameworks ran the digest identical original DLL, read the .NET 10 statistic and preserved the exact source oracle. Valid sessions worked from .NET 8 to .NET 10 and from a fresh .NET 10 browser context back to .NET 8 with matching user, role and scope. The original receipt, discriminator, key path and key protection were retained. No key ring was copied. [Recovery process](evidence/2026-12-13-dotnet-10-upgrade/recovery8-process.json) · [Carried session](evidence/2026-12-13-dotnet-10-upgrade/recovery-session.json)

The private custom backup used restricted `app_user` and PostgreSQL 18.7 `pg_dump`. Its digest was verified before `pg_restore --no-owner --no-privileges --exit-on-error --single-transaction` on a different empty owned cluster and volume. Schema, ordered history, ownership and all 12 original marker tuples matched. The restored original API signed in afresh, read goals 1, wrote and reread goals 3, and the source remained goals 2. [Restored process](evidence/2026-12-13-dotnet-10-upgrade/restored8-process.json)

## Acceptance blocker and remaining workflow

The release audit row expected previous goals 1 and new goals 2, but stored previous goals 2 and new goals 2. The untouched original .NET 8 DLL reproduced the same behavior on the restored backup: previous goals 3 and new goals 3 after the required 1 to 3 write. This proves a preexisting behavior, rather than a newly introduced upgrade regression. [Original artifact control](evidence/2026-12-13-dotnet-10-upgrade/baseline-audit-reproduction.json)

`MatchStatisticsService` creates deferred `Select` projections for previous player and goalkeeper values, updates their entities, then enumerates those projections again when constructing the audit record. See [the existing service](../../backend/src/Application/Matches/MatchStatisticsService.cs). No fix was made because this request excludes unrelated behavior changes. A focused `/debug` followup for the statistics audit snapshot is needed before the required audit oracle and GA can pass. Do not accept spec 0005 or mark Feature 23 done on these results.

| Criterion | Build evidence disposition |
|---|---|
| AC-1 | Baseline, preserved digests, dependency graph, counts, all three thin paths and compatibility dispositions recorded. Audit mismatch retained explicitly. |
| AC-2 | SDK and EF resolution observed from the candidate clone and Python children. Negative SDK catalog cases and policy inspection distinguished. |
| AC-3 | Seven targets, clean builds, local EF launcher, self check, publish, actual runtime proof and inadequate runtime refusals passed. |
| AC-4 | Schema, histories, typed reads, scopes, constraints and all PostgreSQL cases passed. The required statistics audit oracle remains open. |
| AC-5 | Browser, sessions, credentials, CSRF, diagnostics and readiness cases passed. Required audit before values fail. |
| AC-6 | Interrupted return, original database recovery and independent archive restore and read/write proofs passed, with the existing audit defect documented. |
| AC-7 | Both pinned skills restored from absence and repeated identically in a disposable clone. Full contents, hashes, references, relative links and unrelated entries matched. Conflicting switches failed before edits. A simulated CLI failure restored caller Git environment. Fresh Codex discovery passed. Claude Code was unavailable, so client discovery is unrun; both Claude link checks passed separately. |
| AC-8 | Required local quality gates passed. Full acceptance and separate GA closing workflow remain open because of the audit oracle failure. |

The Windows [setup and recovery guide](../development/dotnet-upgrade.md) is available. The SDK and skill restoration milestone boxes are checked. The compatibility milestone and overall Build box remain unchecked. No formal verification, testing, independent review or documentation signoff was claimed. Root and backend context guidance can be reconciled through `/sync` after the upgrade is accepted.

The task API, frontend servers and browser helpers were stopped. The completed .NET 9 database was cleaned through its original receipt. The source and restored fixture databases are retained stopped through their owned receipt flow for the blocked audit followup. Private recovery artifacts and inputs remain private. No development database was touched.

Evidence link correction, 2026-12-15: the [companion inventory](evidence/2026-12-13-dotnet-10-upgrade/portable-inventory.json) distinguishes portable summaries from intentionally local captures. The original index and captures are preserved. The [original report](evidence/2026-12-15-dotnet-review-fixes/original-reports/2026-12-13-dotnet-10-upgrade-build.md) retains the exact earlier bytes. Historical results and acceptance attribution are unchanged.
