# .NET 10 LTS upgrade rationale

## Context

The backend's four application projects and two test projects target `net8.0`. The separate PostgresCheck tool targets `net8.0` and references the API. Both the Python launcher and its self check name Debug output paths for that framework. The launcher invokes EF after its target guard, and the Windows guide calls for EF CLI `8.0.10`. The repository has no SDK pin or local EF tool manifest at proposal time. [Backend entry points and commands](../../../backend/AGENTS.md) · [Windows PostgreSQL guide](../../development/postgresql.md)

Read only inspection on Windows found SDKs `9.0.316` and `10.0.303`, with shared .NET and ASP.NET Core runtime versions `8.0.29`, `9.0.18` and `10.0.11`. The root `dotnet` command selected `10.0.303`. This describes the workstation, while the draft toolchain specifies newer exact versions for the isolated checkpoint and release. Microsoft lists .NET 8 and .NET 9 as out of support and .NET 10 as supported LTS. [Microsoft .NET support policy](https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core)

Feature 1 proved the native application, Vite proxy and owned PostgreSQL together. Its configuration contract protects target identity and secrets, requires explicit schema application, and records a working legacy repair fixture. Its statistics verification provides a concrete write and read journey for the new runtime. [Accepted configuration spec](../0003-application-configuration/index.md) · [Foundation runtime evidence](../../reviews/2026-12-08-application-foundation-verification.md#december-13-f5-repair-verification)

The Codex session exposes both Microsoft migration skills. Their bundled references and relative Claude links resolve locally. The two lock entries already carry an immutable revision and expected hashes, while the existing installer has no migration skill entries. [Windows installer](../../../install-official-agent-skills.ps1) · [Skills lock](../../../skills-lock.json)

## Options considered

| Option | Benefit | Cost |
|---|---|---|
| Retarget once from .NET 8 to .NET 10 and read both guides | One restore, retarget and runtime pass gets to the supported destination sooner. | When generation changes interact, a single failing test gives less evidence about which dependency or runtime change caused it. |
| Use a disposable .NET 9 checkpoint, then land .NET 10 | A real build and smoke at each version boundary shows where behavior changed and follows both Microsoft workflows. Staff continue to have one application target after delivery. | Requires an extra toolchain, restore and set of synthetic runtime checks. |
| Maintain parallel .NET 8 and .NET 10 targets during adoption | Both target builds stay available during a longer staged rollout. | Doubles the build matrix and complicates EF tooling, package resolution and launcher output selection. The repository has no production rollout that requires this compatibility window. |

## Rationale

Use the disposable checkpoint. The EF and Npgsql upgrade intersects with real migrations, Identity, configuration and two Python launch paths. Running the same narrow path at each boundary makes failures easier to attribute. A single release target keeps the ordinary setup simple. A preserved .NET 8 artifact and a same database recovery rehearsal are sufficient to prove local rollback with the current schema contract.

Pin a stable SDK floor within one feature band. Allowing same band patch selection helps teams take servicing updates, while the recorded exact version makes the verified build reproducible. A local EF manifest gives the launcher a stable tool version even if a developer's global tool list changes. Exact global tool and machine wide upgrades would increase effects on other repositories without improving the evidence here. [Microsoft `global.json` rules](https://learn.microsoft.com/dotnet/core/tools/global-json) · [Microsoft Windows SDK installation script](https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-install-script)

Extend the existing skill installer. A checked out skill copy serves normal discovery, and a narrow restoration path gives you a way to recover just these two copies without refreshing unrelated skills. The pinned upstream commit and lock hashes provide separate checks of source selection and restored content.

### Design cross-check resolution

The proposed contract incorporates the [independent design cross-check](../../reviews/2026-12-13-spec-0005-design-crosscheck.md). R1 is covered by AC-2, AC-3 and AC-6. The SDK pin and actual runtime selection are measured separately, including both frameworks for the published process and the preserved .NET 8 process. R2 is covered by AC-1, AC-4 and AC-6. One explicit fixture, exact history comparisons and separate restore identity make preservation and recovery measurable. Keep PostgresCheck's legacy date and time output because the driver changed the default untyped CLR values returned by `GetValue`. [Microsoft host tracing](https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-environment-variables#dotnet_host_trace) · [Npgsql 10 driver changes](https://www.npgsql.org/doc/release-notes/10.0.html) · [PostgreSQL 18 restore](https://www.postgresql.org/docs/18/app-pgrestore.html)

R3 is covered by AC-5 and AC-6. A stopped local swap keeps valid sessions in both directions when the unchanged protection and authentication configuration supports them. An interoperability failure needs an explicit design decision before GA. R4 is covered by AC-8. Active proxy modes reject an empty trust list, host bits and unrestricted ranges. Existing valid canonical networks remain supported, inactive lists add no trust, and `DIRECT` retains the verified loopback boundary. Explicit null is exercised through the JSON provider rather than simulated with option objects. [ASP.NET Core forwarded header behavior](https://learn.microsoft.com/en-us/aspnet/core/breaking-changes/8/forwarded-headers-unknown-proxies?view=aspnetcore-10.0) · [.NET 10 JSON configuration null behavior](https://learn.microsoft.com/en-us/dotnet/core/compatibility/extensions/10.0/configuration-null-values-preserved)

## References

- Microsoft lists SDK `10.0.405` and the `10.0.16` shared runtimes on the December 8 release. Its final .NET 9 download lists SDK `9.0.321` and the `9.0.23` shared runtimes. [.NET 10 downloads](https://dotnet.microsoft.com/en-us/download/dotnet/10.0) · [.NET 9 downloads](https://dotnet.microsoft.com/en-us/download/dotnet/9.0)
- The selected EF and EF CLI versions share the patch for each checkpoint. Npgsql EF provider `9.0.4` declares EF `>= 9.0.1` and `< 10.0.0`. Provider `10.0.4` declares EF `>= 10.0.15` and `< 11.0.0`, with Npgsql `>= 10.0.4`. [EF Core releases](https://www.nuget.org/packages/Microsoft.EntityFrameworkCore) · [EF CLI releases](https://www.nuget.org/packages/dotnet-ef) · [Npgsql EF 9.0.4](https://www.nuget.org/packages/Npgsql.EntityFrameworkCore.PostgreSQL/9.0.4#dependencies-body-tab) · [Npgsql EF 10.0.4](https://www.nuget.org/packages/Npgsql.EntityFrameworkCore.PostgreSQL/10.0.4#dependencies-body-tab)
- The bundled Microsoft references support the per version compatibility checks. [.NET 8 to 9 migration skill](../../../.agents/skills/migrate-dotnet8-to-dotnet9/SKILL.md) · [.NET 9 to 10 migration skill](../../../.agents/skills/migrate-dotnet9-to-dotnet10/SKILL.md) · [Local SDK skill](../../../.agents/skills/setup-local-sdk/SKILL.md)
