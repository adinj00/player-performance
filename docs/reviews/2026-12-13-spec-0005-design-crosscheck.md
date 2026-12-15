# Spec 0005 independent design cross check

**Date**: 2026-12-13

**Subject**: Feature 23, .NET 10 LTS upgrade, GA design review before confirmation

**Current verdict after recheck**: Ready for engineer approval. All four original findings are resolved in the revised design contract. No material remaining gap or unnecessary complexity blocks confirmation. Runtime verification remains part of implementation and GA closure.

**Author attribution supplied by the engineer**: GPT-6.2 Sol Medium. This is a separate critic pass in the current Codex session, not the author's self review. No additional model was invoked.

This report follows the JSMastery architect critic checks for decision completeness, soundness and unnecessary complexity. It records recommendations only. The specification, scope, source, tools and installed SDKs were not changed. Nothing was committed or pushed. The report lives separately because the engineer explicitly prohibited specification changes.

## Basis and limits

Reviewed the proposed [build contract](../specs/0005-dotnet-10-lts-upgrade/index.md) and [rationale](../specs/0005-dotnet-10-lts-upgrade/rationale.md), root and area guidance, current scope, accepted configuration contract, referenced PostgreSQL recovery guidance, seven project files, launcher and test entry points, authentication, configuration validators, persistence code and installer.

Consulted both official Microsoft skills, [8 to 9](../../.agents/skills/migrate-dotnet8-to-dotnet9/SKILL.md) and [9 to 10](../../.agents/skills/migrate-dotnet9-to-dotnet10/SKILL.md). Read their applicable compiler, core library, SDK, ASP.NET Core, EF and serialization references, plus the 9 deployment reference and 10 hosting reference. Consulted the local SDK skill for its SDK versus runtime distinction. Skill advice to install, implement or commit does not authorize those actions in this review.

Repository HEAD was `2bf1694d460653e68f7da7e44fc10dc433fd3e6f`. The scope, skill lock and migration skill additions were already uncommitted, and spec 0005 was untracked. Findings concern those working tree contents, not just HEAD. The selected `dotnet` was `C:\Program Files\dotnet\dotnet.exe`, SDK `10.0.303`.

Reviewed specification SHA256 values:

| File | SHA256 |
|---|---|
| `index.md` | `E2CCF1D8AC8C290A85E316A95F7999555D9AE7AB7BB57C9A14E49AE4A5DAA668` |
| `rationale.md` | `7B0611D5C9FE20361489D48E1C0CF8F121EE5F0EB6FC3C88E7D6AD76FC3F2550` |

Publisher lookups checked version availability and dependency constraints. No restore, build, migration, installer, database operation or browser campaign ran. Compatibility conclusions below are design conclusions, not runtime passes.

## Revised specification recheck

**Recheck date**: 2026-12-13. Reviewed both revised specification files against the original findings below, with focused source checks of the venue index, scratch Data Protection settings and logout response. No fresh package research or runtime validation was needed for this bounded amendment review. The package choices remain those assessed in the original pass.

| Finding | Disposition | Measurable closure in the revised contract |
|---|---|---|
| R1, actual runtime selection | Resolved | AC-2 separates SDK resolution from runtime execution. AC-3 requires the absolute host, process identity, DLL digest, working directory, selected directories for both shared frameworks, stable `10.0.16` or later within `10.0`, and readiness from that process. Host traces and an inadequate installation preflight provide positive and negative evidence. AC-6 repeats runtime proof with the preserved .NET 8 host after the release pin lands. |
| R2, PostgreSQL fixture and comparison oracle | Resolved | AC-1 fixes the fixture before baseline. AC-4 names Unicode, date, UTC and null values, scoped match ID sets, raw guarded SQL output, the existing `IX_venues_normalized_name` rejection and atomic `SaveChanges` failure. It specifies normalized DDL and ordered history pairs, distinguishing newly applied EF versions from preserved history. AC-6 names archive format and digest, PostgreSQL 18 tools, destination ownership, independent identity, exact preupgrade restored values and a new write and reread. The original database retains its separate postupgrade expectation. |
| R3, sessions across both switches | Resolved | AC-5 and the session table require an unexpired .NET 8 ticket on .NET 10 and a separately issued .NET 10 ticket on recovered .NET 8. The contract names scheme, cookie, content root, discriminator and key path. It defines status, content type, ProblemDetails and redirect checks, old and new password outcomes, and CSRF rejection without a write. It correctly limits logout proof to browser cookie removal. Ticket incompatibility blocks GA and returns to design instead of silently changing the acceptance target. |
| R4, proxy and JSON binding behavior | Resolved | AC-8 names real JSON binding cases and outcomes for absent, null, empty and null entry inputs. CIDR cases distinguish address families, host bits and unrestricted ranges. The middleware matrix names trusted and untrusted peers, exact expected remote address and scheme, default loopback handling, `ForwardLimit=1` and ignored forwarded host. Invalid inputs require a safe validation error before initialization. |

The fixture leaves generated IDs and timestamps to existing creation flows and records their actual values. That is a named source, not an unresolved design choice. The restore comparison correctly uses the backup checkpoint (`goals=1`) rather than the later release write (`goals=2`), and proves a separate destination write (`goals=3`). Required PostgreSQL cases must all execute and pass; one unrelated passing case cannot close AC-4. Blocked required cases keep their criteria open.

The added detail is proportionate to GA risk. There is one bounded fixture, ordinary host tracing, existing guarded database operations and isolated configuration tests. The .NET 9 pass ends at clean builds, backend regressions and the thin staff path. Published runtime, restore, installer and full GA checks remain on .NET 10. Existing test runners and local gates remain in place, with no new hosted pipeline, custom resolver, parallel release targets or production proxy infrastructure. No further design amendment is recommended.

Rechecked specification SHA256 values:

| File | SHA256 |
|---|---|
| `index.md` | `15FAEFF91AC92EF8DC209E477CE7554BAEDEF23041A00CDAD7973E03547C578E` |
| `rationale.md` | `B95F65CF0FAF4DF3689E1EC63ABCCDF7299F1DA040C76337DD94267795D332F1` |

Only this review report was updated during the recheck. Approval remains the engineer's decision. The specification stays Proposed and the existing scope handoff still applies after confirmation.

## Original required amendments (resolved by the revision above)

### R1. Distinguish the SDK pin from the runtime actually executing the release

**Priority**: Medium. **Affected criteria**: AC-2, AC-3, AC-6.

The draft names both shared runtimes, inventories installations and inspects the published runtime configuration. It does not explicitly require proof of which runtimes the published process loads or settle the minimum acceptable runtime patch. An SDK pin governs SDK selection. It does not govern `dotnet application.dll`, and a list of installed runtimes does not prove execution used the intended installation. Microsoft documents separate [SDK and runtime selection](https://learn.microsoft.com/en-us/dotnet/core/versions/selection).

**Recommended amendment**: State that the release evidence must show the actual host path and loaded .NET and ASP.NET Core framework versions, both at least `10.0.16` for this candidate, using the selected isolated installation. Record any runtime roll forward environment overrides. Verify the published API from its documented working directory, not only the Debug launcher. Define an actionable setup refusal when the selected installation lacks an approved shared runtime. A guide preflight and observed host resolution are sufficient; a custom runtime selector is unnecessary. Keep the preserved .NET 8 recovery host separate and prove it still loads its recorded frameworks after the release pin lands.

This is a missing proof rule, not evidence that the proposed publish necessarily selects an old runtime.

### R2. Name a bounded PostgreSQL compatibility fixture and comparison oracle

**Priority**: High. **Affected criteria**: AC-1, AC-4, AC-6.

The current explicit [Npgsql test](../../backend/tests/IntegrationTests/PostgreSqlTests.cs) proves migration history and a venue write and read. The draft also asks for representative collection queries, marker preservation and backup contents, but leaves the representative values and comparison rules open. A passing venue case, migration count and statistics happy path do not establish relational failure behavior or typed data compatibility across two provider generations.

There is a concrete additional surface: [PostgresCheck](../../backend/tools/PostgresCheck/Program.cs) serializes values obtained through `GetValue`. Npgsql 10 changes the default untyped `date` and `time` results to `DateOnly` and `TimeOnly`. This needs an explicit disposition for guarded SQL output and fixture comparisons. It is not covered by SQL Server collection advice in the generic EF skill. See the publisher's [driver changes](https://www.npgsql.org/doc/release-notes/10.0.html) and [EF provider changes](https://www.npgsql.org/efcore/release-notes/10.0.html).

**Recommended amendment**: Define one small synthetic fixture manifest before the baseline. Include IDs, a Bosnian Latin string, a date, a UTC timestamp, nullable values, and the statistic written by the staff journey. Name the selected scoped collection predicate from the existing match or lineup repositories and its expected IDs. Add one existing unique or foreign key rejection and one multirow save failure with an assertion that no partial write persisted. Record current concurrency behavior where an existing concurrency token is used; do not invent a new concurrency policy for this migration.

Use the same manifest for old and new API reads and for backup restoration. Define schema comparison using a normalized schema export, including constraints and indexes, and compare ordered migration ID and ProductVersion pairs separately. Exclude dump headers and other volatile export metadata. For the restored scratch target, require its own valid ownership and new identity, expected schema, history and marker tuples, plus a successful read and write. Its cluster identifier and database OID must not be compared for equality with the source. Identify the PostgreSQL 18 container tools and required role or ownership setup used for restoration. Store the backup privately with its digest.

The new manifest and assertions close the acceptance gap. They do not require a broad feature verification campaign or any schema change. Pending model or physical schema drift should continue to stop the work as the draft already requires.

### R3. Decide what happens to sessions across cutover and recovery

**Priority**: Medium. **Affected criteria**: AC-5, AC-6.

The draft retains the key ring and configuration and proves sign in after recovery. A fresh login does not establish whether an existing cookie survives or is intentionally invalidated. The API uses Identity cookies and custom 401 and 403 ProblemDetails events. Data Protection also depends on the application discriminator, not just having the same key files. Running a published artifact from another directory makes that distinction relevant.

**Recommended amendment**: Preserve unexpired sessions for this stopped local rehearsal. Name the unchanged Data Protection application name, key path, cookie scheme and content root inputs. Capture a private session on .NET 8, use it for a protected read on .NET 10, and use a session issued by .NET 10 after returning to .NET 8. Verify that logout and expired cookies remain denied, with the expected content type, ProblemDetails fields and no login Location redirect. Compare a persisted Identity account after password change through both builds, including successful sign in with the new password and rejection of the old password.

If you prefer mandatory sign in after a switch, make that an explicit contract with an invalidation mechanism and expected response. Do not let implementation silently choose between continuity and invalidation. Keep cookie material and password hashes out of retained evidence. Production key management remains Feature 19 work.

### R4. Make the proxy and null binding checks executable

**Priority**: Medium. **Affected criteria**: AC-5, AC-8.

The draft correctly identifies `KnownNetworks` obsolescence and preserved trust boundaries, but its acceptance checks do not name the boundary cases. Existing [options](../../backend/src/Api/Configuration/ProductionOptions.cs) use nonnullable arrays and enumerate them, while .NET 10 binding preserves explicit JSON nulls. The current CIDR validator accepts prefix lengths up to 128 without distinguishing IPv4. Replacing the network type can therefore reject previously accepted inputs or change network normalization. A valid synthetic Production profile alone will miss these paths.

**Recommended amendment**: Name a small isolated matrix: valid IPv4 and IPv6 CIDRs, invalid family specific prefix lengths, noncanonical network addresses, missing values, explicit null, empty arrays and null array entries. Use JSON provider binding for the null cases. Specify that invalid settings fail clearly without revealing values or enabling unrestricted trust. Preserve canonical valid CIDR behavior, and document deliberate rejection or normalization of host bits instead of leaving the choice to the builder.

Separately verify middleware behavior for a configured trusted peer and an untrusted peer. Assert the effective remote address and scheme and that an untrusted forwarded header cannot alter them. Inspect both network collections when moving to `KnownIPNetworks`, including default loopback entries. This can use an isolated test host and synthetic settings; it needs no production deployment or new proxy infrastructure.

## Compatibility and complexity assessment

| Area | Assessment and recommendation |
|---|---|
| Framework and packages | The seven project targets are accounted for, including PostgresCheck outside the six project solution. The proposed SDK and shared runtimes are published. EF and EF CLI `10.0.16` exist. Provider `10.0.4` declares EF `>= 10.0.15` and `< 11.0.0`, so the release pair satisfies the published bounds. The checkpoint pair is consistent with provider `9.0.4` bounds. A real restore still needs to prove the complete graph. [SDK release](https://dotnet.microsoft.com/en-us/download/dotnet/10.0), [EF package](https://www.nuget.org/packages/Microsoft.EntityFrameworkCore/10.0.16), [EF CLI](https://www.nuget.org/packages/dotnet-ef/10.0.16), [provider dependencies](https://www.nuget.org/packages/Npgsql.EntityFrameworkCore.PostgreSQL/10.0.4#dependencies-body-tab). |
| EF tooling | A root tool manifest and explicit local tool dispatch are appropriate. Include tool restoration before documented migration commands. Exercise the actual launcher command with its `--no-build` behavior after a clean build, so stale binaries cannot supply false proof. The EF 9 skill's design assembly loading warning deserves a recorded disposition. Do not add a design factory or publish workaround unless the real command needs it. |
| Breaking changes | The draft covers compiler span binding, pending model diagnostics, explicit migration transactions, binding, cookie challenges and diagnostics. Keep provider specific dispositions. SQL Server JSON and OPENJSON mitigations and SQLite timezone switches do not apply here. No application Docker image or OpenAPI package was found in the inspected build path. No corresponding migration subsystem is needed. |
| Authentication and diagnostics | Retain the existing custom cookie events and safe errors. The current exception handler is a branch delegate with explicit logging, not an `IExceptionHandler.TryHandleAsync` implementation. Verify observable logging and trace IDs without introducing a new exception handler abstraction merely to mirror the skill. R3 adds the missing session decision. |
| CI and test execution | No tracked hosted pipeline was found. Treat existing commands as the compatibility gate and preserve the accepted prohibition on adding a hosted workflow. Keep VSTest, xUnit 2 and TRX unless an observed compatibility failure requires a package update. Record discovered, executed, passed, failed and skipped counts for each test project, and investigate lost discovery. Retain the explicit PostgreSQL zero execution failure. No Microsoft Testing Platform or xUnit major migration is justified by the design. |
| Reproducibility | Exact upstream skill revision, complete byte comparison, hashes, relative links and repeat installation are well specified. Define the two installer switches as mutually exclusive if combined; preserve caller Git environment settings even on failure. Recovery source and artifact digests should accompany the revision because HEAD alone does not describe this dirty checkout. Preserve the resolved NuGet graph as evidence. Full dependency vendoring or a new lockfile programme is unnecessary for this feature. |
| SDK rejection checks | The policy is sensible. Keep the tests to small isolated SDK roots and host diagnostics. Do not download a new major or preview solely to test Microsoft's resolver. State which negative cases were demonstrated and which were established by policy inspection. Keep successful resolution from root, backend and the actual Python child processes. |
| .NET 9 checkpoint | Keep it. Current Feature 23 explicitly requires a temporary build and compatibility checkpoint, and both migration skills support sequential passes. Limit it to build, regression and the thin staff path. Full restore recovery, installer discovery and final GA evidence belong to .NET 10. Parallel supported targets and duplicate GA campaigns add no needed proof. |

## Confirmation recommendation

Recommend approving the revised design contract. R1 through R4 are resolved, the acceptance criteria are measurable, and no material additional amendment is required. Keep the feature planned and the specification Proposed until the existing confirmation and scope handoff occur. This review is neither engineer confirmation nor implementation verification. The original findings and compatibility assessment above are retained as the dated review record; the recheck records their current disposition.
