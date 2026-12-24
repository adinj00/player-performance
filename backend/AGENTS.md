# Backend

## Overview

This area contains the ASP.NET Core 10 API and the server side source of truth for authorization, workflows, persistence, imports, and audit history. Its four source projects keep domain rules, application use cases, infrastructure adapters, and HTTP concerns separate.

## Key files

| File | Owns |
|---|---|
| `PlayerPerformance.sln` | Backend source and test projects |
| `src/Api/Program.cs` | Host startup, middleware order, and service composition |
| `src/Api/Endpoints/EndpointRouteBuilderExtensions.cs` | API endpoint group registration |
| `src/Application/DependencyInjection.cs` | Application use case registration |
| `src/Infrastructure/DependencyInjection.cs` | Persistence, Identity, storage, import, and adapter registration |
| `src/Infrastructure/Persistence/AppDbContext.cs` | EF Core model entry point |
| `tests/IntegrationTests/TestApplicationFactory.cs` | Shared API test host and Identity test setup |

## Commands

Run these from `backend/` after selecting the project local SDK as described in the [Windows .NET 10 guide](../docs/development/dotnet-upgrade.md). The root `global.json` pins SDK `10.0.405` with stable patch roll forward in the same feature band.

```powershell
dotnet restore PlayerPerformance.sln
dotnet build PlayerPerformance.sln --no-restore
dotnet test PlayerPerformance.sln --no-restore --no-build
dotnet format PlayerPerformance.sln whitespace --no-restore
dotnet format PlayerPerformance.sln whitespace --no-restore --verify-no-changes
```

For EF Core model changes, restore the root tool manifest with `dotnet tool restore`, use the local EF CLI and keep generated files in the documented migrations folder.

```powershell
dotnet tool run dotnet-ef -- migrations add <Name> --project src/Infrastructure/PlayerPerformance.Infrastructure.csproj --startup-project src/Api/PlayerPerformance.Api.csproj --context PlayerPerformance.Infrastructure.Persistence.AppDbContext --output-dir Persistence/Migrations
```

For local database updates, run `python scripts/postgres.py migrate` from the repository root. Use `--receipt <path>` for a disposable run. The launcher validates the owned target before invoking EF. See the [Windows PostgreSQL guide](../docs/development/postgresql.md).

## Conventions

- Keep `Domain` independent, let `Application` depend on `Domain`, let `Infrastructure` depend on both, and let `Api` compose `Application` and `Infrastructure`.
- Keep business rules and workflow transitions in Domain or Application. API endpoint handlers should map HTTP concerns and delegate work.
- Define infrastructure abstractions in Application, then implement them in Infrastructure.
- Keep EF Core configuration and migrations under `src/Infrastructure/Persistence/`.
- Use ProblemDetails responses, server side authorization, CSRF checks for unsafe cookie authenticated requests, and audit records for important mutations.
- Staff cookies require a live server session record. Use the disposable PostgreSQL test command to verify session renewal, ending and cleanup under concurrency. [Session contract](../docs/specs/0006-server-side-session-records.md)
- Put domain and application coverage in `tests/UnitTests/`. Put host, authorization, persistence boundary, and endpoint coverage in `tests/IntegrationTests/`.

## Gotchas

- Public defaults come from `src/Api/appsettings.json` and `src/Api/appsettings.Development.json`. API User Secrets holds the persistent local `ConnectionStrings:DefaultConnection` and any private path overrides. Compose reads the PostgreSQL administrator password from a separate private secret file. For disposable runs, the launcher supplies the connection, private paths and target record through the child process environment using the receipt. The `backend/.env.example` file is for the compatible legacy rollback source. Production uses native host configuration with an approved secret source. [Configuration standard](../docs/specs/0003-application-configuration/index.md#configuration-and-operations)
- `IdentityTestApplicationFactory` replaces PostgreSQL with the EF Core in memory provider. The base `TestApplicationFactory` keeps the production provider and uses an unreachable test connection for startup and configuration checks.
- Apply production migrations as an explicit deployment step with the migration identity. Application startup requires the schema to be ready.
- `src/Api/Endpoints/Players/MedicalEndpoints.cs` and `src/Api/Endpoints/Training/TrainingSessionEndpoints.cs` currently inject `AppDbContext`, which differs from the boundary documented above. Keep this drift visible and do not expand it without a focused decision or refactor.

_Drafted by /audit from the repo, worth a quick human pass. Edit freely: once a line stops matching this draft, later runs treat it as curated and will flag rather than overwrite it._
