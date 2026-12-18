# CloudShare API Reference Sources

## Current API reference

For CloudShare endpoint and schema lookup, use the current OpenAPI exports listed in the CloudShare Home API guide at `D:/Code_projects/CloudShare/cloudshare-home/cloudshare/api/README.md`. Check the linked changelog and production availability before relying on an operation. Keep dated exports for historical evidence. If Home is unavailable, obtain the current published [v4 contract](https://docs.cloudshare.com/specs/cloudshare-api-v4.json) or [v3 contract](https://docs.cloudshare.com/specs/cloudshare-api-v3.json) before making API changes. Publication alone does not confirm production availability; confirm availability through release information or a safe live-tenant check before relying on an operation.

### Explicit shared Accelerate live-test selection

Only when a shared Accelerate test is explicitly selected, follow Home's credential guide: read its
ignored `private/cloudshare-api.local.json` locally, select exactly one top-level `users` entry whose
`name` contains `Accelerate` case-insensitively; reject zero or multiple matches and require
populated `apiId` and `apiKey`. Map that
pair to `CLOUDSHARE_E2E_API_ID` and `CLOUDSHARE_E2E_API_KEY` for the selected test process or a
temporary ignored `.env.e2e.local`. Keep values out of Git, chat and evidence; restore prior local
configuration afterward. If the source is unavailable, use the approved secret store.

This is an opt-in operator mapping, not an automatic credential fallback. The existing
`tests/live-cloudshare-ping.e2e.test.ts` precedence stays unchanged: process variables override
`.env.e2e.local` for the same key; each credential then resolves from `CLOUDSHARE_E2E_*`,
`HELIOS_SEED_CLOUDSHARE_*`, and the seed connection in that order. Seed lookup uses
`PORTAL_SEED_CONFIG_PATH` (process environment over `.env`) when configured, otherwise the existing
local and legacy primary-checkout seed paths. Preserve existing env/seed values and webhook-secret
selection. Other live tests retain their own configuration; do not assume this mapping selects their
assets or credentials. Portal runtime connections remain encrypted, per-Customer
`CloudShareConnection` records (ADR-001), independent of this local test selection.

## Deliberate Trial guest credentials (#487, 2026-10-29)

The Infrastructure export documents `GET /v4/environments/{envId}/vms/{vmId}` and nullable
`VmResponse.username` / `password` (password populated when ready). The deliberate portal POST
uses a dedicated detail projection after fresh participant/enrollment, owner/Project resolution,
VM membership and RDP-readiness checks. Only username/password enter the narrowly authorized
transient participant response; shared listings still discard them. The provider-produced v3
RDP attachment remains independent and unchanged. Fresh-participant live UI retrieval/file
comparison passed; native acceptance is recorded separately in the
[acceptance record](../discovery/2026-10-29-trial-guest-credentials.md). No new provider path,
credential cache or general redaction exception is introduced.

The local exports preserve the contracts used for earlier portal findings.

## Source and implementation status (2026-10-28)

A–D are merged at baseline `3f324b2a`. The [closeout inventory](../discovery/2026-10-28-v4-migration-closeout.md)
records every production consumer, current official v3/v4 source searches and exact reviewed/merge
heads. It supersedes pending-merge checkpoints below without rewriting their dated evidence.

**PUBLISHED CONTRACT:** The [Infrastructure 4.0 source used for this review](https://cloudshare.stoplight.io/api/v1/projects/cloudshare/AccelerateAPI/nodes/reference/infrastructure-Public-API.openapi.json?branch=main)
was downloaded on 2026-10-26 and preserved in the export listed below. Projects and Project-scoped
Policy list/detail use this contract. The July Experience export has a different scope.

**IMPLEMENTED IN #468 / PR #470:** All Project and Policy discovery consumers use v4, including
Exam/Sales authoring, Sales provisioning validation and Sync Resources. Projects traverse the
`{count, items}` pages with `Count=true`, `Offset` and `Limit=100`; Policy lists omit limit to return
all active rows, and details supply exact-identity runtime/storage minutes. See the
[migration inventory and evidence](../discovery/2026-10-26-project-policy-v4-migration.md).
**LIVE VERIFIED (2026-10-26, `e11d674`):** Independent browser QA exercised Exam and Sales Item
selection/save/reopen, Sync Resources through a disposable same-origin form, Support success and
an authorized OAuth-403 failure/restoration. Console: zero warnings/errors; relevant live checks:
3/3. Exact v4 Project ids worked with retained v3 Blueprint/member/Team reads. No new Experience
write, known-inactive Policy exclusion or Team Member permission-empty behavior was live-proven;
see the dated evidence report above for these boundaries.

**RETAINED V3:** Blueprint/default-Snapshot, VMware Regions, Teams, active Project members,
timezones, ping and Environment Archive. #473 migrated default Extend to bodyless v4 POST. #472 migrated
suspend/resume to bodyless v4 POST with empty204 acknowledgement and a durable per-Attempt
no-replay marker; see [contract and acceptance evidence](../discovery/2026-10-26-suspend-resume-v4-migration.md). #469 migrated all
Environment list/detail observations to v4. Existing v4 Experience/participant/sponsored-link/Guided Journey behavior is unchanged.
#351 / PR #448 is merged in the baseline; its older unmerged wording is historical.

## Suspend/resume live evidence (#472, 2026-10-27)

Reviewed runtime head `7756114f81f8276362cf547f6b07a356921eae72` is unchanged. An isolated
replacement real UI flow produced three bodyless v4 Suspend POST 204 writes (explicit, heartbeat,
logout) and two Resume POST 204 writes, with exact Suspended/Ready readbacks and retained clock.
Settled explicit Suspend, post-timeout Home and logout console captures each had zero warnings/
errors and were independently accepted. Stage 0's demonstrated browser-side attribute injection
and extension-source error have a narrow environmental attribution; not every console was zero.
Original real Admin Support success/synthetic invalid-ID GET 400 and foreign Customer API 404
remain separate evidence; no provider valid-missing 404 claim is made.

Original UI S3/R2 plus separately authorized API cleanup S1 remain historical, separate from the
replacement S3/R2 ledger. Final replacement provider/local state was Suspended, clock paused
185978 ms, no pending command or session; jobs/server stopped and temporary credential restored.
Coordinator option 2 accepts unchanged Archive regression through independent audit and 58/58
existing automated tests. B's live Archive evidence is historical; current-ticket Archive count is
zero. At that checkpoint Archive/Extend retained v3; #473 subsequently migrated Extend to v4.
Archive remains v3, never Environment DELETE. See the
[acceptance matrix, chronology and preservation limits](../discovery/2026-10-26-suspend-resume-v4-migration.md).
That checkpoint preceded final documentation review; PR #475 has since merged as recorded in the closeout ledger.

## Historical reference files

- `docs/api/assets/cloudshare-api-v3-2026-10-29.json`
  - Immutable user-provided Stoplight bundle, received 2026-10-29; original export date unknown.
    The filename records receipt, not an inferred export date. Original download preserved.
  - OpenAPI `3.1.0`; title/version `CloudShare API v3` / `v3`; 74 paths; 299,912 bytes.
  - SHA-256: `f6c9ea634b1c003ff53fb46f547aea30937cdbf69b4dd312fe5d7601e3dbd363`.
  - All 578 `$ref` occurrences resolve within the bundle; no external references.
  - Compared with the [fresh official Classic v3 source](https://cloudshare.stoplight.io/api/v1/projects/cloudshare/V3/nodes/cloudshare-API-v3.openapi.json?branch=main)
    on 2026-10-29: same path set, production server and top-level `cs_sha1` security.
    The bundle makes operation security/servers explicit where the source inherits them and
    expands examples into schema/example collections. It is not asserted byte-identical or
    globally semantically identical: the source additionally defines `ProjectMemberRef`, and
    nullable typing differs (for example `Blueprint.envTemplateScope` is `integer` with a null
    enum member in the bundle, versus type `[integer, null]` in the source).
  - Both document `/vms/actions/getremoteaccessfile`, required `vmId`/`desktopWidth`/`desktopHeight`,
    an MC example and JSON `RemoteAccessFile` with `rdpFileContent`/`clearTextPassword`.
    Public schema examples are reference material, not tenant evidence or runtime configuration.
    See [GAP-36](cloudshare-gap-report.md#gap-36--published-v4-remote-access-file-coverage-does-not-replace-vmware-v3-coverage)
    for the public-cloud v4 attachment contract, authorized current v3 VMware path and future v4 migration.
**2026-10-29 evidence clarification:** the initial #411 third GET listed public-cloud **resources**,
not VMs; zero resources proves no VM count. Its VMware VM list omitted `Count=true`, so `count: null`
does not establish completeness. A later single v3 `getextended` comparison matched the four saved
MC records and address fields but exposed no public-RDP eligibility field. Populated private/NAT
`externalAddress` values are not a public-RDP signal. The SparkGateway explanation is human-provided;
[SUP-5325](https://cloudshare.atlassian.net/browse/SUP-5325) requests provider clarification rather
than asserting a bug. Later on 2026-10-29, the user confirmed tenant-specific `fqdn` population
as the public-remote-access configuration signal and supplied matching VM JSON. #411 uses only
a server-side derived signal and rechecks it before requesting a file; this is not a new OpenAPI
guarantee or proof of connectivity. See GAP-36 for dated evidence and limits. Exports remain unchanged.

- `docs/api/assets/cloudshare-infrastructure-v4-2026-10-26.json`
  - Infrastructure 4.0 OpenAPI export, retrieved 2026-10-26.
  - Project/Policy contracts: `/v4/projects`, `/v4/projects/{projectId}/policies`,
    `/v4/projects/{projectId}/policies/{policyId}`; `PolicyBriefResponse` / `PolicyResponse`.
  - SHA-256: `58d85edb9f8982c9130138c120dcbd5546d9bf3eb140be4a763a174d11f7c325`.

- `docs/api/assets/cloudshare-public-api-v4-2026-07-10.json`
  - Exported CloudShare Accelerate API OpenAPI 3.1 bundle.
  - Source date: 2026-07-10.
  - API title/version in export: `Accelerate API` / `v4`.
- `docs/api/assets/cloudshare-guided-journey-progress-2026-07-10.yml`
  - Exported Guided Journey Progress OpenAPI 3.0.1 bundle.
  - Source date: 2026-07-10.
  - API title/version in export: `CloudShare Guided Journey APIs` / `1.0.0`.

When changing CloudShare v4 integration code, follow [Current API reference](#current-api-reference) for contract lookup. If the live tenant
contradicts the export, update `docs/api/cloudshare-gap-report.md` with the live evidence and keep
the adapter isolated behind `src/integrations/cloudshare`.

## Accelerate v4 Training Contract Inventory

The July exported v4 bundle lists the following training paths relevant to the MVP. This is a
published-contract inventory, not a claim that every operation is shipped or live verified:

| Capability | Method | Path |
| --- | --- | --- |
| Create/list trainings | `GET`, `POST` | `/trainings` |
| Read/update/delete training | `GET`, `PUT`, `DELETE` | `/trainings/{id}` |
| Add/list students | `GET`, `POST` | `/trainings/{id}/students` |
| Edit student | `PUT` | `/trainings/{trainingId}/students/{studentId}` |
| Add/list instructors | `GET`, `POST` | `/trainings/{id}/instructors` |
| Edit instructor | `PUT` | `/trainings/{trainingId}/instructors/{instructorId}` |
| Sponsored link | `POST` | `/trainings/{id}/sponsored-link` |
| Training user-property definitions | `GET`, `POST`, `DELETE` | `/trainings/{trainingId}/users/properties` |
| Specific training user-property definition | `PUT`, `DELETE` | `/trainings/{trainingId}/users/properties/{propertyId}` |
| Student environment correlation | `POST` | `/trainings/{trainingId}/students/{studentId}/environment` |
| Create student unassigned environment | `POST` | `/trainings/{trainingId}/students/unassigned-environment` |
| Read/delete student unassigned environment | `GET`, `DELETE` | `/trainings/{trainingId}/students/{studentId}/unassigned-environment` |

Important: training user-property definitions use `/trainings/{trainingId}/users/properties`, not
`/trainings/{trainingId}/user-properties`.

For training user-property definitions, `GET /trainings/{trainingId}/users/properties` returns all
definitions for the Experience; it is not filterable by key. Treat a `null` or empty array response
as no definitions, then compare keys locally. `POST /trainings/{trainingId}/users/properties` takes
an array body such as `[{ "name": "certalisExamAttemptId" }]` and returns an array of created
definitions.

## Guided Journey Progress Paths

The Guided Journey export lists:

| Capability | Method | Path |
| --- | --- | --- |
| Experience aggregated progress | `GET` | `/guided-journey/progress/{experienceId}` |
| Participant progress | `GET` | `/guided-journey/progress/{experienceId}/{participantId}` |

These endpoints are v4 Accelerate endpoints and use the same base URL:
`https://api.accelerate.cloudshare.com/v4`.

## Guardrails For Future Changes

## Environment observation (#469)

Certification state/lease reads and Sales/Trial observation use `GET /v4/environments/{id}`.
Sales owner resolution traverses `GET /v4/environments?OwnerEmail=...&Count=true&Offset=...&Limit=100`.
Owner filtering is a substring search; exact normalized owner and exact Project are checked after
all pages and again on detail. Zero/multiple matches, inconsistent pages and changed detail identity
fail closed. Numeric Sales roster `envId` remains distinct from opaque Environment IDs.

Only live/non-storage-expired Environments are listed; expired Projects are excluded. No complete
participant history/count is inferred. Historical numeric evidence remains v3; new persisted v4
status/time is separate from roster evidence. Known history survives a missing list match.

RFC1123 UTC `startTime`/`expirationTime` are validated at the integration seam; expiration means
storage deletion, never runtime remaining or Experience End. All documented statuses remain
non-actionable unless existing lifecycle rules admit them. Unknown states do not grant an active
external lease. Archive remains v3, never DELETE; all command dispatch/fences remain unchanged.

Live UI verification on 2026-10-26 at `80d88a8e54ff83fb2556a87065be78286a0c8261` confirmed
Certification training-to-opaque-Environment correlation, the separate external-lease consumer,
Sales exact owner/Project resolution and numeric-roster distinction, and Trial Extend/Ending
readback. Commands remained on their existing transports. See the
[consumer evidence and limits](../discovery/2026-10-26-environment-v4-migration.md).
Synthetic-ID HTTP 400 proves input-rejection diagnostics only; valid-missing 404 remains offline
coverage. GAP-28 is unchanged and GAP-33 remains a complete-history contract gap.

- Do not use `/api/v3/class/*` endpoints for Accelerate Experience user properties.
- Do not invent v4 endpoint paths from surrounding naming patterns; verify them using [Current API reference](#current-api-reference).
- Preserve typed request/response models at the `integrations/cloudshare` boundary.
- Keep failed CloudShare calls supportable with redacted method/path/status/request/response evidence.
- When CloudShare docs and live behavior differ, prefer the live-safe adapter behavior and record the
  discrepancy in `docs/api/cloudshare-gap-report.md`.

## Existing default Environment extension (#473)

Selected Sales Participant and retained Trial extension use bodyless
`POST /v4/environments/{id}/extend` from the Infrastructure export. Omitting the body applies
both Policy runtime and storage defaults; no custom duration is sent. Empty 204 is acknowledgement,
not lifecycle confirmation. Existing authoritative v4 expiry/state readback and Sales access-window
coordination remain required. Archive stays v3. See the [consumer and remaining-v3 inventory](../discovery/2026-10-27-default-extension-v4-migration.md)
for implementation and accepted live evidence; historical v3 extension results are not
v4 eligibility proof.

**Verification update (2026-10-27):** independent audit accepted the exact-runtime-head actual HTTP
simulation: 126 synthetic exchanges, 9 unique bodyless Extend POSTs, no replay, protected evidence
and Customer isolation. Three live read-only checks passed. One real automated Sales Extend UI
click produced POST 204, authoritative increased storage expiry, separate access PUT 200 and
completed/confirmed UI evidence. Independent viewer runtime observations are retained separately.
Live Support success and malformed-ID GET 400 diagnostics passed; this is not Extend 403 evidence.
Trial launch/Ready evidence exists, but Trial Extend remains zero. At this earlier checkpoint, both Sales and Trial lacked the
required guest-data/preserved-work witness, so acceptance remained blocked with no structural-only
waiver. See the [migration evidence record](../discovery/2026-10-27-default-extension-v4-migration.md)
for corrected original-click timestamps, console limitations, provenance and preservation state.
A second isolated Trial run confirmed identity/role controls, Resume 204/Ready and a fresh
sponsored link, but the guest remained Connecting with no saved witness. Trial Extend stays zero.
Its one cleanup Suspend confirmed Suspended; owned servers stopped. Run-specific and cumulative
counts and frozen manifests are recorded separately. No general v4 state-eligibility or guest-work-preservation guarantee is inferred.


**Verification update (2026-10-28):** independent QA and Spec accepted a later human-performed
Sales extension with observed Windows/pfSense application-state continuity and exact-Environment
diagnostics: bodyless Extend POST 204, Ready GET, separate access PUT 200, and storage expiry
`2026-10-29T13:53:30Z` to `2026-10-30T13:53:30Z`. This satisfies the Sales continuity criterion
for observed application state; #473 does not require a saved file, and no arbitrary-byte or saved
pfSense-configuration guarantee follows. Screenshot artifact times are not click times; earlier
automated console evidence remains separate. At that Sales checkpoint, Trial Extend/continuity were still pending and overall
acceptance remained blocked. Port 3025 was up for the human at that checkpoint.
See the migration record for the four-file frozen manual evidence manifest and exact limits.


**Later verification update (2026-10-28):** independent QA and Spec accepted the manual retained
Trial extension: one bodyless POST 204 between exact-ID Ready GETs, storage expiry increased from
`2026-10-28T14:19:40Z` to `2026-10-29T14:19:40Z`, and the same Windows 2022 Notepad document/text
visible before and after. Close/reopen is separately human-reported; no new Trial console capture
or portal screenshot is claimed. All live criteria pass within these limits, subject to final
exact-head reviews and merge. After viewer closure, two guarded cleanup Suspend POSTs returned
204 and exact GETs confirmed both owned Environments Suspended. Owned servers stopped; ports
3025/3026 are free. The migration record preserves manifests, timestamps and historical ledgers.
That observation preceded final review. PR #476 subsequently merged as `3f324b2a` after clean
exact-head reviews at `5eff112c`; issue #473 is closed. See the closeout ledger for complete SHAs.

## Certification registered-only admission (#508, 2026-11-17)

The July Experience export documents `registrationType: registeredStudentsOnly` and
`maxStudents` on training creation. Individual Exam Delivery now sends both explicitly,
with capacity exactly one; Cohort creation already sends registered-only admission and
retains its shared-session capacity behavior (no Individual limit).

`POST /trainings/{experienceId}/sponsored-link` uses `ExperienceSponsoredLinkRequest`:
the schema names the flag **`preRegisteredStudent`**, despite operation prose calling it
`preRegisterStudent`. Its description says it is required for registered-only admission.
The training adapter sends `preRegisteredStudent: true`. Individual and Cohort delivery
still await explicit Add Participant success before issuing a link; the flag does not
replace that registration step. Sales/Trial semantics are unchanged.

Offline request-shape and registration-failure tests cover these settings. Live verification
of already-registered entry at capacity one and rejection of ordinary unregistered access
is required separately; do not infer either result from the schema or mocked tests.
