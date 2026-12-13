# 0002. PostgreSQL Docker development environment

**Date**: 2026-11-24

**Status**: Superseded by [0003](../0003-application-configuration/index.md)

The [PostgreSQL verification report](../../reviews/2026-11-29-application-foundation-postgresql-verification.md) and compatible rollback procedure remain historical references.

## Summary

Run the local development database in Docker so a Windows developer can build, run, verify, and inspect Player Performance without a native PostgreSQL server or client. Use PostgreSQL 18.7, the same major version used for the verified migration baseline. Start with an empty Docker database and keep the existing Windows database and installation in place.

## Requirements

A developer must be able to start the database, apply the existing schema explicitly, and run the API and browser app as native processes. Each development or scratch run must have one verified database target for all writers and explicitly owned Docker resources. A verifier must be able to repeat the workflow with synthetic data and safely recover cleanup after an interruption.

| ID | Acceptance criterion and evidence |
|---|---|
| AC-1 | From a Windows checkout, start only `postgres:18.7-trixie` using the canonical Compose invocation. Record the server version, data directory, `127.0.0.1:5433` mapping, and inspected ownership of the container, network, and volume. Recheck port availability before first startup. An occupied port or unexpected resource collision fails before creation. Conflicting ambient Compose settings cannot redirect the invocation or change unrelated resources. |
| AC-2 | Provision `player_performance` with `app_user` as owner and verify the role lacks superuser, role creation, database creation, replication, and row security bypass privileges. The EF CLI, native API, and PostgreSQL test host validate the effective Npgsql connection against the same run contract. Missing, ambiguous, and mismatched targets fail before migrations, bootstrap, or test writes. Negative trials with conflicting inherited connection settings and wrong endpoints or instance identities leave both the expected and unintended targets unchanged. Missing administrator credentials fail Compose configuration, and evidence excludes secrets. |
| AC-3 | On a validated empty database, prove that API startup leaves the schema empty. Apply migrations explicitly as `app_user` and compare the 22 baseline discoveries with live history, including venue and opponent repair, Identity, and assignments. In a separate validated scratch run, reproduce the exact legacy fixture in this spec and verify its repaired tables, constraints, indexes, and preserved history. A repeat update to either database applies zero migrations. |
| AC-4 | After migrating, start ASP.NET Core and Vite natively. The API uses its existing first admin bootstrap for a synthetic local administrator. Verify liveness and readiness return 200 and Chromium reaches the native API. During a database outage, keep the running API live, verify readiness returns 503, and verify readiness returns to 200 after the database recovers. |
| AC-5 | Create a synthetic fixture in the development database and verify it and the migration history survive a database restart and a container recreation with a new container ID. Routine stop and removal of the Compose project container preserve the named volume. |
| AC-6 | A real PostgreSQL verification or integration run uses a unique Compose project, private volume, Docker assigned loopback port, and synthetic data. Prove two overlapping runs receive different ports and volumes and exercise a real Npgsql read and write through the opt in factory. Verify cleanup after success, handled failure, and interruption using recorded ownership. A missing receipt, ownership mismatch, or foreign attachment prevents deletion. The persistent development volume, unrelated resources, and regular InMemory and host configuration tests are preserved. |
| AC-7 | The Windows setup guide covers canonical Compose commands, effective target validation, explicit migration, native application startup, inspection using container tools, stop, troubleshooting, a minor image update, and scratch verification and recovery. It requires no native PostgreSQL client or native database access. |
| AC-8 | Fresh setup uses only synthetic data. Record the native service state and unrelated Docker resource identifiers before and after verification. Preserve the native service, its data, and unrelated Docker resources. Track inherited failures separately from the eight enhancement criteria. |

## Decision

Run the new PostgreSQL 18.7 Docker instance alongside the native installation, prove the application against it, and switch the project's documented development target to Docker. Use the existing ASP.NET Core, React/Vite, PostgreSQL, EF Core, Npgsql, and migrations. The accepted project authority and local version evidence support this decision ([basis](rationale.md#rationale)).

This specification covers local development and verification for existing Feature #1, Application foundation, at GA depth. Production deployment, baseline defects, application dependency upgrades, domain schema changes, and UI design changes are outside its scope.

## Feature design

### Development database

- Use a repository root `compose.yaml` with project name `player-performance` and service `db`. Use the default Compose network and project scoped volume key `postgres-data`. Mount the volume at `/var/lib/postgresql` and use the image default data directory `/var/lib/postgresql/18/docker`.
- Publish container TCP port `5432` on IPv4 loopback. The development environment selects `5433`. The scratch environment file explicitly sets `PP_POSTGRES_HOST_PORT` to an empty value to request a Docker assigned port. Resolve the resulting binding with the canonical Compose invocation and Docker inspection. Require exactly one mapping on `127.0.0.1`.
- Initialize the cluster with `POSTGRES_USER=pp_admin`, `POSTGRES_DB=postgres`, `POSTGRES_HOST_AUTH_METHOD=scram-sha-256`, and a required `POSTGRES_PASSWORD` from the ignored root `.env`. Pass only the PostgreSQL settings the container needs. Commit a root `.env.example` with variable names and an empty required secret.
- After cluster startup, use `docker compose exec db` with the container's `psql` and `pp_admin` to create the login `app_user` with ordinary role privileges, set its separate password through a prompt, and create `player_performance` owned by that login. Check the role and database before provisioning and report mismatches for manual correction. Preserve provisioned data on reruns. Changing a local environment file alone does not rotate an initialized role password. Rotate through `psql` and update the matching local configuration together.
- Store the development application connection in ignored `backend/.env`. Update the backend example connection target with a password placeholder. Keep the cluster administrator password separate from the API and EF connection. Use distinct generated local passwords and keep secrets out of Vite settings, printed connection strings, shell history, and reports.

### Compose invocation and resource ownership

Use these PowerShell command prefixes from the checkout for every Compose operation, including status, startup, inspection, image updates, and shutdown. Resolve `$repoRoot` to the absolute checkout path, `$dockerContext` to the selected local Linux Docker context, and `$runEnv` to the current scratch run's absolute environment file path. Append the required subcommand and its arguments.

```powershell
docker --context $dockerContext compose --project-directory $repoRoot --file (Join-Path $repoRoot 'compose.yaml') --project-name player-performance --env-file (Join-Path $repoRoot '.env')
docker --context $dockerContext compose --project-directory $repoRoot --file (Join-Path $repoRoot 'compose.yaml') --project-name $scratchProject --env-file $runEnv
```

Run in a dedicated process environment. Clear inherited `COMPOSE_*`, Docker endpoint and TLS overrides, and variables consumed by Compose interpolation, including `PP_POSTGRES_*` and `POSTGRES_PASSWORD`. The explicit project file, project name, environment file, directory, and Docker context control selection. Validate the resolved model without printing secrets. Confirm it contains only the expected service, default network, and named volume.

Before creation, record the Docker context and engine ID, checkout path, project name, absolute Compose and environment file paths, and a generated ownership token in a private local receipt. Store the development receipt as an ignored root `.env.postgres-receipt` and scratch receipts in their private run directories. Place the token in the explicit environment file as `PP_POSTGRES_OWNER_ID` and label the container, network, and volume `com.player-performance.owner` with that token. Check both Compose project and service, network, or volume labels as applicable. Record the observed container and network IDs, exact volume name, attachments, and mount destination as resources appear.

Inspect both expected resource names and all resources with the project label before creation. A new project must have no matching resources. Reuse in development or recovery after interruption requires the receipt, matching engine, expected names and labels, and matching IDs when previously recorded. Refuse extra resources, foreign attachments, an unexpected volume mount, or any ownership mismatch. When startup fails partway, the precreation receipt and ownership labels identify resources created before the IDs could be recorded.

### Effective database target

Create one target record for the development session or scratch run from the inspected `db` container, its expected network and volume, and its published mapping. It records the project and resource identities, literal host `127.0.0.1`, mapped host port, database `player_performance`, login `app_user`, PostgreSQL cluster system identifier, and database OID. Obtain the identifier and OID from a `pp_admin` query inside the verified container. In the app database, grant `app_user` execute on `pg_catalog.pg_control_system()` for the identity check. Keep cluster privileges with `pp_admin`.

Use one Npgsql connection value from the explicit development file or current scratch credentials. Write the expected target metadata to a private session file and pass its absolute path to all three consumers in `PLAYER_PERFORMANCE_POSTGRES_TARGET_FILE`. The file contains no password. Before launch, reject conflicting inherited connection or target settings and clear equivalent aliases, including prefixed ASP.NET Core connection string variables and PostgreSQL client defaults, in the child process. Set `ConnectionStrings__DefaultConnection` explicitly after sanitizing. That value takes precedence over the Development dotenv fallback. The documented launch path rejects EF `--connection` and application command line overrides for this key. The scratch test entry point passes the same connection value and expected target to its dedicated factory. Keep credentials in the selected private inputs and process environment.

Validate the actual `AppDbContext` Npgsql connection for the EF CLI, native Development API, and opt in integration test host using one shared local check. Before opening it, require a single explicit host, port, database, and user that match the target record. Reject duplicate or ambiguous target settings, multi host or failover routing, and missing metadata. On each open, run a read only probe on that same connection before EF can issue commands. Compare `current_database()`, `session_user`, `current_user`, the database OID from `pg_catalog.pg_database`, and `system_identifier` from `pg_catalog.pg_control_system()` with the expected target. The Development API opens and validates its context before invoking first admin or team bootstrap. EF validates before any migration command can write. The test host validates before fixture writes, and fixture SQL outside EF uses the same check before writing. Report only the mismatch category and safe target metadata. The production connection path stays outside this decision.

### Startup and administration

Use TCP `pg_isready -h 127.0.0.1 -p 5432 -U pp_admin -d postgres` inside the container. The TCP check waits for the permanent server and reports connection readiness. Append `config --quiet` to the canonical Compose prefix to validate without printing resolved secrets. After pulling the image, append `up --wait --wait-timeout 60 db`. Inspect service status and logs if startup times out. Check authenticated application login and migration state separately.

After establishing the effective database target, run the following from `backend/` in its dedicated PowerShell process. Use the same target for EF and native startup.

```powershell
$env:ASPNETCORE_ENVIRONMENT = 'Development'
dotnet ef migrations list --project src/Infrastructure/PlayerPerformance.Infrastructure.csproj --startup-project src/Api/PlayerPerformance.Api.csproj
dotnet ef database update --project src/Infrastructure/PlayerPerformance.Infrastructure.csproj --startup-project src/Api/PlayerPerformance.Api.csproj
dotnet run --project src/Api/PlayerPerformance.Api.csproj --launch-profile http
```

For a new user store, supply the existing `Bootstrap__FirstAdmin__*` settings locally with synthetic credentials before starting the API. Use the existing profile at `http://localhost:5051` and set the local browser API URL for this verification to that address. Start Vite on `http://localhost:5173`. Use the two existing health routes `/health/live` and `/health/ready`, and the browser request to `/api/auth/session`. No new schema or endpoint is needed.

Use the canonical development prefix with `ps`, `logs db`, `stop db`, and `exec db` for container provided `psql`, `pg_dump`, and `pg_restore`. Use the database owner for routine app database inspection. Create binary backups with the container tool's file output and copy the archive with Docker to a private location outside the repo. The development workflow preserves the named volume on shutdown and recreation.

### Disposable PostgreSQL runs

Reuse the Compose definition and image pin. Each run gets a name beginning with `player-performance-pgtest-` followed by a generated UUID rendered without separators. Under a private temporary directory, create the explicit Compose environment file with the empty host port, generated administrator password, and receipt token. Provision the database owner with an independent password for that run. Use a run specific storage root, import working directory, and key ring for native API verification.

The opt in xUnit path selects `Category=PostgreSql` in the existing integration project and consumes the same vetted connection through `PLAYER_PERFORMANCE_POSTGRES_TEST_CONNECTION` and the same expected target record. Have its dedicated factory use the existing `TestApplicationFactory` setup and replace its port 1 placeholder via a connection setting seam in that base setup. Keep `UseInMemoryDatabase` false for this factory and supply the connection and guard settings before `Program` registers infrastructure. The existing base factory keeps its port 1 default and the Identity factory retains its InMemory replacement. PostgreSQL tests report as skipped in a normal run without scratch settings. Explicit opt in fails on missing settings, failed provisioning or validation, failed tests, or zero executed cases. Require an executed case that confirms migration history and exercises a real Npgsql read and write through the test host.

Stop the run's native processes before cleanup. For normal or interrupted cleanup, load its private receipt, verify the exact scratch project name and selected Docker engine, and recheck names, labels, recorded IDs, mounts, and attachments. Only consider the expected scratch `db` container, default network, and `postgres-data` volume. Accept already absent resources during recovery. If any remaining resource fails ownership checks or has a foreign attachment, leave the resources and receipt in place and report the mismatch. Once verified, stop and remove the container by ID, remove its network by ID, and remove its volume by exact name after rechecking its ownership and that no container references it. Use the explicit Docker context for these targeted operations. Use no project wide volume deletion, force removal, or pruning. Remove the private run inputs only after cleanup succeeds. The runbook gives the receipt path and the recovery procedure.

### Legacy migration repair fixture

Run this AC-3 scenario in a new scratch project and validate the effective target before the CLI or any fixture SQL. Keep it separate from the clean migration run. Reuse the owner connection contract for the fixture query and insert.

1. Run the explicit EF update targeting `20260710152754_AddStaffUsersTeamScopeLifecycle`. At the baseline revision the exact applied chain is the following seven migrations.

   ```text
   20260709232300_AddIdentityFoundation
   20260710120000_InitialPersistenceBaseline
   20260710124807_AddStaffAccessProfiles
   20260710125149_AddStaffAccessProfileUserForeignKey
   20260710131639_AddSettingsSeasonsAndCompetitions
   20260710143906_AddTeamsSelections
   20260710152754_AddStaffUsersTeamScopeLifecycle
   ```

2. Confirm both `public.venues` and `public.opponents` are missing, along with their primary keys and normalized name indexes. Confirm the repair migration is absent from history. Insert exactly the synthetic history row `20260711110000_AddVenuesAndOpponents` with `ProductVersion` `8.0.10` into `public."__EFMigrationsHistory"`. Verify the eight starting rows and the two absent tables before the update.
3. Update explicitly to the current head. Verify `public.venues` and `public.opponents` each have required UUID `"Id"`, `name` and `normalized_name` as required `varchar(120)`, required `is_archived` defaulting to false, and required `created_at_utc` and `updated_at_utc` as timestamps with time zone. Check `"PK_venues"` and `"PK_opponents"` on `"Id"`, and unique indexes `"IX_venues_normalized_name"` and `"IX_opponents_normalized_name"` on `normalized_name`. Confirm `public.player_team_assignments` exists.
4. Compare post update history with the starting snapshot and EF discovery. Preserve the seven original rows and the synthetic row, record `20260711082629_RepairVenuesAndOpponentsSchema` exactly once, and expect the 22 discovered IDs plus the synthetic ID at the baseline revision. Confirm zero pending migrations and repeat the explicit update with zero applied migrations.

### Value sourcing

| Value | Source |
|---|---|
| PostgreSQL release, data directory, and mapped address | SQL server settings and Docker inspection. The development port is set by the confirmed decision. Docker assigns the scratch port. |
| Effective connection and instance | The selected private connection input feeds all three consumers. The inspected mapping and administrator query inside the owned container supply the expected values. The actual Npgsql connection supplies the observed values and its role catalog supplies privileges. |
| Applied migration IDs, repair schema, and repeat result | EF CLI discovery and output, live migration history and PostgreSQL catalogs, and the exact synthetic fixture in this spec. |
| Native application behavior | The existing HTTP profile, the configured Vite origin, Chromium observations, and live API health responses. |
| Resource isolation and cleanup | The precreation receipt and Docker engine, project, ownership labels, IDs, mounts, and attachments from inspection. Compare identifiers before and after cleanup. |

### Critical verification scenarios

- Start the defined project with a port already occupied by a disposable test listener or with the administrator secret missing. Verify clear failure, then prove a healthy start, owner login, ownership, and restricted role attributes. Covers AC-1 and AC-2.
- Set conflicting ambient Compose file, project, environment file, and interpolation variables that point at an unrelated disposable project. Verify the canonical commands select the intended project and leave the unrelated project intact. Separately occupy an expected name with a resource carrying a different ownership label. Verify startup refuses it before creating any resources. Covers AC-1 and AC-8.
- For EF, the native API, and the PostgreSQL test host, try conflicting inherited settings, missing target metadata, a wrong host, port, database or user, and a different cluster identity with otherwise matching connection fields. Use disposable targets for every negative trial. Compare migration history, schema, and relevant bootstrap and test tables before and after. Verify each entry point rejects the attempt and neither target receives writes. Covers AC-2, AC-3, AC-4, and AC-6.
- Start the native API against an empty database and inspect the schema after startup fails. Apply and repeat migrations, then verify the existing API and browser flow. Stop the scratch database while the API runs and observe liveness and readiness through recovery. Covers AC-3 and AC-4.
- Prepare and run the separate legacy migration repair fixture. Verify exact starting history, absent objects, repaired catalog definitions, preserved history, and a repeat with zero pending migrations. Covers AC-3.
- Insert a synthetic venue with a unique fixture name into the existing `venues` table. Query that row and migration history after a restart and a recreation with a new container ID. Covers AC-5.
- Overlap two database only scratch runs, complete a real provider test on one, and cause a handled failure on the other. Simulate an interruption after resource creation and recover cleanup using the receipt. Also try cleanup with a missing receipt and a foreign attachment or changed ownership, then prove deletion was refused. Verify the development volume, native service, and unrelated resources are preserved. Run browser verification at the documented application ports in a separate invocation. Covers AC-6 and AC-8.
- Walk the Windows setup guide with the selected Compose project and container provided tools only. Covers AC-7.

## Migration plan

**Strategy**. Bring up the empty Docker database alongside the existing Windows service.

**Phases**. First record ownership and prove the Docker target through the guarded connection and negative cases. Then update the documented development target to Docker and use the canonical launch path for future native app sessions.

**Rollback**. Stop the Docker backed native app session and preserve its Docker volume. Keep the prior checkout and its private connection settings available for a deliberate rollback outside this workflow.

**Risks**. Inherited connection settings can redirect writes, and inherited Compose settings or a name collision can redirect resource operations. Use the effective connection check and the ownership receipt before proceeding. An interrupted run or failed ownership check may require manual inspection. Data written into Docker after the switch stays in its volume and would require an explicit transfer to reach the former target.

The approved transition imports no native data. If a later decision calls for a copy, record the exact source database, extensions, ownership, and locale first. Use PostgreSQL 18 logical backup tools and restore to a separate empty Docker database with compatible roles. Verify migration history, representative row counts, ordering and uniqueness, and the private files referenced by database records before switching. Coordinate any write pause and preserve both the source and the verified backup.

## Build plan

1. **Prove the path from empty PostgreSQL to the browser.** Add the Compose service, canonical invocations, ownership preflight, and local configuration examples. Check the port, start PostgreSQL, provision the owner, and validate the effective EF and API connection before migrations and bootstrap. Prove the native Vite path and the negative connection and Compose selection cases for development. This establishes AC-1 through AC-4 and the transition boundary in AC-8.
2. **Prove persistence and recovery.** Verify the marker and migration history after restart and recreation. Exercise readiness loss and recovery on the isolated database, and document expected outcomes for port conflicts, missing credentials, and startup before migrations. This closes AC-1, AC-3 through AC-5, and AC-8.
3. **Prove repeatable isolation and hand over the guide.** Wire the opt in Npgsql factory to the same target and check its rejected connection cases. Exercise overlap, interrupted recovery, and refused cleanup. Run the exact legacy fixture, compare schema and preserved history, and verify zero pending migrations. Capture GA evidence and document the commands and recovery steps. This closes AC-2, AC-3, and AC-6 through AC-8.

Record each criterion with observed versions, redacted output, SQL results, health statuses, and browser evidence. Run the relevant existing suites for regressions. Preserve the baseline's five failures and one unrun check as inherited results when they are outside this enhancement. A new failure in the development path blocks this enhancement's verification.

## Consequences

- Developers gain a reproducible PostgreSQL version and can operate the local database without a native server or client. A running Docker Engine with Linux containers, disk space for the image and volume, and per checkout local credentials become part of setup.
- Each scratch run has separate data and can run alongside development. The runtime identity probe adds a read to each opened connection. The ownership receipt adds local state and must be retained for interruption recovery.
- Pin an explicit minor and Debian variant for both development and scratch runs. Review each PostgreSQL 18.x release and update promptly for security fixes. Read its instructions for any required index repair or other maintenance. After changing the tag, append `pull db` to the canonical Compose prefix and repeat the disposable migration and API checks. Back up development data that must be recoverable. Record the planned container replacement in the development receipt and use the canonical prefix with `up --wait --force-recreate db`. Verify the replacement's ownership, original volume and database identity before recording the new container ID. Plan a major change separately with a tested restore path.
- The native service and data remain available. The application schema and node and .NET development entry points are preserved.

## Follow-up

- After focused independent rechecking and engineer confirmation, hand off with `/scope link confirmed spec for feature 1: docs/specs/0002-postgresql-docker-development/index.md`. The scope workflow links this enhancement to the existing Application foundation entry and records its build milestones and GA closing checks.
- Use `/develop` after the scope handoff. Close the enhancement through `/check verify`, `/test`, `/check review`, and `/document`. This specification remains Proposed at this review stage. Advance it through the build lifecycle as implementation and verification justify.

## Rationale

See the [decision record and official sources](rationale.md).
