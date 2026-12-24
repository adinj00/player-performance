# PostgreSQL on Windows

The database runs in Docker Desktop. ASP.NET Core and Vite run as native Windows processes. Run these commands from the checkout root in PowerShell.

## First setup

Use Python 3.12, the pinned .NET 10 SDK and local EF CLI `10.0.16`, the Node version required by `frontend/package.json`, and Docker Desktop in Linux container mode. Follow the [Windows SDK setup and recovery guide](dotnet-upgrade.md) to install and select the serviced host for the launcher and its children. The launcher uses the `postgres:18.7-trixie` image. You can check prerequisites before restoring.

```powershell
python --version
dotnet --version
dotnet tool restore
dotnet tool run dotnet-ef -- --version
node --version
npm.cmd --version
docker context ls
docker --context desktop-linux info --format '{{.OSType}}'
dotnet restore backend/PlayerPerformance.sln
dotnet build backend/PlayerPerformance.sln --no-restore
dotnet build backend/tools/PostgresCheck/PostgresCheck.csproj
npm.cmd --prefix frontend ci
```

On a fresh engine for this project, run:

```powershell
python scripts/postgres.py start --context desktop-linux
python scripts/postgres.py migrate
python scripts/postgres.py api --bootstrap
```

The launcher checks ownership and port 5433 before creation. It stores the application login in API User Secrets under `ConnectionStrings:DefaultConnection` and the separate administrator password in `.env.postgres-admin`, an ignored private file mounted as a Compose secret. The receipt at `.env.postgres-receipt` lets you retry interrupted preparation with the saved inputs. Keep it with the volume and `.env.postgres-target`. Existing resources require their original saved credentials. The native Windows PostgreSQL service can continue running on port 5432.

The empty staff store uses the masked bootstrap prompt. It asks for an email, name and temporary password and sends them once through a private pipe. Use `python scripts/postgres.py api` for later launches. Keep bootstrap values out of JSON, User Secrets, environment variables and command arguments. Run `migrate` explicitly after schema changes. API startup requires applied migrations.

In a separate terminal, start Vite:

```powershell
npm.cmd --prefix frontend run dev
```

Open `http://localhost:5173`. Vite proxies relative `/api` requests to the HTTP profile at `http://localhost:5051`. The production build keeps those relative paths. Its serving host routes `/api` to the API. You can check the native API separately at `/health/live` and `/health/ready`.

Public settings come from `backend/src/Api/appsettings.json` and `appsettings.Development.json`. Developer specific storage, import and key paths can be saved in API User Secrets when needed. Run with a separate Windows developer account for its profile boundary. Do not include the User Secrets file or administrator file in a source archive. The API, EF and guarded SQL check the actual connection fields, database OID and cluster identifier. Inherited PostgreSQL client settings and competing connection or target inputs cause refusal.

## Inspect and maintain

```powershell
python scripts/postgres.py status
python scripts/postgres.py logs
python scripts/postgres.py list
'SELECT current_database(), session_user;' | python scripts/postgres.py sql
python scripts/postgres.py restart
python scripts/postgres.py recreate
python scripts/postgres.py stop
```

Recreation records the outgoing container and validates its owner, volume, attachments and logins. You can repeat `recreate` with the same receipt if the command was interrupted. Keep the receipt when a resource differs and inspect the mismatch before attempting recovery.

Use the inspected container ID from the target record and the receipt's Docker context when you need a container client. Run `psql` interactively as `pp_admin` using `docker --context <context> exec -it <container-id> psql -X -U pp_admin -d postgres`. To rotate a password on a disposable target, enter `\password app_user` or `\password pp_admin` at the prompt. Update the matching private input before restarting. The persistent app input is the User Secrets connection and the persistent administrator input is `.env.postgres-admin`. A scratch run keeps its administrator and owner passwords beside its receipt. Prove the old password fails and the new password works over a password authenticated TCP connection. If the update fails after rotating in PostgreSQL, use the inspected administrator session to complete the matching private update or restore the former password.

For backups, use the same inspected container and its `pg_dump` command with an interactive password prompt. Save to a private path inside the container and copy the archive to a private directory with `docker cp`. Restore into a separately owned disposable database.

## Existing spec 0002 environments

Keep the compatible source snapshot and manifest described in spec 0003, the original receipt, and the legacy database inputs needed for recovery. Review the migration plan before attempting a cutover. The new launcher refuses an old receipt. Perform the cutover and rollback rehearsal on a disposable copy of the old setup at one canonical checkout path. Validate both logins and capture the cluster identifier, database OID, volume, migration history and a synthetic marker before replacement. Capture the previous presence or absence of each affected User Secrets key privately.

The retained dotenv examples apply to the compatible spec 0002 source used for rollback.

The existing private storage, import and key paths must be resolved from the old API content root before import. Preserve the application name that goes with the key ring. Keep rollback settings free of staff credentials. Validate the new mounted secret and original volume, history, marker and logins before retiring legacy inputs. An interrupted replacement needs the retained receipt and source for its current mount model. See the [migration plan](../specs/0003-application-configuration/index.md#migration-plan) for the order and identity checks.

## Disposable PostgreSQL

```powershell
python scripts/postgres.py start --scratch --context desktop-linux
# Use the receipt printed by start.
$receipt = 'C:\Users\you\AppData\Local\Temp\player-performance-pgtest-...\receipt.json'
python scripts/postgres.py migrate --receipt $receipt
python scripts/postgres.py test --receipt $receipt
python scripts/postgres.py cleanup --receipt $receipt
```

Each receipt owns a separate volume, Docker assigned port, passwords and private paths. You can overlap database only runs. Use the printed receipt to retry after interruption. Start and recreation refresh the scratch connection if the port changes. Stop the native API, browser and test processes for that receipt before cleanup. Cleanup refuses a missing receipt, changed ownership or foreign attachment and keeps the receipt for investigation.

The ordinary .NET suite skips the disposable tests. The explicit test command checks a new TRX result for an executed passing PostgreSQL case. You can run the exact legacy repair fixture on a separate empty scratch project using `python scripts/postgres_legacy.py --receipt $receipt`. It preserves the synthetic historical migration record alongside the current migrations. The combined implementation checks are available through `python scripts/postgres_self_check.py`.

## Staff sessions release note

Apply the `AddStaffSessions` migration before deploying the API and frontend together. Schedule the release outside match time. Staff will sign in again once because existing cookies have no server session record. Unsaved form entries can be lost during the change.

Add rate limiting for current password guesses during password change before release. The finding is deferred from Feature 2 GA closeout and still applies to release. [GA evidence and release conditions](../reviews/2026-12-24-staff-auth-ga-completion.md#release-conditions)

Rollback to an earlier build is blocked. Fix issues forward until Feature 19 proves a rollback build refuses every previously issued authentication cookie. [Spec 0006 migration plan](../specs/0006-server-side-session-records.md#migration-plan)

## Local checks before commit

```powershell
dotnet build backend/PlayerPerformance.sln --no-restore
dotnet format backend/PlayerPerformance.sln whitespace --no-restore --verify-no-changes
dotnet test backend/PlayerPerformance.sln --no-restore --no-build
npm.cmd --prefix frontend run build
npm.cmd --prefix frontend run lint
npm.cmd --prefix frontend run format:check
npm.cmd --prefix frontend run test
```

Use the official [Gitleaks 8.30.1 release](https://github.com/gitleaks/gitleaks/releases/tag/v8.30.1). Download the Windows archive and its release checksum file. Compare the archive's SHA256 from `Get-FileHash -Algorithm SHA256` against the matching upstream entry before extracting it.

```powershell
gitleaks.exe version
gitleaks.exe git --log-opts='--all --full-history' --redact=100 --no-banner --exit-code=23 .
gitleaks.exe git --staged --redact=100 --no-banner --exit-code=23 .
```

Use the staged command on the changes intended for the commit. Exit code 0 means no finding, 23 means a finding, and any other nonzero code signals a scanner error. In a disposable Git repository, stage a synthetic detecting fixture, confirm code 23, remove it from the scratch index and confirm code 0. Keep only redacted results. Record an actual exposure by location and kind and revoke or rotate the credential.
