# Application foundation build evidence

November 29, 2026. These are implementation checks for spec 0003. The GA verification checklist remains open.

## Local suites

| Check | Before edits | After edits |
|---|---|---|
| .NET solution build | Passed | Passed with zero warnings and errors |
| Ordinary xUnit | 112 unit and 49 integration passed. Disposable case skipped. | 112 unit and 51 integration passed. Disposable case skipped. |
| .NET whitespace | Six existing findings | The same six findings |
| Frontend build and lint | Passed | Passed |
| Vitest | 24 passed | 24 passed |
| Frontend formatting | Existing finding in `frontend/AGENTS.md` | The same finding |

The two added xUnit cases bind synthetic Production configuration without opening infrastructure and check rejection of Local storage, unsafe keys and malformed proxy settings.

## Disposable PostgreSQL

Two owned PostgreSQL 18.7 projects overlapped with separate volumes and loopback ports. A saved preparation receipt resumed using its existing administrator input. Development API startup on the unmigrated store failed with no schema writes. The clean run applied 22 migrations. The independent historical fixture finished with 23 records and preserved the venue and opponent repairs and player assignments. Repeating the updates applied zero migrations. The explicit Npgsql test wrote, read, and removed a venue through the real test host.

Direct EF, API and test launches rejected incorrect or absent target inputs and client fallback settings. An explicit EF connection override pointing at the other scratch port failed. The checked schemas and row counts were unchanged. Cleanup rejected a missing receipt, changed owner and foreign attachments. The same native API stayed live during the database outage, reported 503 readiness, and returned to 200 after restoration.

An independently created foreign container under the expected disposable name blocked startup before any credentials, network or volume were created. The persistent spec 0002 development database occupied the fixed port 5433 throughout this work. Fresh persistent provisioning on a free engine remains unverified. Disposable checks used Docker assigned ports.

The disposable credential checks refused a missing administrator file and a bad saved owner password. Both PostgreSQL passwords were rotated, and TCP rejected the old passwords and accepted the new ones. An interrupted replacement resumed from its receipt while the former port was held by a test listener. The new container and port retained the volume, database identity and migration history.

## Fresh persistent startup follow up

The `default` and `desktop-linux` Docker contexts reported the same Linux engine ID. That engine already hosts `player-performance-db-1`, `player-performance_default` and `player-performance_postgres-data` for spec 0002. The existing container was healthy on `127.0.0.1:5433`, and the native Windows PostgreSQL service was running.

A separate temporary checkout used the spec 0003 launcher to prepare a fresh ownership receipt and run its real ownership preflight against that engine. The launcher returned `container ownership mismatch.` before any credential preparation or Docker resource creation. Stopping the original container would release the port while leaving the names and ownership of all three resources in place. Both retained rollback files matched the SHA256 digests recorded in spec 0003. The original project stayed online throughout the preflight.

At this preflight, the existing project prevented a clean AC-1 run on the available engine. The engineer subsequently authorized the reset below.

## Authorized persistent reset and fresh startup

The spec 0002 launcher from the checksum verified rollback capture matched the old receipt, exact mount, network and volume attachments, live cluster and database identity, and both old logins. The reset removed the inspected container, network and volume by their recorded identities, then removed only the old receipt and target records. The two legacy private dotenv files stayed in place, and any nondefault supported private paths were carried into User Secrets. The rollback archive, manifest and earlier evidence were retained.

From the empty project boundary, a test listener on port 5433 caused refusal before credential preparation or Docker creation. After releasing that port, a controlled interruption left an administrator secret and preparation receipt with no Docker resources. The resumed launcher reused that secret, generated the independent application credential, and saved it through the native User Secrets CLI before Docker creation. The normal start command reused both credentials and authenticated the restricted database owner against a new PostgreSQL 18.7 cluster on `127.0.0.1:5433`.

With the volume initialized, missing and incorrect saved credentials were refused. The container identity, database catalog and stored role authentication state matched before and after the refusals. The API rejected startup against the unmigrated database with the application schema still empty. Explicit EF migration applied 22 records, with zero pending on repeat.

An inspected container recreation changed the container ID and kept the new volume, database identity, loopback port, both credentials and migration history. A synthetic marker survived recreation and was removed after the check. Both staff tables were empty before the interactive bootstrap. The unrelated Docker container, network and volume inventories matched before and after, and native Windows PostgreSQL remained running.

This run exposed a Windows PowerShell module load failure in the User Secrets permissions check. The launcher now reads Windows access rules through the native .NET filesystem APIs. The restricted profile passed and an isolated fixture with an additional allow rule was refused. The repaired scripts passed compilation and the redacted local secret scan.

The .NET solution and guarded SQL helper restored and built successfully. The frontend installed from its lockfile and built successfully. npm reported 36 dependency advisories during installation, including one critical advisory.

The engineer completed the masked Windows bootstrap privately. The native API returned 200 from both `/health/live` and `/health/ready` on port 5051. Guarded SQL observed one active staff user with required password change, one ADMIN access profile, and 22 migration records. The verification recorded no credential or user identity values.

In a fresh Chromium context, a visit to `http://localhost:5173/players` reached `/sign-in` and displayed the staff sign in heading. The real `GET http://localhost:5173/api/auth/session` returned 200 with an unauthenticated session through the Vite proxy. The new database, API and Vite processes were available at handoff. The remaining build milestone and its parent checklist item are complete. The GA verification checklist remains open.

## Cutover and interrupted rollback

Both recorded SHA256 hashes and all 456 source files matched the compatible spec 0002 capture. Its original launcher applied the migration chain and the native API initialized a synthetic account on a disposable project. The successor replaced only the inspected container. It found the same volume, cluster identifier, database OID, 22 migration records and synthetic marker.

The successor launched from a different working directory. It loaded the absolute private path overrides from an isolated User Secrets profile and accepted a CSRF cookie created by the old API. After the successor container was removed, rollback resumed from the retained replacement state. The archived launcher created a replacement with the old mount model, and the old API returned a healthy readiness result and accepted the existing session. The volume, cluster, database, history and marker matched the initial record. The rehearsal removed its disposable Docker resources.

## Local bootstrap

An empty migrated scratch database rejected independent bootstrap inputs from JSON, User Secrets, inherited process settings and command arguments. A bootstrap switch with no pipe also failed. The rejections left both Identity tables empty and omitted the supplied marker values from output.

A private pipe created one active staff user and one ADMIN access profile. A login without CSRF failed, a login with the issued token succeeded, and malformed JSON returned a 400 ProblemDetails response. The protected settings request returned the password change gate. An ordinary API relaunch accepted the same account without bootstrap.

On a separate migrated scratch database, the Windows console cancellation exited at the password prompt and left both staff tables empty. A subsequent interactive run omitted the synthetic password from terminal output and started a ready API with an active ADMIN and required password change. A controlled invocation confirmed that the launcher sends the payload only through stdin. The retained evidence includes no account inputs.

## Browser

| Chromium context | Initial route | Final route | Real session response |
|---|---|---|---|
| Vite development | `http://localhost:5173/players` | `/sign-in` | GET `http://localhost:5173/api/auth/session` returned 200, unauthenticated |
| Production build preview | `http://localhost:4173/players` | `/sign-in` | GET `http://localhost:4173/api/auth/session` returned 200 |

The production bundles contained none of the retired API origin identifier, native API origin, and backend connection or administrator password keys checked by the scan. Browser traces retained here omit headers, cookies and payloads.

## Local secret scan

The Windows x64 Gitleaks 8.30.1 archive matched upstream SHA256 `d29144deff3a68aa93ced33dddf84b7fdc26070add4aa0f4513094c8332afc4e`. The redacted history scan covered 132 reachable commits and exited 0. An isolated staged fixture produced exactly the configured finding exit 23. Removing the fixture from that index returned 0. [Upstream release assets](https://github.com/gitleaks/gitleaks/releases/expanded_assets/v8.30.1)

The intended staged scan used a temporary Git index. Its first pass reported 42 generic API key findings, all path to SHA256 entries in the retained [spec 0002 source preservation evidence](../2026-11-29-application-foundation-postgresql/source-preservation.json). Of these, 39 matched the archived or current source bytes. The other entries recorded earlier source versions. A second scan of all 56 files exited 0 after excluding only those 42 reviewed fingerprints in a temporary ignore file. The repository index and scanner settings were untouched.

