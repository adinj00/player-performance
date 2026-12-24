# Deferred and excluded

These items are not part of the active manual entry and player analysis direction. They remain visible so existing code and earlier plans are not mistaken for current priority.

## Deferred

### 19. Production deployment · in-progress · needs a decision · GA

Application level production safeguards and runbooks exist, but real deployment remains blocked by hosting, storage, database, backup, email, monitoring, and operating decisions. No provider should be selected through this scope.

Current verification is **BLOCKED** pending those decisions and a production storage adapter. This remains deferred from the local campaign.

Rollback to a build from before [spec 0006](../specs/0006-server-side-session-records.md#migration-plan) is blocked, because it would accept cookies that were already signed out. Fix faults forward. This feature may lift the block only with a rollback build proven to refuse every earlier cookie (spec 0006 AC-15). Nothing enforces the block automatically today.

**Done when:** approved infrastructure decisions are recorded, required production adapters and operations are implemented and verified, and the readiness checklist can truthfully move from blocked to ready.

- [ ] Decide the deployment boundary (spec): `/architect production deployment`

Legacy spec [Unit 57](../legacy/context/feature-specs/57-production-configuration-readiness.md) · code in `backend/src/Api/` and `frontend/src/lib/`; [legacy operations evidence](../legacy/context/operations/production-readiness-checklist.md) is archived separately

## Excluded from the active direction

### 20. Training and physical workload · dropped

Training session and physical workload code exists, including backend models, routes, and interface surfaces. The current product direction excludes GPS and training data integration, so this capability is recorded for history and is not active work.

The player profile and team dashboard still expose workload reads. Check their behavior and privacy under 12 and 14. Any cleanup or change to surviving exposure needs an explicit scope decision.

Code in `backend/src/Api/Endpoints/Training/`, `backend/src/Application/Physical/`, and `frontend/src/features/training/`

### 21. Vendor data integrations · dropped · GA

GPeXe, GPS, Zone14, and other vendor integrations are outside the current scope. No vendor processor should be activated, no export fields should be guessed, and the generic preview foundation does not count as an integration.

The legacy [Unit 46](../legacy/context/feature-specs/46-gpexe-sample-review-mapping-gate.md) remains evidence of an earlier blocked plan, not active scope.

### 22. Video analysis · dropped

Video analysis, automated event detection, camera integration, and similar workflows are outside the current scope. Existing media references remain simple supporting records and do not imply video analysis capability.
