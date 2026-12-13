# PostgreSQL Docker development decision record

## Context

On branch `chore/application-foundation` at `55528a6`, the backend example targets native PostgreSQL at `localhost:5432`. The ASP.NET Core API reads `backend/.env` in Development and configures EF Core through `UseNpgsql`. Startup accesses the staff tables for first admin bootstrap. Schema creation is an explicit EF CLI step. The regular integration project uses an EF Core InMemory provider for many Identity tests and an unreachable PostgreSQL endpoint for host configuration checks. Those tests offer different coverage from real migrations and relational queries. (basis: backend guidance and source)

The GA baseline report for this checkout records 17 passes, five failures, and one unrun check. EF discovered and applied 22 migrations to disposable PostgreSQL 18.4 and found zero pending on repeat. The separate legacy fixture applied seven migrations through `20260710152754_AddStaffUsersTeamScopeLifecycle`, inserted the synthetic `20260711110000_AddVenuesAndOpponents` history row with version `8.0.10`, and observed both tables absent before the update. The upgrade log shows the repair applying. The resulting catalog confirmed the two tables and player assignments, and the selected history still contained the synthetic row. The proposed legacy check adds full catalog and history assertions and its own repeat update. The reported API origin mismatch, malformed JSON status, browser error normalization, formatting, light theme, and unrun authenticated Nuqs check remain baseline evidence. Current scope sets Feature #1 to GA. (basis: scope, inventory, baseline verification, Accepted spec 0001)

On November 24, 2026, Docker Engine 29.7.2 and Compose 5.5.1 were available in the Windows 11 environment. The Linux Docker context answered read only checks. The native `postgresql-x64-18` service was running and Windows showed a listener on TCP `5432`. A loopback socket successfully bound to `127.0.0.1:5433` and released it. That port was outside the Windows IPv4 TCP exclusions and absent from Docker's published ports. No Compose resources were found with the proposed `player-performance` project label. These observations describe the check time. (basis: architecture host checks)

## Options considered

| Approach | Benefits | Costs and risks |
|---|---|---|
| Keep the Windows server and improve its setup guide | Reuses the current service, installation, and local data. | Keeps the setup dependent on a Windows PostgreSQL installation and client tools. Isolated verification still needs separate provisioning. (basis: backend guidance and source) |
| Start Docker beside the native installation and switch the development target after verification | Makes PostgreSQL and its tools reproducible. Starts with synthetic data and preserves a reversible connection switch. The other services on this workstation keep their resources. | Requires Docker availability and disk space. The port, volume, credentials, and readiness behavior become part of development setup. (basis: Compose isolation and port publishing) |
| Replace the Windows installation directly | Would leave one server to operate. | Requires controlling an existing service and resolving its data retention during cutover. It risks unrelated users of the native instance and conflicts with the approved preservation boundary. (basis: architecture host checks and engineer confirmation) |

### PostgreSQL major versions

The PostgreSQL Global Development Group supports each major for five years with security and maintenance releases. The versioning policy has one lifecycle for each major, with no separate LTS channel. The table records the current minors and official image tags as of November 24, 2026. (basis: PostgreSQL versioning policy, release notes, and Docker Official Image)

| Major | Current minor | First release | Final supported release date | Official image | Application and maintenance tradeoff |
|---|---|---|---|---|---|
| 18 | 18.7 | Sep 25, 2025 | Nov 14, 2030 | `postgres:18.7-trixie` | Over a year in release. This major has direct baseline evidence on 18.4 and roughly four years of remaining support. A future logical transfer from native 18 stays within the major. Review 18.7 instructions for possibly affected indexes on existing clusters. |
| 17 | 17.12 | Sep 26, 2024 | Nov 8, 2029 | `postgres:17.12-trixie` | The strongest alternative for fresh data given its release history and likely compatibility with the inspected schema. It needs an earlier major upgrade than 18. A future transfer from native 18 would be a downgrade. |
| 16 | 16.16 | Sep 14, 2023 | Nov 9, 2028 | `postgres:16.16-trixie` | Mature and likely compatible with the inspected schema. Roughly two years of support remain and a future transfer from native 18 has the same downgrade caveat. |
| 19 | 19.0 | Nov 19, 2026 | Nov 19, 2031 | `postgres:19.0-trixie` | Five days into general availability at decision time. It gives the longest support runway and would require a major upgrade for retained data. Its release changes string settings and some JSON behavior, and the inspected application has no observed requirement for those changes. It lacks equivalent runtime evidence for the current stack. |
| 15 | 15.20 | Oct 13, 2022 | Nov 11, 2027 | `postgres:15.20-trixie` | Mature and likely compatible with the inspected schema. About one year of support remains, bringing maintenance forward. A future transfer from native 18 has the same downgrade caveat. |

The official images for 18 and 19 put the named volume at `/var/lib/postgresql` with data under the major specific directory. The usual volume target for 15, 16, and 17 is `/var/lib/postgresql/data`. Logical dump and restore supports a transfer between Windows and Linux. A `pg_dump` client cannot dump a newer major than its own, and PostgreSQL does not guarantee loading a dump into an older major. Locale and collation behavior can differ even on the same major across platforms. (basis: Docker Official Image, PostgreSQL backup and collation guidance)

## Rationale

The restored API resolves EF Core and the Npgsql EF provider at 8.0.10, with Npgsql driver 8.0.5. The provider assumes PostgreSQL 14 or later. Existing migrations and mappings use established DDL, UUIDs, dates, timestamps, `jsonb`, and partial indexes. The inspected provider setup leaves the server compatibility setting at its default. These facts support compatibility for the candidates, with application evidence strongest for major 18. PostgreSQL 18 also introduces protocol 3.2 while keeping the older protocol available. The remaining proof is specific to the 18.7 container, its credentials, and the actual application queries. No dependency change is justified by the evidence. (basis: restored NuGet assets, backend source, Npgsql EF provider notes, PostgreSQL protocol and release notes, baseline verification)

PostgreSQL 18.7 offers the best balance of established behavior, observed compatibility, remaining support, and a simpler future transfer if native data is ever requested. The selected minor incorporates PostgreSQL maintenance and security fixes beyond the observed 18.4 baseline. The engineer confirmed the 18.7 Trixie tag, loopback port 5433, dedicated database owner, disposable Compose projects, and a fresh Docker database with the Windows data preserved in place. (basis: PostgreSQL lifecycle and release notes, Docker Official Image, architecture host checks, engineer confirmation)

### Independent review resolutions

- **Major 1, effective database target**. The connection text alone establishes where a client intends to connect. The guarded path also compares the cluster identifier and database OID on the connection that EF will use. The expected identity comes independently from inside the inspected container. The narrow function grant supports this check with the existing ordinary owner role and leaves the application schema empty before migrations. The dedicated factory replaces only the PostgreSQL test path's placeholder and uses the same check as the CLI and native API. (basis: backend source, test host configuration, PostgreSQL system information functions, engineer confirmation)
- **Major 2, Compose resource ownership**. An explicit project name, file, environment file, and context make selection reproducible. A receipt and ownership token cover name collisions and partial creation. Inspecting attachments and removing named resources individually gives recovery a bounded deletion target. (basis: Compose project isolation, architecture host checks, engineer confirmation)
- **Minor 1, legacy repair fixture**. The starting history and synthetic row come from the recorded baseline harness. The current migration source supplies the expected column, key, and index definitions. The full history comparison and repeat update are acceptance expectations for the new environment. (basis: archived legacy fixture and migration source, engineer confirmation)

## References

### Project sources and evidence

- [Application foundation scope](../../scope/foundations-and-access.md)
- [Accepted spec 0001](../0001-project-context-authority.md)
- [Backend guidance](../../../backend/AGENTS.md), [provider registration](../../../backend/src/Infrastructure/DependencyInjection.cs), and [test host configuration](../../../backend/tests/IntegrationTests/TestApplicationFactory.cs)
- [As built feature inventory](../../reviews/2026-11-23-as-built-feature-inventory.md)
- Local baseline verification report and EF logs under `TEMP_ROOT/scratch-run-23/`
- Archived legacy fixture and results in that directory in `upgrade.py`, `upgrade-base.log`, `upgrade-simulated-history.log`, `upgrade-to-head.log`, and `upgrade-schema.log`
- [Original venue and opponent migration](../../../backend/src/Infrastructure/Persistence/Migrations/20260711110000_AddVenuesAndOpponents.cs) and [repair migration](../../../backend/src/Infrastructure/Persistence/Migrations/20260711082629_RepairVenuesAndOpponentsSchema.cs)
- Restored dependency evidence in local `backend/src/Api/obj/project.assets.json`
- Engineer confirmation and read only architecture host checks on November 24, 2026

### Official sources

- [PostgreSQL versioning policy](https://www.postgresql.org/support/versioning/) and [release archive](https://www.postgresql.org/docs/release/)
- [PostgreSQL 18.7 release notes](https://www.postgresql.org/docs/18/release-18-7.html) and [PostgreSQL 19 release notes](https://www.postgresql.org/docs/19/release-19.html)
- [PostgreSQL 18 wire protocol](https://www.postgresql.org/docs/18/protocol-overview.html) and [Npgsql EF Core 8 release notes](https://www.npgsql.org/efcore/release-notes/8.0.html)
- [PostgreSQL Docker Official Image](https://hub.docker.com/_/postgres), [Compose project isolation](https://docs.docker.com/compose/how-tos/project-name/), and [Docker port publishing](https://docs.docker.com/engine/network/port-publishing/)
- [PostgreSQL dump](https://www.postgresql.org/docs/18/app-pgdump.html), [restore](https://www.postgresql.org/docs/18/app-pgrestore.html), and [collation](https://www.postgresql.org/docs/18/collation.html)
- [PostgreSQL system information functions](https://www.postgresql.org/docs/18/functions-info.html)
