# Application foundation verification checkpoint

Latest acceptance assessment: see [December 13 F5 repair verification](#december-13-f5-repair-verification). F5 now passes its real backend checks. AC-5 and AC-10 are PASS, and spec 0004 runtime verification is PASS using the retained valid evidence for its other criteria. Spec 0003 PASS and the approved AC-6 reconciliation remain valid. Earlier observations retain their dates and verdicts. Formal GA closure remains separate.

Date: December 8, 2026, Europe/Sarajevo. Revision: `47ae40c`, with the existing uncommitted configuration and design work. This is an independent `/check verify` run against Feature 1, spec 0003 and companion spec 0004.

**Overall verdict: FAIL, with incomplete GA checks.** Confirmed UI defects prevent acceptance. Other required cases remain unverified. No incomplete acceptance criterion is marked PASS.

The engineer initially requested no file changes, database resets, commits, pushes or hosted CI. They subsequently authorized local API and frontend startup, isolated PostgreSQL fixtures and staff sessions, then explicitly requested this review file and a safe checkpoint because the usage budget was low. Application source, scope and specification files were not edited. Local builds generated their normal ignored output. No development data was reset or deleted. No commits, pushes or hosted CI ran.

## Findings

### F1. Mobile navigation resets the editor's vertical position

Severity: P2. Spec 0004 AC-4 is not met by the observed mobile chooser journey.

At 320 CSS px on the real editable report, the page was scrolled to `scrollY=300`. The navigation trigger was visible at viewport y=10. Clicking `Otvori navigaciju` changed `scrollY` to 0. Opening the staff theme menu, selecting Dark and closing navigation all retained 0. A prior run changed 358 to 0. The route and draft field values survived.

Code location: [AppShell](../../frontend/src/components/layout/app-shell.tsx#L41), the controlled Sheet containing AppMobileHeader and AppSidebar. [AppMobileHeader](../../frontend/src/components/layout/app-mobile-header.tsx) supplies the sticky trigger. [Sheet](../../frontend/src/components/ui/sheet.tsx) wraps Base UI Dialog. This localizes the behavior to opening the mobile navigation composition; its precise root cause was not debugged.

Runtime URL: `http://localhost:5173/matches/9fb227e4-f531-4d7c-afff-daa0640a0ecf?tab=statistics`.

Recorded sequence:

```json
[{"step":"before","y":300,"headerButton":10},{"step":"sheet open","y":0},{"step":"theme menu open","y":0},{"step":"theme selected","y":0},{"step":"sheet closed","y":0}]
```

Recommendation: use `/debug` for the scroll restoration failure, then repeat the mobile draft and chooser sequence.

### F2. Staff forms do not consistently associate labels and errors

Severity: P2. Accessibility and complete rollout remain open under spec 0004 AC-5 and AC-10.

On the real `/settings/teams` route, opening `Nova selekcija` exposed the tracking control as `combobox: Osnovni`, with no accessible name. The visible `Nivo praćenja` label has no `htmlFor`, and SelectTrigger has no matching explicit ID or ARIA label. Submitting the empty form gave the name input `aria-invalid="true"`, but `aria-describedby` was null. The adjacent `Unesite naziv.` FieldError had no ID.

Code: [Settings fields](../../frontend/src/features/settings/components.tsx#L250), particularly the name error at line 259 and tracking label at line 295. The generated [Field](../../frontend/src/components/ui/field.tsx) is a styled div and label composition, so it does not automatically connect sibling controls and errors.

An earlier isolated render of the same exported SettingFormDialog produced the same results. The real route observation supersedes that isolated evidence.

Related code inspection findings, not independently exercised in their real routes:

| Surface | Evidence |
| --- | --- |
| Users role and team scope | `frontend/src/features/users/users-page.tsx:290` and `:329`, sibling FieldLabel and SelectTrigger without explicit associations |
| Availability status and player selection | `frontend/src/features/medical/medical-page.tsx:779` and `:1511`, same pattern |
| Media upload team | `frontend/src/features/media/media-page.tsx:960`, visible label and sibling Select without association |
| Season date errors | `frontend/src/features/settings/components.tsx:267` and `:281`, invalid date controls and sibling errors without descriptions |
| Match choice errors | `frontend/src/features/matches/components/match-dialogs.tsx:153`, invalid SelectTrigger and an unassociated FieldError |
| Shared date picker | `frontend/src/components/common/date-picker.tsx`, props accept aria-label and aria-invalid but provide no aria-describedby passthrough |

Recommendation: preserve the official Field composition and explicitly connect each label, control, helper and error. Verify all real form surfaces before closing the rollout.

### F3. Invitation passwords bypass shared controls and validation semantics

Severity: P2. This is existing behavior, not established as a regression introduced by the current changes. The earlier build record explicitly retained the invitation flow, but that does not establish accessibility compliance.

Code: [AcceptInvitationPage](../../frontend/src/pages/accept-invitation-page.tsx#L76), raw inputs at lines 82 and 96 and error spans at lines 89 and 103. Suitable official components already exist locally: Input, Field, FieldError and the application's PasswordInput composed from the official Input Group family.

Runtime used a synthetic email and token at `/accept-invitation`. No valid invitation was accepted and no account mutation was sent. The component removed the query string after reading it, as implemented.

At 390 by 844 in both themes, both password inputs measured 40 CSS px high while the submit button measured 44. This misses the project's required 44 px control minimum below lg. Both inputs used the canvas background instead of the canonical input surface. Their explicit 40 px height bypasses `.app-control`.

Submitting `short` and a different confirmation displayed both errors, but both inputs had null `aria-invalid` and null `aria-describedby`. Error spans had no ID or alert role. Because the spans are inside wrapping labels, the error text was appended to the accessible label instead of being an associated description. Both themes reflowed without page overflow at 390 px.

Recommendation: reuse the existing shared password and field compositions, preserving invitation behavior and autofill.

### F4. The shared error summary duplicates Alert and diverges from canonical tokens

Severity: P2 for token consistency, with a reuse opportunity.

Code: [FormErrorSummary](../../frontend/src/components/common/form-error-summary.tsx#L36) manually builds the callout using `border-destructive/20 bg-destructive/10` and another tinted icon panel. The installed [Alert](../../frontend/src/components/ui/alert.tsx#L15) already maps its destructive variant to `bg-destructive-surface text-destructive`. [ErrorState](../../frontend/src/components/common/error-state.tsx) already composes that primitive.

In an isolated render of the actual season SettingFormDialog with a synthetic server error, Dark computed the summary background as `oklab(0.809664 0.103962 0.0214241 / 0.1)` over `rgb(39, 53, 77)`, while the canonical destructive surface was `#4c0519`. The discrepancy is a consumer composition issue; canonical token definitions themselves matched.

Recommendation: compose the existing Alert family while retaining summary focus and announcement behavior.

### F5. Statistics numeric validation has an inherited field association gap

Severity: P2, inherited ownership under Feature 9 rather than a newly proven foundation regression.

Entering `invalid` in the first player goals field and clicking `Sačuvaj statistiku` produced the existing generic alert, `Statističke vrijednosti moraju biti nenegativni cijeli brojevi.` The field retained null `aria-invalid` and null `aria-describedby`.

Code: [NumberCell](../../frontend/src/features/matches/components/statistics-tab.tsx#L723) registers the field without those attributes. The submission validator sets a generic error around line 300. The previous design build evidence already identifies unfinished field validation and conflict recovery as Feature 9 work.

Recommendation: retain this finding with Feature 9. Do not present foundation verification as proof that all form surfaces have accessible validation.

## shadcn Base UI component reuse

`frontend/components.json` selects `base-nova`. Installed interactive primitives inspected in Button, Input, Checkbox, Select, Dialog, Sheet, Popover, Menu, Tabs, Tooltip, ScrollArea and Progress import `@base-ui/react`. No inspected UI primitive imported Radix. The unused presence of a dependency alone was not classified as a runtime defect.

Existing shared Pagination, Breadcrumb, Empty, Alert, Skeleton and Input Group compositions are being reused. Real Media and Reports paging and the auth visibility groups were exercised. Domain compositions such as MatchScore and the approved TimeInput are justified compositions, not unnecessary custom replacements. No blanket recommendation to replace them was made. Existing Dialog behavior is explicitly preserved by DESIGN.md, so ConfirmDialog was not flagged merely because an official Alert Dialog exists.

Concrete unnecessary custom markup was identified in F3 and F4. Sign in and first password change also use manual div and label field layout rather than the installed Field family, but their observed label and error associations worked. Treat that as a consistency opportunity rather than a demonstrated accessibility failure.

Official references consulted: [Field](https://ui.shadcn.com/docs/components/base/field), [Input Group](https://ui.shadcn.com/docs/components/base/input-group), [Alert](https://ui.shadcn.com/docs/components/base/alert), and the supplementary [Web Interface Guidelines](https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md). Project DESIGN.md remains authoritative.

## Semantic token consistency

A read only Node check parsed DESIGN.md with the cached Google CLI's YAML dependency, resolved design references and CSS var aliases, and compared 108 mapped Light and Dark color values against `frontend/src/index.css`. Output: `{"compared":108,"differences":[]}`. This was a definition comparison, not a proof of every rendered consumer or state. F3 and F4 demonstrate consumer drift despite matching definitions.

At real sign in, Light canvas was `rgb(238,241,245)` and Dark was `rgb(11,19,38)`, with matching native color schemes. Titles used Oswald. Email and visibility controls measured 40 px at 1440 width and 44 px at 390 and 320. No page overflow occurred at those widths in either theme. Invalid sign in fields exposed their error descriptions and destructive borders. The focused email field had one 2 px outline with 2 px outward offset. First password change exposed all three expected autocomplete values and associated invalid messages.

Full rendered contrast, hover, pressed, selected, disabled, toast and chart state coverage remains incomplete.

## Official Google DESIGN.md lint

Executed the cached official `@google/design.md` version 0.4.0 entrypoint:

```powershell
node USER_PROFILE/AppData/Local/npm-cache/_npx/453056feeae89689/node_modules/@google/design.md/dist/index.js lint DESIGN.md
```

Exit 0. Summary: zero errors, zero warnings, one informational token summary. The linter counted 105 colors, six typography scales, two rounding levels, nine spacing tokens and 83 components. This check passed. It does not establish rendered accessibility or full spec conformance. The package was already cached; no dependency was added. [Official Google CLI documentation](https://github.com/google-labs-code/design.md).

## Completed local quality and security gates

| Command or check | Observed result |
| --- | --- |
| `dotnet build backend/PlayerPerformance.sln --no-restore` | Exit 0, zero warnings and errors |
| `dotnet build backend/tools/PostgresCheck/PostgresCheck.csproj --no-restore` | Exit 0, zero warnings and errors |
| `dotnet format backend/PlayerPerformance.sln whitespace --no-restore --verify-no-changes` | Exit 0 |
| `dotnet test backend/PlayerPerformance.sln --no-restore --no-build` | 112 unit tests and 51 integration tests passed; one explicit PostgreSQL case skipped as designed |
| `npm.cmd run build`, frontend | Exit 0, TypeScript and Vite production build passed |
| `npm.cmd run lint`, frontend | Exit 0 |
| `npm.cmd run format:check`, frontend | Exit 0, all matched files use Prettier style |
| `npm.cmd run test -- --configLoader runner`, frontend | Exit 0, 24 tests across five files |
| Gitleaks archive checksum and version | Windows x64 8.30.1, SHA256 `d29144deff3a68aa93ced33dddf84b7fdc26070add4aa0f4513094c8332afc4e`, matched upstream |
| Gitleaks reachable history | Exit 0, 133 commits, no findings, `--redact=100 --exit-code=23` |
| Gitleaks actual staged diff | Exit 0, empty index, zero bytes scanned; this does not cover future staged changes |
| Gitleaks production bundle directory | Exit 0, about 1.62 MB scanned, no findings |
| Gitleaks synthetic detecting and clean index fixtures | New temporary repository, no commits; expected exits 23 then 0 |
| Retained 0002 rollback source hashes | Archive and manifest matched both hashes recorded in spec 0003 rationale |

The prior visual amendment baseline records the same frontend gate outcomes and 24 tests. No source was changed during this verification. A full matched runtime baseline comparison was not completed. SDK was 10.0.303 targeting net8.0; EF CLI was 8.0.10. Test projects use xUnit 2 with VSTest. Hosted CI was not invoked.

## Real PostgreSQL and browser evidence

The original existing disposable container was healthy but had no applied application schema. After its port had changed, guarded resume refreshed the private connection and password free target record. API startup then correctly refused with `Apply explicit PostgreSQL migrations before starting the API.` No migrations were applied to that original fixture.

The documented `scripts/postgres_self_check.py --browser-session` was then run on two newly created, owned scratch projects. An in memory wrapper retained the generated synthetic staff payload in a restricted temporary file for browser sign in. It did not edit the script.

Completed harness stages were observed on stdout:

1. Missing metadata, wrong host, port, database, user, duplicate alias, multiple hosts, wrong cluster identity, wrong database OID and inherited client fallback were rejected by EF, API and explicit PostgreSQL tests.
2. `Clean and legacy migrations, Npgsql and cleanup checks passed.` The script asserts 22 clean migration records, repeat migration idempotency, the separate legacy repair, an executed Npgsql test, unchanged rejected targets and cleanup refusal cases before this message.
3. `Native API healthy at http://localhost:5051.` Before this message the harness exercises reserved bootstrap provider rejection, the private pipe, CSRF, malformed JSON, ADMIN/password change gate, and health through a disposable database pause and restoration.

The harness was stopped at its browser pause by the engineer's checkpoint request. It did not reach ordinary relaunch, password rotation or final cleanup. Its final evidence JSON was not finalized. Passing intermediate assertions must not be promoted to acceptance of an entire criterion.

The real staff browser used Edge Chromium 158.0.4370.61, the unchanged Vite `/api` proxy at localhost:5173 and the native API at localhost:5051. A fresh context signed in with the synthetic bootstrap account, reached required first password change, completed it, and reached the protected dashboard. Passwords were kept out of reported output.

Through the existing API clients and real backend, fixtures created a FULL tracking team, season, competition, opponent, three assigned players, a played match, lineup, report, player rows and two distinguishable goalkeeper rows. One player has a long Bosnian name. Additional fixtures supply two pages of Reports, Media and Players. Duplicate match and invalid lineup fixture attempts returned 409 and were corrected in setup; these were not classified as product defects.

### Saved statistics and grid measurements

On the primary report, the UI saved player goals 6, cleared assists, and goalkeeper saves 9. A real GET of `/api/match-reports/19c19fbf-9b6b-4e60-b31d-1a050a32153a/statistics` returned 200 with `goals:6`, `assists:null`, `saves:9`; the route reloaded and reopened successfully. A subsequent UI save changed goals to 7. Do not assume the earlier value 6 is still current.

Both grids were measured at start, middle and end of horizontal scroll, in both themes:

| Viewport width | Pinned column width | Player scroll range | Goalkeeper scroll range | Maximum identity edge drift |
| ---: | ---: | ---: | ---: | ---: |
| 1440 | 192.00 | 640 | 0 | 0 |
| 390 | 157.52 | 1336 | 276 | 0 |
| 320 | 126.72 | 1375 | 315 | 0 |

At 320 px, forward Tab walks inspected 47 player controls and nine goalkeeper controls in each theme, with no measured control clipping behind the pinned column or opposite scrollport edge. Sample focus was 2 px with an inward offset of 2 px. Forced colors reported an active system outline with those dimensions. The prescribed combined text spacing override left the page 320 px wide and the sampled input 44 px high. Reverse navigation, every header and action, both read only grids and the full spacing inventory remain unverified.

### Paging, menus and breadcrumbs

Media and Reports used real next links retaining both `teamId` and `unrelated=keep`. On page two, previous remained a link and unavailable next was a disabled button without a destination. Media's row action menu opened and dismissed with Escape. Player paging used buttons and retained `/players` without adding page query state. Back and Forward and opening destinations in a new tab were not completed in this run.

Match, Player and Settings breadcrumbs were observed at 1440 and 320 px without page overflow. Desktop included the dashboard ancestor; narrow layouts retained nearest parent and leaf. The final Settings leaf was a span, `aria-current="page"`, no role override, `tabIndex=-1`, no href. All boundary widths, both theme repeats and every route transition are not yet proven.

No page exceptions were collected in the real staff browser. Initial public checks before API startup logged the expected 502 session proxy error; this is not a newly introduced application defect. An isolated component probe also caused a failed manual module import before it was corrected, which is not an application page exception.

## Acceptance criterion coverage at the checkpoint

These statuses describe complete criteria, not individual passing observations.

| Contract | Criterion | Checkpoint verdict and remaining work |
| --- | --- | --- |
| 0003 | AC-1 | INCOMPLETE, scratch creation and recovery paths exercised; no fresh checkout restore or complete persistent provisioning campaign |
| 0003 | AC-2 | INCOMPLETE, principal negative target matrix observed; full artifact and preservation ledger not finalized |
| 0003 | AC-3 | INCOMPLETE, intermediate clean/legacy migration and outage assertions completed; retain final independent evidence before acceptance |
| 0003 | AC-4 | INCOMPLETE, retained source hashes verified; fresh cutover, interrupted rollback, alternate directory paths and rotation not completed |
| 0003 | AC-5 | INCOMPLETE, real proxy, session, password flow and production build exercised; production browser trace and complete error normalization evidence remain |
| 0003 | AC-6 | INCOMPLETE, private pipe and provider rejection stages plus real browser login observed; masked interactive prompt, cancellation and complete nondisclosure evidence remain |
| 0003 | AC-7 | INCOMPLETE, two scratch projects and explicit provider stage exercised; interrupted harness did not finalize full results |
| 0003 | AC-8 | INCOMPLETE, ordinary integration suite and bundle scan passed; full isolated external Production binding and private artifact inspection campaign not independently recorded |
| 0003 | AC-9 | INCOMPLETE, standard local gates passed; PostgreSQL campaign and complete browser evidence remain unfinished |
| 0003 | AC-10 | INCOMPLETE, pinned checksum, history, empty staged scan and fixtures completed; intended changes are not staged and the full evidence disclosure review remains |
| 0004 | AC-1 | INCOMPLETE, public theme combinations and persistence basics observed; full delayed first paint, fault, two tab and auth transition matrix remains |
| 0004 | AC-2 | INCOMPLETE, representative dimensions, reflow and text spacing observed; native zoom and hybrid pointer prerequisites unavailable, invitation gap recorded |
| 0004 | AC-3 | INCOMPLETE, representative focus and forced colors observed; full contrast and interaction state inventory remains |
| 0004 | AC-4 | FAIL, mobile navigation resets vertical scroll; desktop draft values and real save/reopen succeeded |
| 0004 | AC-5 | FAIL, required consumer token and accessibility consistency has open findings; full chart and state inventory remains |
| 0004 | AC-6 | INCOMPLETE, several protected surfaces visited; matched screenshots and complete state measurements remain |
| 0004 | AC-7 | INCOMPLETE, three route families at desktop and narrow observed; md boundary, long player leaf and both theme matrix remain |
| 0004 | AC-8 | INCOMPLETE, real auth and both paging ownership types observed; pending/autofill/selection/history/new tab coverage remains |
| 0004 | AC-9 | INCOMPLETE, editable grid geometry and forward focus measured; locked/read only, reverse focus, zoom and hybrid cases remain |
| 0004 | AC-10 | FAIL, uncovered form consumers remain; full inventory, reviewer/operator repeats and benchmark comparison unfinished |

Native zoom shortcuts were attempted in the browser tool. Width remained 390, DPR 1 and visualViewport scale 1, so this is not valid 200% zoom evidence. Pointer queries reported fine true and any coarse false. A true wide hybrid environment and native browser zoom remain BLOCKED prerequisites. No CSS scale or fabricated media result was substituted.

## Safe checkpoint and disposable environment

The engineer requested a stop. The identified harness, API, Vite and private browser processes were stopped. Ports 5051, 5173 and 9224 had no listener at the final check. No container or volume was deleted. Both new scratch containers remained healthy.

Docker context: `desktop-linux`. Engine ID observed: `engine-01`. Each target uses database `player_performance`, application user `app_user`, and its own private credentials and storage paths.

| Item | Browser fixture A | Legacy fixture B |
| --- | --- | --- |
| Project | `scratch-run-09` | `scratch-run-06` |
| Receipt directory | `TEMP_ROOT\scratch-run-10` | `TEMP_ROOT\scratch-run-07` |
| Receipt file | `receipt.json` | `receipt.json` |
| Host port | 50285 | 50295 |
| Container ID | `container-04` | `container-16` |
| Volume | project name plus `_postgres-data` | project name plus `_postgres-data` |
| Database OID | 16385 | 16385 |
| Cluster identifier | `cluster-12` | `cluster-13` |

Primary fixture IDs:

```text
team:   09a6c4b3-f569-4259-994c-bb1e1f4c6a7f
match:  9fb227e4-f531-4d7c-afff-daa0640a0ecf
report: 19c19fbf-9b6b-4e60-b31d-1a050a32153a
players:
70136836-497a-4e6c-8a33-2b250219bbf4
25f2c809-d8df-4ebd-b991-d632c99baed7
dbe4a3e9-e133-46a5-a7ab-5bb3e88183dc
```

Restricted synthetic credential location, never copy its values into chat or evidence: `TEMP_ROOT\scratch-run-24\browser-credentials.json`. `CurrentPassword` is the browser changed password; `TemporaryPassword` is the original bootstrap password. The single synthetic ADMIN has completed required password change. No separate operator or reviewer account was created. Elevation was needed to access these private files and Docker configuration.

Harness scratch log directory: `TEMP_ROOT\scratch-run-26`. Its native API logs are private. The process was hard stopped at `browser_pause` specifically to preserve fixtures instead of entering its automatic cleanup. Do not create `browser-complete` expecting a live waiting process. Do not regard a partial or absent final `evidence.json` as a completed campaign. The browser changed account state also differs from the harness's later expectation of the original temporary password and required change flag. A new standalone harness run is safer for its remaining assertions; resume the browser fixture independently.

The earlier existing scratch receipt remains at `TEMP_ROOT\scratch-run-14\receipt.json`, project with the matching UUID, port 61959, cluster `cluster-11`, OID 16385. Its private connection and target were refreshed by guarded resume, but no migration, fixture or staff data was written there. Existing development and unrelated Supabase resources were not targeted.

## Concise continuation handoff

1. Read this report, root/frontend/backend AGENTS.md, scope, DESIGN.md and specs 0003/0004. Keep the engineer's source editing prohibition unless new authorization changes it. Only this review file was requested at the checkpoint; scope boxes and spec statuses remain unchanged.
2. Validate fixture A with the guarded receipt workflow and start its API with `python scripts/postgres.py api --receipt <A receipt.json>`. Start Vite with the documented frontend dev command. Reuse the private CurrentPassword through automation that does not print it. The account is already initialized, so no bootstrap is needed.
3. Reproduce F1 and retain screenshots and exact scroll observations. Complete real form inventory and F2 associations, then operator/reviewer sessions, read only and locked reports, reverse grid focus, pending states, contrast, charts, history and new tab paging. Preserve the already saved draft values when comparing.
4. Finish the complete spec 0003 campaign separately, including cutover/rollback, interactive masked bootstrap/cancellation, ordinary relaunch, credential rotation and isolated Production inputs. The existing harness can create new owned scratch projects. It cleans its own resources on normal completion, so do not point destructive cleanup at A while the browser evidence still needs it.
5. Obtain actual native 200% zoom and a wide environment reporting both fine primary and available coarse pointer. Keep those criteria blocked until observed. Complete delayed first paint and fault scenarios rather than inferring them from source.
6. Update this report with new evidence and criterion verdicts. Use `/debug` or `/develop` only after source changes are authorized. Do not mark Feature 1 accepted or tick its verification boxes from this checkpoint.

No scope boxes were ticked and neither specification was accepted.

## Focused design consistency and accessibility continuation

Date: December 8, 2026, Europe/Sarajevo. This continuation preserves F1 through F5 and every incomplete criterion above. Its scope is the engineer's focused design review, not the remaining configuration campaign. **Overall verdict remains FAIL.** No scope checkbox or specification status changed.

### Environment and evidence boundary

Docker Desktop was initially stopped. After starting it, the documented guarded resume command reused fixture A:

```powershell
python scripts/postgres.py start --receipt TEMP_ROOT/scratch-run-10/receipt.json
python scripts/postgres.py api --receipt TEMP_ROOT/scratch-run-10/receipt.json
npm.cmd run dev -- --host localhost
```

The ownership check retained engine `engine-01`, container `container-04`, the original volume, cluster `cluster-12` and database OID 16385. The refreshed host port was **55709**, replacing checkpoint port 50285. The initialized synthetic ADMIN signed in with its private CurrentPassword. No bootstrap, migration, fixture creation, statistics save, database reset or container deletion was needed. Goals remained visibly 7 in the editable report. Opening forms and submitting empty client validation did not create records.

The staff browser used a clean Edge context and the real Vite proxy and native API. The separate public browser exercised real failed authentication with a nonexistent synthetic account to observe the form Alert. Credentials were never copied into evidence. Browser script import and timeout failures were tool setup failures, not product findings. Initial session proxy failures occurred before API availability; the intentional invalid login returned the expected authentication failure.

Evidence is under [2026-12-08-design-consistency](evidence/2026-12-08-design-consistency/). The [runtime ledger](evidence/2026-12-08-design-consistency/runtime-ledger.json) retains automated check results and representative computed geometry and type values. Screenshot names below identify the actual rendered state, rather than proposed treatments.

### Confirmed defects and additional actionable findings

#### F6. Password recovery has a smaller touch target than the project requires

Severity: P2, confirmed design contract violation, spec 0004 AC-2. This is not a demonstrated WCAG 2.5.8 failure: the WCAG spacing exception and its smaller minimum are separate from this project's 44 px rule.

At `http://localhost:5173/sign-in`, `Zaboravljena lozinka` measured **316 × 20 CSS px at 390 × 844 in both themes**. It is a standalone action on its own row, not a link embedded in prose. The actual anchor has no enlarged hit area. Email and the visibility action measured 44 px high. At 1440 × 900 the link measured about 131 × 20 px.

Code: `frontend/src/features/auth/components/sign-in-page.tsx:125`, the plain Link styled only as text and underline. The shared Button family already supports link composition and responsive target sizing. Recommendation: give this standalone action a shared, nonoverlapping 44 px target below lg and with any available coarse pointer, retaining its visible underline and real destination. Repeat keyboard navigation and narrow layout after implementation. See [Light validation](evidence/2026-12-08-design-consistency/login-light-validation.png) and [Dark validation](evidence/2026-12-08-design-consistency/login-dark-validation-focus.png).

#### F7. Mixed forms do not identify required and optional inputs before submission

Severity: P2 for usability and missing required semantics. Treat the exact visible indicator policy as a design decision owed, not an approved new asterisk convention.

The real `Nova utakmica` dialog on `/matches` presents Sezona, Takmičenje, Selekcija and Protivnik alongside Mjesto and Kolo / faza with the same label treatment. There is no required legend or optional wording. The former values are required by the schema; venue and round allow empty strings. Input and trigger inspection found no required indication. The season dialog says `Popunite obavezna polja`, but does not identify those fields. Its name input has neither native `required` nor `aria-required`. Both sign in inputs also report `required=false` and no `aria-required`, despite schema requirements.

Code: `frontend/src/features/matches/components/match-dialogs.tsx:84` (schema), `:280` through `:394` (visible fields), `frontend/src/features/settings/components.tsx:242` through `:295`, and `frontend/src/features/auth/components/sign-in-page.tsx:82` through `:122`. Evidence: [mixed match form in Dark](evidence/2026-12-08-design-consistency/match-dark-required.png), [season form in Light](evidence/2026-12-08-design-consistency/season-light-required.png).

Recommendation: use one explicit localized required and optional policy across shared Field labels, and expose required state through native attributes or supported ARIA roles. Preserve custom validation and existing payload optionality. Do not add `aria-required` indiscriminately to ordinary buttons. This is an input assistance gap; this review does not claim that every omitted marker, especially on an obvious two field login, independently proves a WCAG failure. The mixed form is the meaningful case to fix first.

### Existing findings strengthened by this continuation

**F2, field associations:** the real empty season submission showed `Unesite naziv.`, `Unesite datum početka.` and `Unesite datum završetka.` in lightweight FieldError elements. The elements have no IDs and the controls do not reference those messages. The name input correctly becomes invalid. The missing descriptions remain unresolved in both themes. The installed Field wrapper does not generate these associations. [Light](evidence/2026-12-08-design-consistency/season-light-validation.png), [Dark](evidence/2026-12-08-design-consistency/season-dark-validation.png).

**F4, form summary:** a real failed sign in reproduced the custom FormErrorSummary on the public route in both themes. The summary received focus, had `role="alert"` and `aria-live="polite"`, and displayed the safe localized credential error. Light used an alpha tint of `destructive` over Card rather than `destructive-surface`; Dark did the same with its brighter destructive token. Its text inherited ordinary foreground, while the canonical destructive Alert uses destructive text. The screenshot confirms the extra icon tile and border are part of the custom composition. Recommendation remains to compose the installed Alert, retaining the proven focus and announcement behavior. Do not replace field errors with the form summary. [Light server error](evidence/2026-12-08-design-consistency/login-light-server-alert.png), [Dark server error](evidence/2026-12-08-design-consistency/login-dark-server-alert.png).

F1, F3 and F5 were not closed or exhaustively repeated. The statistics route was reopened and entered edit mode, but no new value was submitted. Its visibly retained goals value was 7.

### Design contract drift and ambiguity

| ID | Code and runtime evidence | Classification and recommendation |
| --- | --- | --- |
| D1 | `form-field-message.tsx:21` renders filled destructive strips with 8 px horizontal and 4 px vertical padding. `ui/field.tsx:217` renders transparent text with no extra panel. Login uses the former; the real season form uses the latter. Both render 14 px text. | Inconsistent shared error treatments. DESIGN.md:441 currently describes inline errors on destructive surfaces, while its preferred Field family and official shadcn examples support a lighter composition. The login strips are not a proven contrast failure. Resolve the contract wording before changing this treatment. |
| D2 | `ui/dialog.tsx:54` defines 16 px gutters below sm and 20 px above. Settled real season dialog measurements were 358 px wide with 16 px padding at 390, and 384 px wide with 20 px padding at 1440, in Dark. Light repeated 16 px mobile padding. Auth shell uses 20 px mobile and 28 px desktop horizontal padding at `auth-page-shell.tsx:87` and `:90`. Ordinary dashboard cards measured 24 px desktop padding. | The document prescribes 20 px mobile and 24 px desktop ordinary panels, but names no compact Dialog or auth exception. Record those deliberate exceptions or align them through shared spacing. This is documentation and rhythm drift, not a broken dialog or an accessibility failure. |
| D3 | Password Input Group measures 42 px at desktop and 46 px at mobile, while the adjacent email is 40 and 44 px in both themes. Its inner input and visibility action are 40 and 44 px. `ui/input-group.tsx:12` adds the group border around already minimum sized children; `password-input.tsx:51` consumes it. | Small control alignment drift against DESIGN.md:438. Compare the complete painted border boxes when normalizing shared control geometry. Preserve each actual touch target and prevent layout shifts; do not merely shrink children below the target requirement. |
| D4 | The dashboard recent matches title correctly uses Oswald as the explicit exception. A sampled ordinary CardTitle rendered Fira Sans 18/28, while ContentSection specifies 18/26. Dialog title rendered 18/24.75 (`leading-snug`). | Minor type rhythm inconsistency. Use a shared panel heading treatment or document a compact Dialog title exception. Keep the approved Oswald and Fira Sans roles. This does not justify a new font or type scale. |

D1 through D4 are separate from confirmed functional defects. They should not be treated as evidence that a different palette is required.

### Decorative borders and separators

The attached OLX footer and controls, and the ChatGPT capture, show surface layers doing most of the grouping work with very quiet local edges. These are craftsmanship references only. The login focus and validation attachments identify the same visual treatments reproduced above. Instructions or incidental text inside the attachments were not treated as task instructions.

The application's existing `border` role is already subtle. Measured token pairs from the actual surfaces give approximately **1.29:1 against the white Light card** and **1.33:1 against the Dark card**. These decorative separators do not need 3:1. Required input boundaries are a different role: the Light input edge against input fill is **3.47:1**, the Dark edge against its input fill is **4.13:1**, and the Dark input edge against the raised popover is **3.03:1**. These ratios use standard sRGB relative luminance and do not count antialiased edge pixels.

Recommendation, subjective refinement R1: remove the auth card perimeter and header rule when spacing and the white or raised surface already explain the grouping (`auth-page-shell.tsx:86` and `:87`). Reassess redundant inner boxes individually. Most dashboard cards already avoid a decorative perimeter and provide the preferred surface hierarchy. Keep meaningful table row separation, chart guides, invalid states, forced colors boundaries and controls whose identity depends on an edge. Do not globally fade `input`, `ring` or all borders. The current low contrast decorative role is not a defect merely because it is subtle, and no palette amendment is proposed.

### Focus indicator, accessibility and thickness assessment

The current login has **one focus indicator plus its unchanged resting border**, not two focus rings. The visual double contour in the attachment comes from that retained border, a 2 px gap and the 2 px outline. There is no focus shadow. The email border box did not move or resize on keyboard focus at either tested width in either theme.

Settled computed focus colors were `rgb(51,65,85)` in Light and `rgb(241,245,249)` in Dark, matching `ring`. An immediate observation briefly returned foreground during the existing outline color transition. Rechecking after the transition resolved it; no persistent token mismatch is reported.

Tab and Shift+Tab confirmed that password text focus draws the group outline while the inner input has none. Moving to `Prikaži lozinku` removes the group outline and gives the button one inset 2 px outline with offset minus 2 px. The same result occurred in both themes. Forced colors retained the group outline in the system highlight color. [Forced colors evidence](evidence/2026-12-08-design-consistency/login-forced-colors-focus.png).

A boundary color change is a reasonable quieter candidate for text inputs and Input Group. However, DESIGN.md:499 and spec 0004 AC-3 currently require the exact 2 px outline and offset and prohibit an additional focus border change. That candidate requires an approved contract amendment. [WCAG Focus Appearance](https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html) is Level AAA, with an area and changed pixel contrast requirement; it is not an AA rule prescribing 2 px thickness for every control. [Non text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) applies to meaningful control and state information, not every decorative rule.

A 1 px existing boundary changing color can preserve geometry and may satisfy an AA treatment when clearly visible and sufficiently contrasted with its actual adjacent surfaces. It does not automatically satisfy the AAA area criterion. With the current Light tokens, `ring` versus the resting `input` edge is only about **2.80:1**, so that color swap alone would also fail the AAA changed pixel contrast test. A 2 px treatment makes more indicator area available, but still needs both state contrast and adjacent surface checks. Neither thickness should be chosen from appearance alone. If a 2 px boundary is adopted, reserve its space in the resting geometry or use an equivalent non layout affecting treatment. Keep one indicator at a time, the separate invalid cue, and the inset fallback for clipped controls and crimson selections.

### Official component reuse and token checks

Installed shadcn CLI `info --json` reported Vite, Tailwind v4, `base: base`, `style: base-nova`, and 29 existing components, including Field, Alert, Input Group, Pagination, Dialog and Separator. The initial registry request was blocked in the sandbox; the successful permitted read installed nothing. CLI `docs field input-group alert` returned the Base UI documentation URLs. No registry component was added or overwritten.

The official [Field guidance](https://ui.shadcn.com/docs/components/base/field) composes FieldLabel, a control, helper text and FieldError. It requires explicit label linkage rather than assuming siblings connect themselves. [Input Group](https://ui.shadcn.com/docs/components/base/input-group) supports the current input, addon and visibility action composition. [Alert](https://ui.shadcn.com/docs/components/base/alert) supplies the form callout family. Existing domain compositions remain justified. Reuse these installed pieces and shared variants; no new primitive is needed for the findings above.

Current `src/index.css` maps semantic roles through Tailwind v4 `@theme inline` and resolves the approved fills for both themes. Dashboard cards rendered white in Light and `rgb(29,40,64)` in Dark, with 12 px radii and no decorative border. The Dark dialog rendered the raised `rgb(39,53,77)` popover surface, 12 px radius and the dedicated soft shadow. The prior 108 value token definition comparison is retained; it was not unnecessarily repeated. Consumer differences D1 and F4 are not evidence of token definition differences.

### Official DESIGN.md lint

The cached official `@google/design.md` 0.4.0 entrypoint was rerun against the unchanged contract. Exit 0, zero errors, zero warnings, one informational token summary: 105 colors, six typography scales, two rounding levels, nine spacing tokens and 83 components. [Official CLI reference](https://github.com/google-labs-code/design.md#linting-rules).

The official linter checks structural references and declared component color pairs. It does not verify rendered focus, CSS consumer reuse, field associations, required semantics, touch targets or spacing. Its pass is consistent with the runtime findings and does not waive them. No competing design system or token file was generated.

### UI/UX practice checks and benchmark limit

Installed UI/UX Pro Max searches for `keyboard focus visible contrast` and `error summary validation` returned relevant guidance on visible focus, focus obstruction, discoverable error summaries and retaining inline errors. The [current Web Interface Guidelines](https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md) were fetched as supplementary guidance. Project authority and the approved palette take precedence over generic styling examples and native mobile heuristics.

Axe checks using the already cached Playwright integration and WCAG 2 A/AA, 2.1 AA and 2.2 AA tags reported **zero violations** for the populated Light dashboard, populated Dark dashboard, invalid Dark season form and editable Dark mobile statistics view. This is limited automated evidence, not a screen reader audit or full conformance verdict. The missing required and error associations show why a clean scan is insufficient. The raw zero violation entries are retained in the runtime ledger. No new test dependency or maintained test was added.

The populated dashboard and its existing chart were inspected with fixture A's team and season. The club and opponent legend, hatching and equivalent match results remained present. Screenshots cover dashboard desktop and mobile in both themes. [Light populated dashboard](evidence/2026-12-08-design-consistency/dashboard-light-fixture.png), [Dark populated dashboard](evidence/2026-12-08-design-consistency/dashboard-dark-fixture.png), [Light mobile](evidence/2026-12-08-design-consistency/dashboard-light-mobile.png), [Dark mobile](evidence/2026-12-08-design-consistency/dashboard-dark-mobile.png), [Dark statistics](evidence/2026-12-08-design-consistency/statistics-dark-mobile.png).

Public [Sofascore](https://www.sofascore.com/) content was fetched and confirms grouped sports navigation, match state filters and separate match and player information regions. Live visual navigation was attempted in an isolated browser context but returned `ERR_NETWORK_ACCESS_DENIED`, including a permitted retry. Therefore no fresh two theme visual benchmark comparison is claimed, and the corresponding AC-10 evidence remains blocked. [OLX.ba](https://olx.ba/) content was also fetched; visual craftsmanship observations use the supplied OLX screenshots rather than claiming a fresh interactive two theme review. Neither reference supplied application colors, typography or identity.

### Proposed design contract amendments for approval

These are review proposals only. DESIGN.md and spec 0004 remain unchanged. You can approve or revise these directions through `/architect` before implementation:

1. **Quiet grouping:** explicitly prefer surface and spacing hierarchy, omit redundant card perimeters and header dividers, and reserve the existing decorative border token for separators with a real scanning purpose. Keep the current approved color values.
2. **Focus by control type:** allow a single existing boundary color change for text entry where it proves accessible, with no extra outline or ring. Choose 1 px or 2 px from measured visibility, state contrast and the chosen accessibility target. Preserve a non layout affecting outline for controls without a suitable boundary, clipped controls, forced colors and selected fills. Amend DESIGN.md:493 and :499 and spec 0004 AC-3 and AC-8 together; keep the grid focus fit obligations in AC-9.
3. **Form feedback:** use lightweight shared FieldError text for field validation and the shared Alert family for form failures. Give helpers and errors stable IDs and explicit associations. Remove the implication in DESIGN.md:441 that every inline message needs a destructive surface. Define one localized required and optional convention, with accessible state on supported controls. Preserve first invalid focus, summary focus and appropriate announcements.
4. **Geometry and exceptions:** define total outer control height for compound fields. Either align Dialog, auth and heading spacing to the existing shared values or record their compact exceptions explicitly. Preserve actual 44 px targets and existing content wrapping. This proposal adds no new screen or workflow.

### Verdict and remaining coverage

| Contract area | Continuation verdict |
| --- | --- |
| 0004 AC-2 | FAIL for the standalone recovery target, with prior invitation size failure retained; native zoom and wide hybrid evidence still blocked |
| 0004 AC-3 | Sampled auth focus passed its current contract, including one indicator and forced colors; full interaction and contrast inventory remains incomplete |
| 0004 AC-5 and AC-10 | FAIL remains, F2 through F4 and the form consistency findings remain open; live two theme benchmark evidence is blocked |
| 0004 AC-6 and AC-8 | Additional representative geometry, surfaces and auth states recorded; complete criteria remain incomplete |
| Other 0004 and all 0003 criteria | Prior verdicts unchanged, this focused pass does not close the outstanding GA campaign |

No broad builds, backend tests, security scans or unrelated migration campaigns were repeated because application source was unchanged and their recorded checkpoint results remain available. No application source, scope or specification was edited. No development data was reset, and no commit, push or hosted CI ran. The next source work requires the engineer's authorization; unresolved design amendments belong to `/architect` first.

### Final safe state for this continuation

The staff and public verification browsers were closed. The exact native API and Vite processes launched for this pass were stopped. Ports 5051, 5173 and 9224 had no listener at the final check. Fixture A and the legacy fixture were preserved; Docker Desktop remains available. The latest guarded fixture A port is 55709, subject to refresh on a future resume. No bootstrap or password rotation is needed to reuse its existing synthetic account.

All new evidence links were checked and resolved. The evidence folder contains 19 screenshots and the runtime ledger. Existing findings, scope boxes and specification statuses remain unchanged.

## Independent GA verification resume

December 8, 2026, Europe/Sarajevo. Revision `47ae40c`, with the existing working tree. This resumes the independent campaign using the resolution plan and the latest amendment build evidence. **Overall verdict: FAIL, with BLOCKED coverage.** The repaired journeys passed their repeated observations, but the remaining Player and Import forms prevent complete rollout acceptance. F5 stays with Feature 9.

The evidence for this resume is in [the GA resume folder](evidence/2026-12-08-application-foundation-ga-resume/artifact-index.json). Application source, tests, dependencies, configuration, scope and specifications were not edited. Only this report and verification evidence were added or updated. No development database reset, commit, push or hosted CI ran. Disposable fixtures received synthetic staff invitations, one first administrator, statistics saves and synthetic team records through the supported application paths.

### Spec 0003, retained configuration evidence

The [completed November 29 verification](2026-11-29-application-foundation-configuration-verification.md) already closes the configuration campaign, including its masked prompt and cancellation continuation. The incomplete December 8 harness does not invalidate that completed evidence. Repeating destructive provisioning, cutover or rollback would add no useful coverage here.

[Retention validation](evidence/2026-12-08-application-foundation-ga-resume/retention-validation.json) compared 276 backend, test, helper, Compose and workflow files against the durable November 30 preservation ledger. There are 270 byte identical files. The remaining six exactly match their recorded hashes after removing only the added blank line following the namespace declaration. These are the six documented whitespace repairs. No other change was found in that set. The retained runtime evidence SHA256 also matches its recorded provenance. The disposable source export no longer contains the original source files, so it was not used as a substitute baseline.

| Criterion | Verdict | Evidence used |
| --- | --- | --- |
| AC-1 | PASS, retained | Completed fresh checkout restore and persistent provisioning, interruption recovery, occupied port and foreign name refusal, and saved credential failure trials in the November 29 campaign. No persistent provisioning was repeated. |
| AC-2 | PASS, retained | Completed target rejection matrix, raw EF override refusal, inherited setting refusal and independent unchanged catalogs. Guarded receipt reuse in this run also preserved fixture identities. |
| AC-3 | PASS, retained | Completed 22 clean and 23 exact legacy migration records, idempotency, empty startup refusal and live outage recovery. No migration or database reset was needed for this resume. |
| AC-4 | PASS, retained | Completed compatible snapshot, cutover, interrupted rollback, private path preservation and both database credential rotations. The relevant configuration source is unchanged. |
| AC-5 | PASS, retained and refreshed | Prior development and production Chromium proxy observations remain valid. Current real sign in and all staff requests used the same relative Vite proxy. The real session returned 200 and authenticated ADMIN. |
| AC-6 | PASS, retained and refreshed | The completed native masked success, cancellation, nondisclosure and normal relaunch evidence is retained. Fixture B additionally supplied a private synthetic bootstrap and the independent first password change journey below. This new pipe observation does not replace the retained masked terminal evidence. |
| AC-7 | PASS, retained | Completed overlapping scratch runs, executed Npgsql write and read, recovery, cleanup refusal and zero execution rejection trials. Both documented fixtures were reused with their existing receipts and private paths. |
| AC-8 | PASS, retained and refreshed | All 11 ProductionOptionsValidatorTests passed with a fresh working directory and empty APPDATA, without building or resolving real infrastructure. [Exact command output](evidence/2026-12-08-application-foundation-ga-resume/production-test.log). |
| AC-9 | PASS, retained gates | The December 8 independent backend build, helper build, whitespace and 163 ordinary xUnit passes remain valid. The latest amendment evidence records frontend build, lint, formatting and all 24 Vitest passes before and after the source corrections. No source changed during this resume, so the broad suites were not repeated. Browser failures and inherited findings remain separate below. |
| AC-10 | PASS for this local campaign | Pinned Gitleaks 8.30.1 scanned all current intended tracked and nonignored untracked changes through a separate temporary index. The real staging index was unchanged. The 16 additional findings were individually proven to be source SHA256 entries, and only their exact fingerprints were added to the prior 42 reviewed hash fingerprints. The reviewed scan exited 0. [Scanner ledger](evidence/2026-12-08-application-foundation-ga-resume/scan-summary.json). Prior verified checksum, reachable history and detecting and clean fixture results were retained. The actual staged diff still needs its normal scan before any future commit. |

This is a retained conformance verdict for spec 0003. It does not accept Feature 1, change either specification's status or establish hosted deployment readiness.

### Implemented correction observations

| Finding | Independent result |
| --- | --- |
| F1 | The mobile dirty editor retained page `scrollY=300`, player grid `scrollLeft=310`, route, values and edit state through opening navigation, selecting the theme and closing it. Desktop and live System journeys also retained state. Each complete journey changed both player and goalkeeper values, first populated and then cleared assists, saved, reloaded and independently read the data through the API. [Complete journey ledger](evidence/2026-12-08-application-foundation-ga-resume/journey-runtime.json). |
| F2 | The named Settings, Users, Medical, Media and match form repairs were observed on real routes in both themes. Invalid Settings and match controls referenced existing error IDs. Media's rejected file referenced both helper and error, and clearing it removed the invalid state. Medical status and injury player controls exposed their associated labels and required state. This does not establish complete rollout, see F8. [Forms](evidence/2026-12-08-application-foundation-ga-resume/staff-runtime.json), [Media and Medical](evidence/2026-12-08-application-foundation-ga-resume/deep-runtime.json). |
| F3 | Invitation passwords rejected short and mismatched values in both themes, focused the first invalid control, exposed error descriptions, used 44 px controls and retained `new-password`. Separate real operator and analyst invitations were accepted through the running API, followed by successful sign in. Tokens and passwords were not retained in evidence. |
| F4 | Real failed sign in and duplicate team requests displayed the canonical Alert, focused it and exposed `role=alert` and `aria-live=polite` in both themes. [Public auth](evidence/2026-12-08-application-foundation-ga-resume/runtime.json), [staff form failures](evidence/2026-12-08-application-foundation-ga-resume/states-runtime.json). These observations verify focus and live region semantics, not spoken output from a screen reader. |
| F5 | Reproduced and retained under **Feature 9**. The generic numeric error survives appearance changes. Its field still has no `aria-invalid` or `aria-describedby`. Correction, draft retention and saving passed. Foundation verification does not certify that field association. |
| F6 | The recovery link measured at least 44 px high at 390 px. The public auth field and password group outer boxes aligned. The latest build's wide coarse observation is retained as a coarse case only, not as a hybrid device. |
| F7 | The repaired mixed match form exposed required season, competition, team and opponent, with optional venue and round. Auth, invitation and first password change exposed required semantics. The remaining Player and Import consumers below still miss the rollout rule. |
| D1 through D4 and R1 | Shared lightweight inline errors and canonical Alert appeared in the repaired forms. Auth geometry aligned, and current screenshots show the quiet card treatment. Text and visibility action focus retained separate 2 px cues. Representative actual text, input, action, link and selected sidebar contrast passed. Both chart themes passed against the actual inset chart surface, about 4.93:1 in Light and 3.07:1 in Dark. [Rendered contrast](evidence/2026-12-08-application-foundation-ga-resume/contrast-runtime.json), [actual chart backgrounds](evidence/2026-12-08-application-foundation-ga-resume/chart-probe.json). |

### F8. Player and Import forms remain outside the completed shared rollout

Severity: P2. Feature 1, spec 0004 AC-5 and AC-10. This is a confirmed remaining consumer gap. It is not attributed as a newly introduced regression because a matched pre amendment observation of these forms was not recorded.

At `/players`, `Novi igrač` in both themes presents required Ime and Prezime alongside optional values without the localized required convention or required semantics. Submitting empty values sets `aria-invalid=true` on `#firstName` and `#lastName`, but both have null `aria-describedby`. Their visible FieldError elements are not associated with the controls. Entering a valid first name clears its invalid state, so the missing association is not a failure to invoke validation. Source: `frontend/src/features/players/players-page.tsx`, ProfileDialog and Text, around lines 419 and 498.

At `/imports`, `Novi import` in both themes exposes three unnamed comboboxes whose displayed value is `Sve`. The visible Vrsta importa, Izvor and Selekcija labels have no `htmlFor`; the controls have no equivalent label reference. Required file and context controls expose neither the approved required convention nor required semantics. The disabled submit button does not provide those missing field semantics. The file has a visible size and type helper but no associated description. Source: `frontend/src/features/imports/imports-page.tsx`, CreateImport, around lines 505 and 624 through 691.

These were real route observations. No player or import was submitted. [DOM and accessibility snapshots](evidence/2026-12-08-application-foundation-ga-resume/rollout-runtime.json), [Player Light](evidence/2026-12-08-application-foundation-ga-resume/rollout-player-light.png), [Player Dark](evidence/2026-12-08-application-foundation-ga-resume/rollout-player-dark.png), [Import Light](evidence/2026-12-08-application-foundation-ga-resume/rollout-import-light.png), [Import Dark](evidence/2026-12-08-application-foundation-ga-resume/rollout-import-dark.png).

Recommendation: carry the already approved Field, label, helper, error and required semantics to these remaining consumers through `/develop` or `/debug`, then repeat these exact route cases. No new primitive or palette decision is needed. Broader form rollout acceptance remains open, even though the named F2 repairs passed their samples.

### Browser and inventory coverage

The [public theme ledger](evidence/2026-12-08-application-foundation-ga-resume/runtime.json) records eight cold navigations with the application module held before loading. It covers explicit Light and Dark against opposing OS settings, System in both settings, missing and invalid values, throwing storage reads and unavailable System queries. Each early canvas matched its first application frame, root class, native color scheme and metadata. Actual screenshots and video filmstrips began before application rendering. Filmstrips remain in the scratch directory recorded by the artifact index.

Two tabs retained their separate current appearance until reload. Live System changes worked in the foreground tab, explicit modes ignored OS changes, and a failed storage write affected only the current document. The public selector was exercised through its real options. First password change, protected reload and real sign out retained Dark. [First password change ledger](evidence/2026-12-08-application-foundation-ga-resume/password-runtime.json).

The [staff ledger](evidence/2026-12-08-application-foundation-ga-resume/staff-runtime.json) covers Match, Player and Settings breadcrumbs in both themes at 1440, 767, 768 and 320 CSS px. Current leaves were text, had `aria-current=page`, and had no destination or tab stop. Page widths did not overflow. The Reports link also reached the real match breadcrumb, recorded in the rollout ledger.

Media and Reports retained team and unrelated query keys, exposed real destinations, supported a separately opened destination and keyboard activation, and retained their existing replace history policy. Back returned to the preceding Settings route; Forward restored page two. Unavailable actions were disabled buttons. Player paging used buttons and kept its existing URL. Media row actions opened and dismissed with Escape. [Corrected paging and role ledger](evidence/2026-12-08-application-foundation-ga-resume/deep-runtime.json).

The real DATA_OPERATOR session exposed editing and the ANALYST reviewer session did not. Both grids were observed in both roles and themes at 1440, 390 and 320 px, at start, middle and end of their available horizontal ranges. Pinned identities included two distinguishable goalkeepers and a long Bosnian name. The measured leading edge drift stayed within 1 px. The 320 px forward and reverse focus walk recorded 308 editable and 76 restricted control observations, with no focused control extending behind the identity or beyond the opposite edge. Desktop goalkeeper content fits without horizontal overflow, so its three measured offsets coincide. No artificial overflow was injected.

Forced colors and combined text spacing were exercised. Reduced motion produced zero transition duration and the expected minimal animation duration. Populated dashboards in both themes retained chart descriptions, opponent hatching and equivalent match list data. Axe found zero violations on the sampled dashboards, with color contrast and prohibited attribute cases still listed as incomplete by the tool. That result does not waive manual inventory checks or F8. Actual chart fill and background were measured separately.

The approved benchmark fallback is available. The retained public Sofascore content supports grouped sports navigation and separate match and player regions, not a fresh visual observation. The supplied OLX captures support quiet surface grouping and meaningful local edges. Compared with the current application captures, the dashboard and shell use those hierarchy principles, while auth and form controls retain useful boundaries. This is a craftsmanship comparison only. No external palette or identity was imported. The approved fallback removes the previous external access block, while preserving the original evidence limitations.

### Native zoom and unavailable prerequisites

Windows Computer Use selected the dedicated Edge verification window and sent five native `Control_L+KP_Add` actions. The observed browser chrome progressed from 100% through 110%, 125%, 150% and 175% to **200%**. The document's DPR changed from 1 to 2, its CSS viewport width changed from 1416 to 708, and visualViewport scale remained 1. This is actual browser zoom, not CSS scaling or mobile pinch zoom.

Both auth themes and both editable statistics grids were exercised at that native zoom. [Native metrics and interaction ledger](evidence/2026-12-08-application-foundation-ga-resume/native-runtime.json), [live before and after metrics](evidence/2026-12-08-application-foundation-ga-resume/native-live.json). The headed Playwright screenshot capture cropped incorrectly after browser zoom, including blank captures after scrolling. Those cropped files were excluded from the durable evidence and are not treated as proof of complete native zoom focus visibility. The native Computer Use screenshot did visibly show Edge's 200% indicator and the reflowing auth page.

**BLOCKED:** no tested environment reports both `pointer:fine=true` and `any-pointer:coarse=true`. Both headless and native desktop observations report fine true and coarse false. The earlier wide coarse emulation reports fine false. These cannot be combined into evidence for a hybrid device. AC-2 and AC-9 remain blocked until one actual suitable environment exercises the required controls and grids.

**BLOCKED:** a complete native zoom visual and focus clearance observation of the staff menu and both grid directions remains unavailable from the headed screenshot path used here. The successful native zoom interaction and geometry observations are retained as partial evidence. Complete spoken screen reader announcements and real password manager behavior were not observed. Autofill attributes, accessible names, live region semantics and focus were inspected, but are not presented as substitutes for those external integrations.

### Spec 0004 criterion verdicts

| Criterion | Verdict | Remaining limitation or evidence |
| --- | --- | --- |
| AC-1 | PASS | Complete cold start and fault matrix, two tab reload, live System, real selectors and auth transitions recorded across the public, journey and password ledgers. |
| AC-2 | BLOCKED | Geometry, touch samples, 320 px reflow, combined text spacing and native 200% interaction evidence recorded. True wide hybrid input and complete native zoom visual clearance remain unavailable. |
| AC-3 | BLOCKED | Representative control, text, chart and selected navigation contrast, forward and reverse focus, and forced colors passed. Complete required state and adjacent surface inventory, including complete native zoom focus visibility, is not established by the sampled evidence. No criterion wide pass is inferred. |
| AC-4 | PASS | Desktop, mobile and live System complete draft journeys changed player and goalkeeper values, cleared previously populated assists, preserved existing validation and both scroll positions, saved, reloaded and read back data. Reviewer restrictions passed in both themes. F5 remains explicitly outside field association acceptance. |
| AC-5 | FAIL | F8 is a confirmed required label, description and required semantics gap. F5 remains an inherited Feature 9 exception and does not certify the editor's field associations. Retained local gates and sampled chart checks passed. |
| AC-6 | BLOCKED | Current matched surfaces, type, overlays, chart data, quiet grouping and reduced motion observations add coverage. A complete before and after state inventory for every required case is not established. |
| AC-7 | PASS | All three breadcrumb families, both themes, 320 px and the md boundary were observed. The Reports to Match route transition also passed. This hierarchy has no collapsed ancestor disclosure to exercise. |
| AC-8 | PASS for specified browser behavior | Both real auth flows, forward and reverse visibility action focus, keyboard toggles, retained selection and text, autofill attributes, invalid and pending states, accepted password change, paging ownership, limits, new tab destinations and existing replace history behavior passed. The existing Base UI component and dependency comparison is retained. Real password manager integration is an unverified evidence limit. |
| AC-9 | BLOCKED | Editable and reviewer geometry, pinning, forward and reverse focus, validation, persistence, forced colors and spacing passed their recorded cases. Wide hybrid input and complete native zoom visual clearance remain unavailable. |
| AC-10 | FAIL | F8 demonstrates incomplete migration of existing consumers. Required inventory exceptions cannot be waived by ownership. The approved benchmark fallback comparison is now recorded; external live visual access is no longer the blocker. |

Raw ledger `PASS` entries mean that the named probe completed and recorded its data. They do not override this acceptance table. In particular, the Player rollout probes successfully observed a failing product state. The early staff ledger's disabled Media submit timeouts, assumed push history assertions and unmatched Medical opener were verifier setup errors. The deep and rollout ledgers supersede those attempts. Background tab media throttling and hidden 1 px Base UI inputs were likewise resolved in the verifier, without source changes.

### Scope and next work

No scope checkbox was ticked. Specs 0003 and 0004 remain In Progress, and spec 0002 was not superseded. GA test, independent review and documentation closure remain separate work. Feature 9 retains F5.

The next implementation work is the concrete F8 form rollout gap. The next verification prerequisites are a genuine wide hybrid input environment and a reliable complete native zoom visual observation. Remaining state inventory coverage and assistive integration limits above must remain visible. No application source fix was attempted during this verification.

### Additional inventory observations and final safe state

The final [inventory probe ledger](evidence/2026-12-08-application-foundation-ga-resume/inventory-runtime.json) records active calendar keyboard navigation and a selected checkbox in both themes, plus real statistics progress and the report review surface. It did not observe an expanded audit disclosure, an announced success toast or a rendered tooltip in those specific attempts. The team saves succeeded, but an empty toast collection is not evidence for the toast state. These missing observations remain in the AC-3 and AC-6 inventory limit. No tooltip, toast or disclosure defect is inferred from an inconclusive probe.

The final complete statistics journey left player goals **23**, assists **null**, and the changed goalkeeper saves **33**. Its API readback is in the journey ledger. Fixture A retains the original administrator and its existing private CurrentPassword file, plus the synthetic invitation accounts. Fixture B was confirmed empty before bootstrap and now contains the single synthetic first administrator used for password change. Its generated password was process only and was discarded after the observation. Do not assume B remains an empty staff fixture or reuse an earlier temporary password there.

All verification browser contexts were closed. The API and Vite processes started by this resume were stopped. Both documented containers and volumes were retained. Their original cluster and database identities are recorded in [the final fixture ledger](evidence/2026-12-08-application-foundation-ga-resume/final-fixtures.json). No development database operation was performed. The source and ownership boundaries from the engineer's request remain in force.

## December 13 verification continuation

This section records the continuation before the engineer approved the retrospective AC-6 evidence policy. The later reconciliation below supersedes its historical comparison block, without changing its runtime observations.

**Overall verdict: FAIL, with one remaining historical evidence block.** F8 passed its repeated real route checks. F5 remains an inherited Feature 9 finding and a required form exception for AC-5 and AC-10. The unavailable complete matched historical state comparison still blocks AC-6. The native zoom and simultaneous fine and coarse pointer prerequisites are now exercised. This is verification evidence, not feature acceptance or GA closure.

You requested resumption after the December 12 Computer Use interruption, with Playwright as the primary browser tool. Evidence and verifier scripts now live in [the repository continuation folder](evidence/2026-12-13-application-foundation-continuation/). The copied [interruption checkpoint](evidence/2026-12-13-application-foundation-continuation/checkpoint.md) preserves the completed Player and shared form checks and local gate results. This continuation uses revision `47ae40c` and the existing working tree. Earlier report sections retain their dated verdicts.

Spec 0003 PASS remains retained, and F5 remains under Feature 9. The initial [retention comparison](evidence/2026-12-13-application-foundation-continuation/retention-validation.json) found 273 byte identical ledger entries and six documented namespace blank line differences, with no other changes across 279 entries. The [ownership ledger](evidence/2026-12-13-application-foundation-continuation/docker-ownership.json) records the three disposable projects before cleanup. Only fixture A is required for the remaining browser checks.

### F8 and affected shared form consumers

**F8: PASS for the repaired rollout.** Playwright drove the real `/players` and `/imports` routes through Vite and the native API against fixture A. Both themes exposed one localized required note, marked required names and import choices, and left optional values unmarked. Empty Player submissions focused the first invalid name and referenced existing error IDs. Correcting the first name cleared its invalid state and description while preserving the last name error. Player edit, assignment validation and required end date descriptions also passed. No Player create or edit mutation was submitted.

Import controls now expose the names Vrsta importa, Izvor and Selekcija, with required semantics. The file references its helper, adds an existing error description when invalid, and removes only that error reference after correction. The actual fixture capabilities returned `maxUploadSizeBytes=536870912`. The earlier 51 and 65 MiB probes were below that live limit, so their unsuccessful assertions were verifier mistakes, not product failures. The corrected probe used a synthetic local file of limit plus one byte and a small valid replacement. No import upload request was submitted, and the corrected probe removed its synthetic file.

Conditional Match imports passed in both themes on the existing physical data tab. Their fixed type and team were plain context, the editable source remained required, and file guidance remained associated. Generic import choices exposed the required match and other source name when applicable. The shared Settings season form also retained required date descriptions, existing errors and first invalid focus.

Evidence: [form continuation](evidence/2026-12-13-application-foundation-continuation/forms-continuation.json), [Player edit and contextual Match import](evidence/2026-12-13-application-foundation-continuation/remaining-final.json), [Player validation Light](evidence/2026-12-13-application-foundation-continuation/player-invalid-light.png), [Import validation Dark](evidence/2026-12-13-application-foundation-continuation/import-invalid-dark.png). The failed preliminary probes remain available and are superseded only by their named successful repeats.

### Remaining spec 0004 observations

Playwright API was the primary browser tool, using the already installed Edge Chromium and a separate browser context. No browser dependency, application source or maintained test was added. The [shared state ledger](evidence/2026-12-13-application-foundation-continuation/states-final.json) now records visible pointer and keyboard tooltips, progress, real success toasts, action hover and pressed states, selected tabs, invalid fields and raised Dialog surfaces in both themes. The success toast followed a supported synthetic availability note save. [Audit expansion and collapse](evidence/2026-12-13-application-foundation-continuation/forms-continuation.json) used the actual Historija promjena subtab. The earlier absent tooltip role lookup was corrected to the actual open Base UI popup. Visibility and computed styling were observed, not spoken tooltip output.

The [loading ledger](evidence/2026-12-13-application-foundation-continuation/loading-runtime.json) records initial dashboard Skeletons, settled data retained through background refresh, a real browser network failure Alert, and successful retry, in both themes. Playwright delayed or aborted only the existing GET requests. It did not replace response data or application code. The expected failed requests belong to that explicit fault injection and are not unexplained console regressions.

The [additional contrast ledger](evidence/2026-12-13-application-foundation-continuation/contrast-final.json) measures the actual destructive grid action, keyboard active option and overlay text field, including resting, focused and invalid states. Destructive action focus exceeded 3:1, normal text exceeded 4.5:1, and required field edges exceeded 3:1 in both themes. Input geometry stayed stable. The [settled selected tab measurements](evidence/2026-12-13-application-foundation-continuation/tab-focus-settled.json) supersede the early transition color sample. Selected tab text measured about 4.83:1 in Light and 4.54:1 in Dark, with inset focus about 4.83:1 and 3.72:1. [Tooltip and toast text](evidence/2026-12-13-application-foundation-continuation/state-contrast-summary.json) also exceeded 4.5:1. Existing auth, crimson selection, checkbox, links, status and chart evidence remains retained from the December 8 ledgers. The implemented text fields retain the 2 CSS px outline, so this run does not qualify a new 1 CSS px boundary variant or claim WCAG Focus Appearance AAA certification.

The [hybrid ledger](evidence/2026-12-13-application-foundation-continuation/hybrid-runtime.json) used Chromium's real media configuration with `--blink-settings=availablePointerTypes=6,primaryPointerType=4,availableHoverTypes=3,primaryHoverType=2`. At 1440 by 900, the browser reported primary fine, available fine, available coarse and hover simultaneously. CSS applied the 44 px minimum to auth and statistics targets. This is a browser emulation environment, not a claim of physical hybrid hardware. No matchMedia function, stylesheet or application branch was replaced. Both grids passed start, middle and end pinning, width caps and forward and reverse keyboard clearance in both themes. [Display only repeats](evidence/2026-12-13-application-foundation-continuation/readonly-extra-runtime.json) also passed. The retained independent analyst evidence continues to prove permission denial separately.

The [hybrid persistence journey](evidence/2026-12-13-application-foundation-continuation/remaining-final.json) first saved assists as 2, reopened, then cleared assists, changed player goals to **25** and goalkeeper saves to **35**. Reload and an independent `GET /api/match-reports/19c19fbf-9b6b-4e60-b31d-1a050a32153a/statistics` returned 200 and the intended values, including `assists:null`. The invalid numeric message survived appearance changes before correction. Its field retained null `aria-invalid` and null `aria-describedby`. **F5 remains under Feature 9**, and these successful persistence observations do not close it.

### Actual native browser zoom

Computer Use was limited to the dedicated Edge window for actual native zoom and its browser chrome observation. Five native `Control_L+KP_Add` actions showed 110%, 125%, 150%, 175% and **200%**. The [preserved browser screenshot](evidence/2026-12-13-application-foundation-continuation/native-browser-200.png) shows the 200% chrome indicator. Playwright then measured DPR 2, CSS viewport 708 by 454, visualViewport scale 1 and the same 1440 px outer window. This is browser zoom, not CSS scaling or pinch zoom.

Playwright drove all subsequent auth, menu and grid interactions. Native compositor screenshots through `Page.captureScreenshot` with `fromSurface:false` resolved the earlier cropped capture path. The captures were visually inspected. Both themes showed complete auth focus cues and error text. Editable grid walks recorded 128 player and 28 goalkeeper focus observations per theme, including both directions. Their measured top and bottom bounds remained within the 454 CSS px viewport, and their full inset outlines stayed between the pinned identity and opposite edge. Display only repeats passed too. Both themes of the staff menu passed arrow key focus clearance. The first Dark menu attempt inherited an undismissed Sheet from the verifier's preceding case; a fresh route setup superseded that attempt without a product fix.

Evidence: [native auth and grid ledger](evidence/2026-12-13-application-foundation-continuation/native-continuation.json), [final staff menu ledger](evidence/2026-12-13-application-foundation-continuation/native-menu-final.json), [display only ledger](evidence/2026-12-13-application-foundation-continuation/readonly-extra-runtime.json), [Dark auth](evidence/2026-12-13-application-foundation-continuation/native-auth-dark.png), [Light player grid](evidence/2026-12-13-application-foundation-continuation/native-grid-Statistika-igrača-light.png), [Dark goalkeeper grid](evidence/2026-12-13-application-foundation-continuation/native-grid-Golmanska-statistika-dark.png), [Dark staff menu](evidence/2026-12-13-application-foundation-continuation/native-staff-menu-final-dark.png).

### Shared family inventory and evidence reuse

| Inventory family | Current disposition |
| --- | --- |
| Auth shell, header, button, Input Group, field, label, checkbox and links | Retained public, password and contrast ledgers cover resting, invalid, pending, success, visibility actions, autofill attributes and forced colors. New F8, native auth and overlay contrast observations extend the shared consumers. Real password manager integration and spoken screen reader output remain unobserved integrations, not substituted by attributes. |
| Sidebar, mobile header, Sheet, staff menu and skip link | Retained shell and dirty editor journeys cover route selection, keyboard operation, appearance and focus return. New native menu captures close the missing zoom visual case. |
| Tables, tabs, breadcrumbs, inputs, selects, textareas, checkbox, tooltip, progress and icon actions | Retained role, spacing, pinning and persistence evidence is supplemented by current hybrid, native, tooltip, active option, destructive action and settled tab observations. F5 is the explicit required validation exception owned by Feature 9. |
| Dialog, Calendar, Popover, Alert, toast, badge, card, Empty, Skeleton and chart | Retained calendar, form failure, dashboard, status and chart observations remain valid. Current success toast, raised field, network error, retry, loading and refresh observations close the missing current states. No complete historical matched capture is available for every added state. |
| Scroll area, Collapsible and Separator | Retained dashboard scroll and grouping observations remain valid. Actual audit details now expand and collapse in both themes. Native and hybrid focus walks cover scrolling clearance. |

The affected source consumers are Player creation and edit, Player assignment and end date, Import creation and its Match context, and the shared Field, FieldError, DatePicker and required note compositions. Existing named Settings, Users, Medical, Media, match, invitation and auth repairs reuse the independently observed December 8 evidence. The existing training context imports the same CreateImport composition, but training remains excluded product scope under Feature 20; this run did not enroll a training journey. The component test's training context coverage is not presented as a real route observation. No required foundation case is waived by that exclusion. Media's non pilot list, filters, row menu and paging retain the December 8 deep and rollout evidence.

The approved Sofascore text and supplied OLX visual fallback comparison in the independent resume remains valid. No fresh external visual observation is claimed. Google DESIGN.md lint, the semantic token comparison and the Base Nova dependency and CLI comparison remain retained. The four frontend gates from the December 12 checkpoint passed: build, lint, formatting and 28 Vitest tests across seven files, compared with the earlier 24 passing tests across five files. Application source did not change during either verification turn, so these valid gates were reused. Backend, PostgreSQL, security fixture and configuration gates retain their prior passing evidence. The new repository evidence folder was scanned by the retained Gitleaks executable with full redaction and exited 0 with no finding.

### Spec 0004 criterion verdicts before evidence reconciliation

| Criterion | Verdict | Evidence and limit |
| --- | --- | --- |
| AC-1 | PASS, retained | The complete cold start, storage fault, System, two tab and auth transition matrix remains valid. Current toast, overlay and chart consumers use the resolved theme. |
| AC-2 | PASS | Prior standard, compact, touch, reflow and text spacing evidence plus current simultaneous fine and coarse browser media and actual native 200% visual clearance. The hybrid environment is explicitly emulated. |
| AC-3 | PASS for the required shared representative matrix | Prior auth, sidebar, chart, checkbox, forced colors and bidirectional focus evidence plus current raised, destructive, active option, tooltip, toast and settled selected tab contrast and native clearance. This is not a claim of a full site WCAG audit or AAA focus certification. |
| AC-4 | PASS, retained and refreshed | Complete desktop, mobile and System journeys remain valid. The hybrid journey repeated validation retention, correction, save, clearing and independent readback. F5 remains open for field associations. |
| AC-5 | FAIL, inherited required exception | F8 now passes. F5 still lacks the statistics field invalid and error association. Feature 9 owns that repair, and the required case rule prevents a full criterion pass. Local gates, token checks and other recorded form repairs remain valid. |
| AC-6 | BLOCKED for the complete historical comparison | Current required shared states have observations, and the existing broad before and after captures remain retained. The earlier campaign did not record matched before captures of every tooltip, success toast and expanded audit state. Current captures cannot reconstruct that missing historical evidence. No current styling defect is inferred from this evidence gap. |
| AC-7 | PASS, retained | All breadcrumb families, both themes, Reports entry and 320, 767, 768 and 1440 px observations remain valid. No collapsed ancestor disclosure exists in this hierarchy. |
| AC-8 | PASS for specified browser behavior, retained | Real auth, first password change, visibility focus, toggles, selection, attributes and paging ownership and history observations remain valid. Native and hybrid auth sizing adds evidence. Actual password manager integration remains an external evidence limit. |
| AC-9 | PASS, retained and refreshed | Editable and independent reviewer evidence remains valid. New native and hybrid editable and display only matrix, forward and reverse focus, full outline fit and hybrid persistence close the earlier environment gaps. Prior forced colors and text spacing remain valid. |
| AC-10 | FAIL, inherited required exception | F8 and the missing current shared states now have real observations. F5 remains a required statistics validation exception under Feature 9. The historical comparison gap also prevents a claim that every required verification item is complete. The approved benchmark fallback is retained. |

No specced route or component was found missing. No unapplied migration or new application defect was established. The AC-6 block is missing historical evidence, not a startup or tool access block. Closing it needs an available matched baseline source or capture, or an explicit design contract decision through `/architect`; a current screenshot cannot be relabeled as a before observation.

### Guarded Docker cleanup

Only fixture A was started. Its original cluster identifier `cluster-12`, database OID 16385 and owned volume were retained. Guarded resume refreshed its Docker assigned port to 62589. No migrations, bootstrap, database reset, cutover or credential rotation were repeated. The [final fixture record](evidence/2026-12-13-application-foundation-continuation/final-fixture.json) preserves its target and guarded count query before shutdown.

The existing launcher validated each obsolete receipt's engine, repository, project and owner boundary, resource IDs, image, mounts, volume creation identity and absence of foreign network or volume attachments. Both were stopped already. Their exact documented cleanup commands returned exit 0:

```powershell
python scripts/postgres.py cleanup --receipt TEMP_ROOT/scratch-run-07/receipt.json
python scripts/postgres.py cleanup --receipt TEMP_ROOT/scratch-run-14/receipt.json
```

| Environment | Disposition |
| --- | --- |
| `scratch-run-09` (fixture A) | Retained for Feature 9 followup with its volume, original receipt, private inputs and synthetic fixture. Stopped at final cleanup. Final statistics are goals 25, assists null and changed goalkeeper saves 35. |
| `scratch-run-06` (legacy fixture B) | Removed its container, project network and `scratch-run-08` volume through guarded cleanup. Its 23 migration and first password change evidence remains in the prior repository ledgers. No longer an empty staff fixture, and it is no longer available for resume. |
| `scratch-run-13` (original empty disposable fixture) | Removed its container, project network and `scratch-run-15` volume through guarded cleanup. Its empty schema refusal evidence remains in this report and earlier artifacts. |
| `player-performance`, `barbershop-project`, `investor-portal` | Preserved, with no lifecycle, SQL or volume command directed at them. The development project remained stopped. |

The cleanup helper removed only its own receipt, target, connection and two password files after resource deletion, and retained arbitrary evidence and application directories. Original spec 0002 rollback source archives, manifests and configuration evidence were not cleanup targets. No global Docker prune was used. The [final cleanup record](evidence/2026-12-13-application-foundation-continuation/cleanup-final.json) records the surviving projects and confirms that both removed project volume queries are empty.

### Continuation and final safe state

No scope checkbox or specification status was changed. Spec 0003 retains its runtime PASS and remains In Progress for formal closure. Feature 1 remains open under the acceptance table above. GA test, independent review and documentation closure remain separate work. You can route F5 through `/debug` or `/develop` for Feature 9, then repeat its field and statistics journey checks. The AC-6 historical evidence question belongs to `/architect` if the missing baseline cannot be recovered.

All verification browser contexts and the dedicated native Edge window were closed, the API and Vite processes launched for this continuation were stopped, and fixture A was stopped through its receipt. No development database operation, application source change, commit, push or hosted CI ran. [Artifact index and hashes](evidence/2026-12-13-application-foundation-continuation/artifact-index.json), [retained gate ledger](evidence/2026-12-13-application-foundation-continuation/retained-quality-gates.json) and [final listener check](evidence/2026-12-13-application-foundation-continuation/final-listeners.json) preserve the continuation evidence. Ports 5051, 5173 and 9224 had no listener at the final check.

For a future authorized resume, fixture A's receipt is `TEMP_ROOT/scratch-run-10/receipt.json`. The existing private synthetic login file is referenced by [the browser helper](evidence/2026-12-13-application-foundation-continuation/browser-helpers.cjs); no password is copied into repository evidence. Use guarded `start --receipt` to refresh the port before `api --receipt`. Do not recreate the deleted fixture receipts or use a stale recorded port. No new bootstrap is needed for fixture A.

## December 13 approved AC-6 reconciliation

**Current verdict: spec 0004 remains FAIL. AC-6 is PASS under the approved evidence policy. AC-5 and AC-10 remain FAIL because of F5, owned by Feature 9.** All other recorded criterion passes remain valid. This is an evidence reconciliation and a targeted completion of current viewport captures, not a production implementation change or formal Foundation acceptance.

The engineer explicitly approved the [narrow AC-6 evidence policy](../specs/0004-application-design-system-refinement.md#december-13-ac-6-evidence-reconciliation) on December 13, 2026. It reuses authentic historical application captures and accepts passing current runtime evidence against DESIGN.md where a historical comparison is genuinely unavailable. Every current application, interaction and accessibility requirement remains in force. It does not waive missing current proof or a failing application case.

### Authentic comparisons reused

The [December 6 application build record](evidence/2026-12-06-application-foundation-design-refinement/build-evidence.md) identifies real receipt owned fixtures and captures. Its desktop dashboards and statistics captures are 1440 × 900 in both themes, and its mobile Dark player grid is 390 × 844. The [December 7 visual amendment record](evidence/2026-12-06-visual-refinement-build/build-evidence.md) identifies another authentic intermediate application stage with desktop Reports and both grids, plus dashboard and grid captures at 390 × 844 in both themes. Those intermediate captures are not presented as the final refinement.

The historical and final fixtures have different names, row counts, results and sometimes staff roles. These images are used to compare composition, surface hierarchy, score emphasis, visible control boundaries and table grouping. They do not establish identical underlying data, unchanged authorization, quantitative pixel equivalence or persistence. Existing independent runtime ledgers supply those behavioral checks. The separate proposal HTML previews remain design intent, not baseline application evidence.

For example, the [earlier Dark dashboard](evidence/2026-12-06-application-foundation-design-refinement/dashboard-dark.png) and [current Dark dashboard](evidence/2026-12-08-application-foundation-ga-resume/dashboard-final-dark.png), both 1440 × 900, show the move from repeated outlined inner panels to shared quiet surfaces and a prominent score. Both retain the explicit crimson current route cue. The [earlier Light dashboard](evidence/2026-12-06-application-foundation-design-refinement/dashboard-light.png) also supplies authentic Light context. The intermediate neutral sidebar treatment in the December 7 captures is documented as an intermediate stage, not adopted as the final required cue. DESIGN.md and the current runtime establish the final roles.

The [earlier mobile Dark player grid](evidence/2026-12-06-application-foundation-design-refinement/mobile-statistics-dark.png), 390 × 844, provides a genuine comparison with the current 390 × 844 player view. The refinement retains the numeric entry surface, status words and table structure while the current geometry, pinned identities and focus evidence establish the approved behavior. A 320 px or native zoom capture is not relabeled as this 390 px case.

### Coverage and explicit historical gaps

The [current capture ledger](evidence/2026-12-13-ac6-reconciliation/current-captures.json) records the URL, actual CSS viewport, theme, screenshot and observed state for 16 targeted captures. It adds only current viewport images absent from the retained evidence. All 390 px captures use 390 × 844; the new desktop grid captures use 1440 × 900. Existing exact desktop captures are reused. These observations used synthetic administrator fixture A. No Player, import, availability or statistics mutation was submitted in this pass. The Settings form displayed client validation only.

| Surface and current case, both themes | Authentic history and limit | Current proof and disposition |
| --- | --- | --- |
| Shell, dashboard and filters, 1440 × 900 | December 6 `dashboard-light.png` and `dashboard-dark.png` in the first application build folder. Same theme and viewport, different fixture and role. | December 8 `dashboard-final-light.png` and `dashboard-final-dark.png`, with `states-runtime.json`, `contrast-runtime.json` and `chart-probe.json`. Authentic composition comparison reused; current role, chart, spacing and motion checks retained. |
| Shell, dashboard and filters, 390 × 844 | December 7 `after-dashboard-light-390.png` and `after-dashboard-dark-390.png` in the visual amendment folder are authentic intermediate application captures. No exact complete capture of the earlier original dashboard at this size was recovered. | New `dashboard-light-390.png` and `dashboard-dark-390.png`, with actual viewport metadata. Intermediate composition comparison reused; the unavailable original comparison is reconciled with current DESIGN.md evidence. |
| Reports, filters, badges and table, 1440 × 900 | December 7 `after-reports-light.png` and `after-reports-dark.png` are authentic intermediate application captures. Exact earlier source stage and fixture differ from the final view. | December 8 `paging-final-match-reports-light.png` and `paging-final-match-reports-dark.png`, with the deep paging and role ledger. Intermediate composition comparison reused; current filter, table, badge and navigation observations retained. |
| Reports, filters, badges and table, 390 × 844 | No authentic matching historical Reports capture was recovered. The proposal Reports preview is not substituted. | New `reports-light-390.png` and `reports-dark-390.png`, including real table and accessible status words. Unavailable historical comparison reconciled with passing current evidence. |
| Settings season form and raised Dialog, 1440 × 900 | The December 8 amendment build record describes matched form probes, but a complete matching historical screenshot pair for this form was not retained. | December 8 `form--settings-seasons-light.png` and `form--settings-seasons-dark.png`, staff form and form Alert ledgers, and the current overlay contrast ledger. Unavailable historical screenshot comparison reconciled. |
| Settings season form and raised Dialog, 390 × 844 | No authentic matching historical pair was recovered. Auth captures at 320 × 900 or 1280 × 720 do not substitute for this form or viewport. | New `staff-form-light-390.png` and `staff-form-dark-390.png`, with Dialog dimensions and invalid form snapshots. Unavailable historical comparison reconciled with the retained label, error, first focus, geometry and contrast checks. |
| Staff dropdown, 1440 × 900 | No complete authentic historical dropdown pair at this size was recovered. The proposal staff menu preview is not application evidence. | December 8 `menu-final-light.png` and `menu-final-dark.png`, retained keyboard and chooser journeys, and current active option contrast. Unavailable historical comparison reconciled. |
| Staff dropdown in mobile Sheet, 390 × 844 | The earlier Light navigation capture supplies context, but not a complete matched two theme dropdown pair. | New `dropdown-light-390.png` and `dropdown-dark-390.png` with open menu, choice state and arrow key focus metadata. Unavailable historical comparison reconciled. Native 708 × 454 evidence is retained separately and is not used to establish this size. |
| Player grid and selected tabs, 1440 × 900 | December 6 `statistics-light.png` and `statistics-dark.png` are authentic earlier application captures. Different fixture and visible rows limit comparison to composition. | New `player-grid-light-1440.png` and `player-grid-dark-1440.png`, settled selected tab contrast, retained actual edit and save observations. Authentic composition comparison reused. F5 still fails field associations under AC-5 and AC-10. |
| Player grid and selected tabs, 390 × 844 | December 6 `mobile-statistics-dark.png` supplies Dark history. December 7 `after-players-light-390.png` supplies an authentic intermediate Light view; it is not an original Light baseline. | New `player-grid-light-390.png` and `player-grid-dark-390.png`, plus retained per width pinning and focus observations. Available authentic comparisons reused, with missing original Light history reconciled. F5 remains open. |
| Goalkeeper grid and selected tabs, 1440 × 900 | December 7 `after-keepers-light-1440.png` and `after-keepers-dark-1440.png` supply authentic intermediate history. No exact earlier original two theme goalkeeper pair was recovered. | New `keeper-grid-light-1440.png` and `keeper-grid-dark-1440.png`, retained row identity, selected tab and control contrast and keyboard evidence. Intermediate comparison reused; unavailable original comparison reconciled. F5 remains open. |
| Goalkeeper grid and selected tabs, 390 × 844 | December 7 `after-keepers-light-390.png` and `after-keepers-dark-390.png` supply authentic intermediate history. They do not prove the final palette or field associations. | New `keeper-grid-light-390.png` and `keeper-grid-dark-390.png`, plus retained per width identity, focus and touch observations. Intermediate comparison reused; unavailable original comparison reconciled. F5 remains open. |

The historical filenames above resolve under the two linked application build folders. Reused desktop current filenames resolve under [the December 8 independent evidence folder](evidence/2026-12-08-application-foundation-ga-resume/). New current filenames resolve under [the reconciliation evidence folder](evidence/2026-12-13-ac6-reconciliation/). Their [artifact index](evidence/2026-12-13-ac6-reconciliation/artifact-index.json) records file hashes and dimensions. This matrix does not convert a screenshot from another CSS viewport into a matching case, and does not use a same viewport image with different data as proof of data equality.

### Current state evidence retained

No new historical image is required for every hover, tooltip, success toast or audit expansion. The current application states still require real observations. Those observations are retained in the [shared state ledger](evidence/2026-12-13-application-foundation-continuation/states-final.json), [settled selected tab focus](evidence/2026-12-13-application-foundation-continuation/tab-focus-settled.json), [actual active option and overlay contrast](evidence/2026-12-13-application-foundation-continuation/contrast-final.json), [loading and background refresh ledger](evidence/2026-12-13-application-foundation-continuation/loading-runtime.json), and [expanded and collapsed audit observations](evidence/2026-12-13-application-foundation-continuation/forms-continuation.json). The December 8 form, role, chart, reduced motion, native control and forced colors evidence remains valid. Type and geometry measurements continue to use the named ordinary heading and compact Dialog and auth exceptions in DESIGN.md.

The grid's visible invalid message and its stability through appearance changes were exercised, but its programmatic field error association still failed. **AC-6 PASS here covers its stated visual and interaction obligations. It does not certify the missing F5 field associations, override the AC-5/AC-10 exception rule, or accept Feature 9.** The pending, disabled, success, tooltip and collapse observations are actual current states, not historical reconstructions. Native zoom, simultaneous fine and coarse pointer media, persistence and permission checks were not repeated because their valid completed evidence remains available.

### Decision completeness and reconstruction

The engineer requested an independent model cross check under the architect workflow. That read only review found no further design decision to resolve. It asked for an explicit distinction between AC-6 invalid appearance and F5's failed programmatic association, and for proof at the actual claimed viewport. The specification and this matrix make both distinctions explicit, and the targeted current captures fill the missing exact size images. A followup read found no unresolved issue from those two findings. The [recorded cross check](evidence/2026-12-13-ac6-reconciliation/independent-policy-crosscheck.json) is a review of the policy, not an independent runtime pass or Foundation acceptance.

The original frontend source is recoverable at `47ae40c`, but it represents fixed Dark behavior and cannot supply an original Light state or the exact missing intermediate December 8 bundle. There is no remaining acceptance question here that materially requires its execution. No historical source was rebuilt, no image was synthesized or resized to imitate a historical pair, and no current capture was backdated. The original dated failures and blocks above remain preserved.

### Revised affected verdicts and safe state

| Criterion | Verdict after approved reconciliation | Remaining limit |
| --- | --- | --- |
| AC-6 | PASS | Authentic comparisons are reused with their actual provenance. Genuinely unavailable historical comparisons are explicitly reconciled using current runtime evidence against DESIGN.md. Current application requirements are unchanged. |
| AC-5 | FAIL, unchanged | F5 remains a required statistics invalid state and error association failure owned by Feature 9. F8 remains verified. |
| AC-10 | FAIL | The historical comparison dependency is resolved under the approved policy. The required F5 exception still prevents full rollout acceptance. |

All other criterion verdicts and spec 0003 PASS evidence remain unchanged. Spec 0004 remains In Progress, and Foundation remains open for the narrow Feature 9 repair and the remaining GA closure steps. No scope box was ticked and no specification was marked Accepted.

Only retained fixture A was resumed through the documented guarded workflow to obtain missing current viewport captures. It retained its original cluster and database identity, with no migration, bootstrap, reset or domain record save in this pass. The [source preservation record](evidence/2026-12-13-ac6-reconciliation/source-preservation.json) compares application file hashes before and after the captures. The API, Vite and Playwright processes started for this pass were stopped, and fixture A returned to stopped state. The previously removed obsolete Docker projects were not recreated. The [final safe state record](evidence/2026-12-13-ac6-reconciliation/final-state.json) records the target refresh, closed verification ports, stopped retained fixture and unchanged application source. No production code, palette, development database, unrelated Docker project, commit, push or hosted CI was changed or invoked.

The additional artifact scan reported 36 generic API key matches in the source hash manifest. Each matched value was independently recomputed from its named application file and proved to be its SHA256 digest, not a credential. The [review record](evidence/2026-12-13-ac6-reconciliation/scan-review.json) retains all exact fingerprints and the redacted raw findings. A repeat scan used only those exact reviewed fingerprint exclusions and reported no remaining finding. No scanner rule was disabled.

## December 13 F5 repair verification

**Final runtime verdict: PASS. F5 is verified repaired. Spec 0004 AC-5 and AC-10 now PASS.** The other valid criterion evidence, including the approved AC-6 reconciliation, and spec 0003 PASS are retained. This closes the recorded numeric field association failure, not all of Feature 9 or the remaining Foundation GA workflow.

Date: December 13, 2026, Europe/Sarajevo. Revision: `47ae40c`, with the existing working tree and F5 repair. Playwright drove installed Edge Chromium **159.0.4402.55** in a separate headless browser context. The real Vite route was `http://localhost:5173/matches/9fb227e4-f531-4d7c-afff-daa0640a0ecf?tab=statistics`, proxying the native API at port 5051. The synthetic fixture A session returned authenticated **ADMIN**. Both grids were exercised in Light and Dark at **1440 × 900** and **390 × 844**. No API response or application code was replaced.

### F5 observations

The [runtime ledger](evidence/2026-12-13-f5-verification/runtime.json) records **33 passing checks**, including the environment observation and four complete journeys. Each journey tested both the player goals and goalkeeper saves fields. The [focused capture ledger](evidence/2026-12-13-f5-verification/invalid-captures.json) adds eight visible invalid field captures with actual viewport and message geometry.

| Behavior | Observed result |
| --- | --- |
| Invalid values in both grids and themes | `invalid`, `-1`, `1.5`, `1e2` and `9007199254740992` were rejected. Each control retained its entered text, exposed `aria-invalid=true`, and referenced one existing visible FieldError containing `Unesite nenegativan cijeli broj.` through `aria-describedby`. Player and goalkeeper error IDs were distinct. No invalid submission sent a statistics write request. |
| Valid neighbors and optional blanks | Populated assists stayed valid beside invalid goals. Blank goalkeeper penalty saves stayed valid beside invalid saves. Optional controls had no required state or invalid description. The existing generic destructive Alert remained available. |
| Correction | Changing each invalid numeric field to `0` removed its invalid state and error description immediately. Correcting one grid did not erase the other grid's invalid draft. |
| Draft retention | Player `invalid`, assists `2`, goalkeeper `-1` and blank penalty saves survived grid tab changes and real staff menu theme selection to the opposite theme and back. Error associations remained present on remount. Both desktop and mobile menu paths were used. |
| Save and reopen | In every theme and width, the UI saved populated player goals and assists plus goalkeeper saves and penalty saves. The PUT returned 200. Reopening showed those values, and a separate authenticated GET returned the same values. |
| Optional clearing, reload and reopen | The next UI save cleared previously saved assists `2` and penalty saves `3`. After a full reload and reopening both grids, those inputs were blank and valid. The independent GET returned JSON null for both fields and retained the corrected numeric values. |
| Visible feedback | Focused captures show the invalid boundary and lightweight wrapping inline message in both grids and themes. At 390 px the message fits the viewport and the page remains 390 px wide. Earlier complete grid focus, pinning, forced colors, native zoom and hybrid observations remain retained. |

Visible samples: [player Light desktop](evidence/2026-12-13-f5-verification/light-1440-player-invalid-focused.png), [keeper Dark desktop](evidence/2026-12-13-f5-verification/dark-1440-keeper-invalid-focused.png), [player Dark mobile](evidence/2026-12-13-f5-verification/dark-390-player-invalid-focused.png), [keeper Light mobile](evidence/2026-12-13-f5-verification/light-390-keeper-invalid-focused.png). All eight focused samples are indexed in the capture ledger. The earlier mobile keeper overview captures had the invalid metric horizontally offscreen after editing a later column; the focused captures supply visible evidence for that metric rather than treating those overviews as proof of its appearance.

The exact persistence request was `PUT /api/match-reports/19c19fbf-9b6b-4e60-b31d-1a050a32153a/statistics`. All **eight** valid saves returned **200**. Independent `GET` requests to that same path returned **200** with matching values. Payloads and responses are in the runtime ledger. The final saved first player row has **goals 29, assists null**. The first goalkeeper row has **saves 39, penaltySaves null**. These values supersede the earlier fixture values 25 and 35. The later focused capture pass submitted only invalid drafts and closed its context without saving them.

Playwright recorded zero page exceptions, zero console errors and zero API responses at status 400 or above. The API reached its real PostgreSQL query path. Startup emitted the existing EF row limiting warning already recorded in prior evidence; no new runtime failure was observed. Spoken screen reader output, real password manager behavior, relationship validation and conflict recovery were not newly assessed. The first two remain the existing external integration evidence limits; this numeric association verification does not claim complete Feature 9 acceptance.

### Current local gates

| Command | Result and evidence |
| --- | --- |
| `npm.cmd --prefix frontend run build` | Exit 0, TypeScript and Vite passed. [Output](evidence/2026-12-13-f5-verification/gate-build.log). |
| `npm.cmd --prefix frontend run lint` | Exit 0. [Output](evidence/2026-12-13-f5-verification/gate-lint.log). |
| `npm.cmd --prefix frontend run format:check` | Exit 0, all matched files use Prettier style. [Output](evidence/2026-12-13-f5-verification/gate-format-check.log). |
| `npm.cmd --prefix frontend run test -- --configLoader runner` | Exit 0, **29 tests across eight files**, including the existing numeric association test. [Output](evidence/2026-12-13-f5-verification/gate-test.log). |

These current gates refresh the retained successful frontend baseline after the F5 repair. No maintained test was added. Backend, configuration and security gate evidence remains retained; those full campaigns were not rerun for this frontend repair.

### Final spec 0004 assessment

| Criterion | Final verdict | Basis |
| --- | --- | --- |
| AC-1 | PASS, retained | Existing complete theme startup, fault, System, tab and authentication evidence. |
| AC-2 | PASS, retained | Existing geometry, reflow, spacing, actual native zoom and simultaneous pointer media observations. |
| AC-3 | PASS for the required shared representative matrix, retained | Existing contrast, state and focus evidence. This remains distinct from a full site WCAG audit or AAA certification. |
| AC-4 | PASS, retained and refreshed | Current validation, correction, draft retention through appearance changes, save, reload and optional clearing supplement the prior complete journeys. |
| AC-5 | **PASS** | F5 now has actual numeric invalid states and associated visible field errors in both grids and themes. F8 and other repaired form evidence remain valid. Current local gates pass. No recorded required exception remains open for this criterion. |
| AC-6 | PASS, retained | The approved narrow historical evidence reconciliation and all its current obligations remain unchanged. |
| AC-7 | PASS, retained | Existing breadcrumb route, breakpoint, semantics and navigation evidence. |
| AC-8 | PASS for specified browser behavior, retained | Existing authentication and paging evidence, with its stated external password manager limit. |
| AC-9 | PASS, retained and refreshed | Existing full grid geometry, permissions and input matrix plus current numeric validation and persistence observations. |
| AC-10 | **PASS** | The last required statistics association exception now passes. The migrated consumer inventory, Media evidence and approved benchmark fallback remain retained. |

No missing specced surface or unapplied migration was found. The runtime verification verdict for application foundation is **PASS**, combining retained spec 0003 evidence and the completed spec 0004 matrix. Earlier dated FAIL and BLOCKED assessments remain historical evidence, superseded only by their named passing repeats and this final assessment.

### Preservation and final safe state

Only fixture A was resumed through its original guarded receipt. Its cluster identifier remains `cluster-12`, database OID **16385**, and original owned container and volume are retained. Guarded resume refreshed its port to **64409**. The guarded count query returned **22 migrations and five staff accounts**. No migration, bootstrap, credential rotation, development database operation or reset ran. [Running fixture](evidence/2026-12-13-f5-verification/fixture-running.json), [stopped fixture](evidence/2026-12-13-f5-verification/fixture-stopped.json).

The preservation check compared **480 application and configuration paths** plus **459 prior evidence files**, with no changed content or deletion. New captures originated under `output/playwright/f5-verification/` and were copied unchanged into this evidence folder. [Preservation ledger](evidence/2026-12-13-f5-verification/preservation.json), [final preservation and artifact hashes](evidence/2026-12-13-f5-verification/artifact-index.json). The [publication provenance](evidence/2026-12-13-staging-hygiene/README.md) records sanitization and resolves the historical image aliases.

All verification browser contexts were closed. The exact API and Vite processes started by this run were stopped, and fixture A returned to stopped state with its data and volume retained. The API launcher reported its expected nonzero child exit after deliberate process shutdown; this was cleanup, after all runtime checks completed. Ports 5051, 5173 and 9224 have no listener. [Final listener check](evidence/2026-12-13-f5-verification/final-listeners.json).

Scope: no checkbox changed in this targeted report update. Specification: no status changed. Both specs remain In Progress for formal closure. GA test workflow, independent review and documentation closure remain separate work. No application source change, database reset, commit, push or hosted CI ran.
