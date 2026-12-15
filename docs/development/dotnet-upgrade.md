# Windows .NET 10 setup and recovery

Feature 23 follows [spec 0005](../specs/0005-dotnet-10-lts-upgrade/index.md). The release floor is Windows SDK `10.0.405`, shared frameworks `10.0.16`, EF CLI `10.0.16` and Npgsql EF provider `10.0.4`. The temporary .NET 9 checkpoint uses SDK `9.0.321`, shared frameworks and Microsoft packages `9.0.23`, and Npgsql provider `9.0.4`. Neither checkpoint changes the database model or migration chain.

## Install and select the SDK

Run from the repository root in PowerShell. The installer downloads only the pinned Windows SDK archive, verifies the SHA512 from Microsoft release metadata and extracts into the ignored `.dotnet` directory. It does not remove or update machine installations. An existing exact SDK is reused. Keep any original recovery installation available.

```powershell
./scripts/install-dotnet.ps1
$env:DOTNET_ROOT = (Resolve-Path .dotnet).Path
$env:PATH = "$env:DOTNET_ROOT;$env:PATH"
$env:DOTNET_CLI_TELEMETRY_OPTOUT = '1'
$env:DOTNET_GENERATE_ASPNET_CERTIFICATE = 'false'
Get-Command dotnet -All
dotnet --info
dotnet --list-sdks
dotnet --list-runtimes
dotnet --version
Push-Location backend
dotnet --version
Pop-Location
python -c "import shutil,subprocess; print(shutil.which('dotnet')); subprocess.run(['dotnet','--version'],cwd='backend/src/Api',check=True)"
dotnet tool restore
dotnet tool run dotnet-ef -- --version
```

`global.json` permits later stable patches in `10.0.4xx`, rejects lower patches and other feature bands, and excludes previews. Its local search path requires a .NET 10 or later host. Use the absolute `.dotnet/dotnet.exe` when an older host cannot resolve that search path. Set the session `PATH` as above for the Python launcher's children as well. SDK selection alone does not select the runtime used by `dotnet application.dll`.

For subsequent servicing, check Microsoft release metadata and dependency advisories first. Update the approved exact floor and aligned package and tool versions together, then repeat the compatibility and recovery gates. Do not perform a broad package or IDE upgrade.

## Restore the migration skills

```powershell
./install-official-agent-skills.ps1 -MigrationOnly
./install-official-agent-skills.ps1 -MigrationOnly
```

The mode installs exactly the two Microsoft migration skills through `skills@1.7.0` at revision `11b7f5ffa8d773555ec100c3a615a33aed62af3c`. It checks the expected lock entries, complete directory hashes, bundled references and relative `.claude/skills` links. Git attributes pin both vendored migration trees to LF so their exact hashes survive a Windows checkout with automatic CRLF conversion. Line ending conversion is also disabled for the upstream checkout and the caller's Git environment is restored in `finally`. Combining `-MigrationOnly` and `-UiUxOnly` fails before file changes. Windows Developer Mode or permission to create symbolic links is required. Use a fresh Codex session from the repository root to check discovery. Check Claude Code discovery separately when that client is installed.

## Build and exercise the native launcher

```powershell
dotnet restore backend/PlayerPerformance.sln
dotnet build backend/PlayerPerformance.sln --no-restore --no-incremental
dotnet build backend/tools/PostgresCheck/PostgresCheck.csproj --no-incremental
dotnet test backend/PlayerPerformance.sln --no-build --no-restore --logger trx
dotnet format backend/PlayerPerformance.sln whitespace --no-restore --verify-no-changes
python scripts/postgres_self_check.py
```

The ordinary suite uses VSTest and xUnit 2 and needs neither Docker nor developer secrets. The self check creates and cleans only its own receipt owned scratch resources. It proves the fresh 22 migration path, exact legacy repair path, target refusals, bootstrap, explicit PostgreSQL test gate and readiness outage recovery. The explicit PostgreSQL gate refuses zero executed cases. The self check also compares the guarded helper's raw parsed DATE, TIME, UTC instant and null tuple with the preserved .NET 8 JSON contract. For focused tooling regressions without Docker, run `python -m unittest discover -s scripts/tests -p test_upgrade_tools.py -v`.

For a separate staff fixture, use the [PostgreSQL guide](postgresql.md) and keep its receipt and private inputs. `migrate` restores the root EF manifest and invokes `dotnet tool run dotnet-ef`. Its `--no-build` EF path uses the preceding Debug builds. API startup requires explicit migrations. The launcher and helper use `net10.0` outputs. Do not reset the development database.

## Publish and prove the selected runtime

```powershell
dotnet publish backend/src/Api/PlayerPerformance.Api.csproj -c Release -o <absolute-private-publish-directory> --no-restore
./scripts/check-dotnet-runtime.ps1 -DotnetPath .dotnet/dotnet.exe
```

The preflight refuses either missing framework or a framework below stable `10.0.16` in `10.0`, and names the framework and required floor. Run it against the same absolute host used for launch. Keep `DOTNET_ROLL_FORWARD` and preview overrides unset for the rehearsal. The normal resolver must select both frameworks from that host installation.

Stop the native API before switching. From the checkout root, the following Python pattern reuses the existing guard and scratch receipt. Substitute only the owned receipt, absolute selected host and published DLL paths. Do not print the child environment.

```python
import os, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path.cwd() / "scripts"))
from postgres import OwnedRun, ROOT
selected_host = r"<absolute-dotnet.exe>"
subprocess.run(["powershell.exe", "-NoProfile", "-File",
                str(ROOT / "scripts/check-dotnet-runtime.ps1"),
                "-DotnetPath", selected_host], check=True)
owned = OwnedRun(r"<owned-scratch-receipt>")
env = owned.child_environment()
owned.check()
env.pop("DOTNET_ROLL_FORWARD", None)
env.pop("DOTNET_ROLL_FORWARD_TO_PRERELEASE", None)
env["DOTNET_HOST_TRACE"] = "1"
env["DOTNET_HOST_TRACEFILE"] = r"<absolute-private-host-trace>"
subprocess.run([selected_host, r"<absolute-published-Api.dll>",
                "--urls", "http://localhost:5051"],
               cwd=ROOT / "backend/src/Api", env=env, check=True)
```

Keep the API content root at `backend/src/Api`. Record successful `/health/ready` together with PID, executable, architecture, working directory, DLL digest, effective `DOTNET_ROOT`, host overrides and both resolved shared framework paths from the trace. Redact private paths before retaining evidence. Vite remains at `http://localhost:5173` and sends relative `/api` requests without changing the prefix. Repeat against the frontend build through a host that routes the same prefix.

## Preserve and recover the original database

Before servicing, keep a compatible source snapshot, the original host and shared frameworks, a clean .NET 8 Release artifact, SHA256 manifests, the owned receipt and its resource identities. Record cluster identifier, database OID, container, volume, schema, ordered migration history pairs and synthetic fixture markers. Keep the original Data Protection application discriminator and absolute key path with that receipt. Do not copy a key ring between environments.

Stop all fixture writers before backup. Validate ownership through `OwnedRun` and its independent container inspection first. Use that inspected container's PostgreSQL 18 `pg_dump`, connect to `127.0.0.1` as restricted `app_user` with a masked `-W` password prompt, and create a database only custom archive in a private path. Copy it into private storage and record its SHA256 and `pg_dump --version`. Exclude cluster roles, private application settings and Data Protection keys. Compare schema using `--schema-only --no-owner --no-privileges`; normalize line endings and omit only dump header and version comments and generated `\restrict` and `\unrestrict` lines.

For an interrupted cutover, revalidate the original receipt and resource identities. Compare schema, ordered history and markers before starting the preserved .NET 8 artifact through its absolute preserved host. Use `COREHOST_TRACE=1` and a private `COREHOST_TRACEFILE`, and the same canonical content root and receipt environment. The release SDK pin is irrelevant to launching an absolute DLL with its preserved host. Require readiness and both shared framework paths in its trace. Never downgrade the schema or overwrite the original volume. Before the release write the fixture remains `goals=1`, `assists=null`; after it, recovery must read `goals=2`, `assists=null` with the normal timestamp and audit change. Verify both directions of valid session continuity and that the changed password still works while the temporary password fails.

For backup restoration, provision a different empty scratch project with its own receipt and restricted database owner. Verify its independent cluster, OID and volume and empty `public` schema. Verify the archive digest before copying it to that target. Use its PostgreSQL 18 `pg_restore` as `app_user`, with a masked password prompt, `--no-owner --no-privileges --exit-on-error --single-transaction` and the existing destination database. Compare schema, history and markers to the backup checkpoint. The restored statistic is `goals=1`, `assists=null`. Start the API with the destination's own inputs and key ring, sign in anew, then write and reread `goals=3`, `assists=null`. Confirm the source still has its expected value. Stop the trial processes and use the existing receipt cleanup command for disposable targets.

These checks establish local compatibility. Production rollout and key management remain in Feature 19.

## GA completion and evidence

Feature 23 completed its GA workflow on 2026-12-15. The [independent review](../reviews/2026-12-15-chore-dotnet-10-upgrade.md) approves the change after the [four finding resolutions](../reviews/2026-12-15-dotnet-review-fixes.md). The [changelog](../../CHANGELOG.md) records the resulting behavior.

| Criterion | Retained evidence |
| --- | --- |
| AC-1 to AC-3 | The [original build record](../reviews/2026-12-13-dotnet-10-upgrade-build.md) retains the .NET 8 baseline, isolated .NET 9 checkpoint, serviced release toolchain, clean Windows resolution and published runtime proof. |
| AC-4 | The original migration, schema, history, scope, constraints and atomicity observations remain valid. The [Feature 11 addendum](../reviews/2026-12-14-statistics-audit-snapshot-fix.md) resolves the inherited audit snapshot defect with a refreshed publish and actual database write proof. The [helper tuple](../reviews/evidence/2026-12-15-dotnet-review-fixes/helper-json-results.json) supplies the raw date, time, UTC and null comparison. |
| AC-5 and AC-6 | The original browser, session, credential, CSRF, readiness and recovery observations remain the evidence. The audit before value defect belonged to AC-4, not a separate AC-5 failure. |
| AC-7 | The original discovery observations and the [two existing copy installer runs](../reviews/evidence/2026-12-15-dotnet-review-fixes/installer-results.json) establish reproducibility. Claude Code discovery remains recorded as unrun where its client was unavailable, as permitted by the criterion. |
| AC-8 | The original proxy, JSON, backend and frontend gates are supplemented by the approved review, focused regressions, this guide and the [final local gates](../reviews/2026-12-15-dotnet-10-ga-completion.md). |

The original captures and indexes remain unchanged. Companion inventories identify intentionally local captures, and portable summaries support the report links. Feature 9 retains its wider statistics baseline and completion work. Feature 11 retains its wider mutation coverage and history work. Feature 19 still owns production hosting and operating decisions. This completion does not claim those features are done.
