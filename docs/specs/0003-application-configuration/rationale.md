# Rationale for application configuration

## Context

The repository runs ASP.NET Core and React/Vite natively with PostgreSQL 18.7 in Docker. The existing launcher and API read backend dotenv settings separately. Local database password entry, scratch connection files, environment aliases, and the frontend URL add steps for a developer. The launcher also checks Docker ownership and actual database identity, which protect against writing to or deleting the wrong target.

The November 29 reports independently verify all eight 0002 criteria and three foundation fixes. The verified browser path then connected directly to the API. The successor changes that route to use the Vite proxy and requires new browser evidence. The reports retain their original results and the open formatting, visual design and authenticated Nuqs findings. The error report's regression handoff still applies. [PostgreSQL report](../../reviews/2026-11-29-application-foundation-postgresql-verification.md) · [Foundation error report](../../reviews/2026-11-29-application-foundation-error-verification.md)

## Options considered

| Option | Assessment |
|---|---|
| One checkout dotenv file | Easy to locate and isolates separate checkouts. Requires another loader for the native API and EF or a launcher overlay on every path. It invites custom quoting and provider precedence rules. |
| Native JSON and User Secrets | Use this for the API. Public defaults stay in source. API, EF and helpers can share the standard .NET provider. User Secrets is plain text scoped to the local user profile and project ID. Keep machine access controlled and use separate scratch credentials. |
| Process environment only | Use this for explicit scratch process settings and support it as a production input. Developers would otherwise have to supply the local connection repeatedly or keep it in a profile. The environment is visible within the process trust boundary. |
| Compose secrets for everything | Appropriate for the official PostgreSQL image's administration input. A file mounted inside Docker does not configure the native .NET API. Sharing that password would also give the API unnecessary privileges. |
| Direct browser connection to the API | Preserves the existing browser trace, but needs a separate origin setting plus an exact credentialed CORS policy. Using relative requests through Vite removes that everyday setup and aligns production bundles with the single origin route contract. |

## Rationale

Use each tool's standard input mechanism at its boundary. Compose receives only its own administrator secret. The launcher's fresh project check and precreation receipt let it prepare two independent credentials before resource creation and resume without replacing a credential. An existing volume with missing or invalid credentials needs recovery. The verified target record remains independent of the supplied application connection. Test routing attempts with separate disposable databases independently identified from each container. Comparing migration, staff and marker records and listing databases catches both off target writes and unexpected database creation.

Native User Secrets avoids a second backend input format. Keep shared defaults in Development JSON and migrate existing path overrides as individually named absolute values, preserving the Data Protection application name when configured. This keeps working directory changes from moving private data. A one launch masked prompt and a private stdin pipe let the existing Identity flow run without a persistent staff password or process environment entry. Reserving the bootstrap section across ordinary providers closes the route through stale configuration or direct arguments while Feature 3 designs explicit provisioning and recovery.

The production configuration keys stay portable. Exercise their native binding with synthetic environment inputs and an isolated profile. Verify the existing validators separately. The only registered storage implementation is Local, which production correctly rejects. Hosting, key protection, storage and an actual successful Production launch belong to Feature 19.

### Compatible rollback source

On November 29 the working tree was based on `55528a676e182e7e88fe55eb30ae2c7a935fdc60`. That commit alone lacks the working 0002 implementation. The source capture `pp-0002-compatible-source.zip` contains 456 files and a `source-manifest.json` with the base revision and the SHA256 of each file. The capture includes the current tracked backend and frontend source and public project files, and the uncommitted Compose model, launcher and helpers, target guard, PostgreSQL tests and Windows PostgreSQL guide. It excludes Git internals, ignored private inputs, data, keys, receipts, build output and runtime evidence. The allowlisted source passed the pinned Gitleaks directory scan. Archive and manifest were checked against the captured bytes. Running the old stack from that capture is part of the disposable rehearsal.

| Item | SHA256 |
|---|---|
| `pp-0002-compatible-source.zip` | `fa12490b47fcc7758e2a3daebce423a0c62e496edf9566ab542cef7db9bf3a40` |
| `source-manifest.json` | `e7f6098df16052f142fbdd9a3ac384cd616222e8016d1bba3fe56b5e6d162bbf` |

The archive and separate manifest are retained in `%LOCALAPPDATA%\PlayerPerformance-Rollback-0002`, outside the Git checkout and temporary storage. Both retained SHA256 hashes match the table. Access to the folder and files is restricted to the Windows user and SYSTEM. If the capture is unavailable, reconstruct from the listed base and working tree source bytes and compare the per file manifest before proceeding. If the exact source cannot be recovered, capture a replacement baseline and rerun the 0002 compatibility checks before cutover. A Git hash identifying only the base is insufficient.

The receipt binds Docker operations to the canonical checkout path. Keep changes scoped to that path during replacement and rollback. Use the successor's inspector for the outgoing container with the new secret mount, then restore the old source after replacing it with the old mount model. Retain only the previous values of the affected profile keys in operator restricted storage until rehearsal passes. Keep values and private configuration outside the source snapshot, docs and verification evidence. Rehearsal checks the original database and marker with the compatible old launcher and API after rollback, using the replacement container ID observed from Docker.

### Local quality and hosted inventory

The checked out and locally reachable Git history has no GitHub Actions workflow definitions. Read only GitHub results on November 29 showed zero registered workflows, no effective rules or required status checks on `main`, no classic branch protection there, and no check runs on the reported `main` tip. There are no known hosted runs to consolidate or turn off. Preserve all repository settings. Repeat the hosted inventory before recommending changes if this state later differs.

The engineer holds GitHub Pro and wants to preserve its included Actions compute. Use the existing local build, format, lint and test commands, plus the owned PostgreSQL and browser checks. Use local Playwright for future scoped end to end tests. A hosted check may add value for a protected merge rule, an independently reproducible release artifact or a platform unavailable locally. If such a need emerges, propose the smallest relevant job and its cost before asking for approval. Avoid duplicate push and pull request runs, broad matrices and expensive always on browser suites when a scoped trigger provides the same evidence. This spec adds no workflows, hosted scanning, paid security service, or AI powered review.

### Local secret scanner evidence

The initial review covered 136 reachable local commits, the tracked and nonignored checkout text, and commit messages. The pattern review found no confirmed exposed credential. A second pass used the official Windows x64 Gitleaks `8.30.1` release in a temporary directory. The download checksum matched the upstream SHA256. The redacted history scan reported zero findings. The actual repository's empty staged diff reported zero findings. A temporary Git index in a separate scratch repository detected one fabricated GitHub token with the expected finding code. After removing that fixture from the scratch index, the same scan returned zero. No token values or raw reports are retained. These checks can miss unknown or unstructured formats, secrets in images and objects absent from local refs. Inspect intended staged changes again before a commit.

```powershell
gitleaks version
gitleaks git --log-opts='--all --full-history' --redact=100 --no-banner --exit-code=23 .
gitleaks git --staged --redact=100 --no-banner --exit-code=23 .
```

The documented gate treats exit code 0 as clean, 23 as a finding and other codes as an execution error. Use an official release asset for the current platform and verify its published SHA256 before executing it. The verified Windows x64 archive SHA256 is `d29144deff3a68aa93ced33dddf84b7fdc26070add4aa0f4513094c8332afc4e`. Store any retained redacted findings with access limited to the intended reviewers. Rotate or revoke confirmed exposed credentials before considering Git history cleanup. Use exact documented exceptions for demonstrated synthetic fixtures if required.

### Supporting tool inventory and adoption

The repository already has the JSMastery workflow skills, .NET testing, EF Core, Web API and local SDK skills, frontend design and accessibility guidance, and shadcn guidance. The host also has a Playwright skill and a browser capability.

| Tool | Decision and installation boundary |
|---|---|
| Context7 | Its CLI and skills or MCP server can retrieve versioned public documentation. Official documentation already covers this spec. Revisit when repeated version matching adds enough value. If adopted, pin the CLI package or deployment revision where applicable and restrict queries to public library terms. OAuth or an API key and assistant configuration changes need an explicit scope review. |
| Microsoft `dotnet/skills` | Select the relevant migration skill when the separate .NET 10 LTS enhancement starts. Review and pin that skill's source revision. The existing .NET testing and backend guidance covers today's requirements. A full marketplace bundle would add duplicate guidance and unrelated integrations. |
| `nextlevelbuilder/ui-ux-pro-max-skill` | Defer to a concrete frontend audit or UX task. Existing skills and `DESIGN.md` govern the current interface. If a gap warrants adoption, review the selected skill and bundled scripts at a pinned upstream revision, use the smallest local installation, and keep its generic design suggestions subordinate to project authority. |
| Gitleaks CLI | Use the pinned official binary for the current scan stage and future local gates. The checked copy is in temporary user storage. No PATH, dependency manifest, Git settings, or workflow changes are required. |

Supporting skills are optional aids. The original workflow skills and project authority remain in place.

## References

- [ASP.NET Core configuration](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/configuration/?view=aspnetcore-8.0) · [ASP.NET Core User Secrets](https://learn.microsoft.com/en-us/aspnet/core/security/app-secrets?view=aspnetcore-8.0) · [EF design time context creation](https://learn.microsoft.com/en-us/ef/core/cli/dbcontext-creation) · [EF migration deployment](https://learn.microsoft.com/en-us/ef/core/managing-schemas/migrations/applying)
- [Compose secrets](https://docs.docker.com/compose/how-tos/use-secrets/) · [Compose interpolation](https://docs.docker.com/compose/how-tos/environment-variables/variable-interpolation/) · [PostgreSQL official image](https://hub.docker.com/_/postgres) · [PostgreSQL role restrictions](https://www.postgresql.org/docs/18/sql-createrole.html)
- [Vite proxy](https://vite.dev/config/server-options.html#server-proxy) · [Vite environment modes](https://vite.dev/guide/env-and-mode) · [ASP.NET Core Data Protection](https://learn.microsoft.com/en-us/aspnet/core/security/data-protection/configuration/overview?view=aspnetcore-8.0) · [ASP.NET Core proxy trust](https://learn.microsoft.com/en-us/aspnet/core/host-and-deploy/proxy-load-balancer?view=aspnetcore-8.0)
- [OWASP secrets management](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html) · [Gitleaks upstream](https://github.com/gitleaks/gitleaks) · [Gitleaks 8.30.1 release](https://github.com/gitleaks/gitleaks/releases/tag/v8.30.1) · [Upstream release checksums](https://github.com/gitleaks/gitleaks/releases/expanded_assets/v8.30.1)
- [Microsoft .NET support policy](https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core) · [Context7 upstream](https://github.com/upstash/context7) · [Microsoft .NET skills upstream](https://github.com/dotnet/skills) · [UI UX Pro Max upstream](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)
