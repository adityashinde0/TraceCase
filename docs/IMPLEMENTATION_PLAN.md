# Implementation Plan: TraceCase

**Status:** Milestones 0–7 Implemented & Verified (v0.1); Milestone 8 Pilot Gates Documented  
**Last reviewed:** 2026-12-02

## Delivery approach

Build and verify a thin, complete vertical slice before adding broad imports, AI, or enterprise deployment features. Each milestone keeps the app runnable and updates docs to reflect verified behavior and remaining gaps separately.

## Milestone 0 — Repository and engineering baseline [VERIFIED]

### Work

- Created the TypeScript monorepo with `@tracecase/contracts`, `@tracecase/graph`, `@tracecase/local-api`, and `@tracecase/web`.
- Pinned Node (`>= 20.0.0`), npm (`>= 10.0.0`, `packageManager: npm@11.19.0`), and `package-lock.json` (removing `@esbuild/linux-x64` for cross-platform/Windows compatibility while keeping `@rollup/wasm-node`).
- Added ESLint, Prettier, strict TypeScript (`npm run typecheck`, `npm run lint`, `npm run build`), and `.gitignore` rules for local `data/`, `dist/`, and secrets.

### Done when

- Clean checkout installs reproducibly via `npm clean-install`.
- Local API and web UI start without external credentials.
- No private case data or secrets exist in the repository.

## Milestone 1 — Relate integration spike [VERIFIED — DIRECTORY STORE]

### Work

- Pinned `@relate/relate@1.2.0` in `packages/graph/package.json` with `koffi@^3.3.8` native FFI handle cleanup in `packages/graph/src/relate-store.ts`.
- Verified `:memory:` and persistent directory stores across simulated restart, bound parameters, `result.graph()` extraction, transactions (`begin`/`commit`/`rollback`), store locking, malformed Cypher errors, and missing read-only store handling.

### Done when

- Automated integration spike passes (`packages/graph/test/relate-spike.test.ts`).
- Persistence across restart and single-writer lock errors are demonstrated.
- Active cases use directory stores; portable `.rl` single-file export (`GET /api/v1/cases/:caseId/export-rl`) is implemented via embedded `RelateStore`, while standalone `relate clone` CLI export/restore remains **planned**.

## Milestone 2 — Synthetic demo and graph schema [VERIFIED]

### Work

- Implemented `CURRENT_SCHEMA_VERSION = 1` and 9 uniqueness constraints in `packages/graph/src/schema.ts`.
- Implemented deterministic Northstar Labs seed (`NORTHSTAR_DEMO_DATA` in `packages/graph/src/demo-seed.ts`) and `resetCaseData()`.
- Implemented **5 allowlisted Cypher templates** (`ALLOWLISTED_INTENTS` in `packages/graph/src/queries.ts`): `documented_issues_before_churn`, `unresolved_complaint_timeline`, `repeated_linked_issues` (customer-scoped in v0.1), `release_linked_issues`, and `support_resolution_timeline`, plus no-evidence handling.

### Done when

- Synthetic seed is idempotent (`packages/graph/test/relate-schema-demo.test.ts`).
- Positive evidence, no-evidence, and unsupported-question paths pass automated checks.
- Demo uses wholly synthetic Northstar Labs data.

## Milestone 3 — Case lifecycle and local service [VERIFIED]

### Work

- Implemented create/list/open/close/delete case operations in `apps/local-api/src/case-manager.ts`.
- Added loopback-only startup (`127.0.0.1:4000`), strict CORS allowlist (`5173`/`4000`), regex ID sanitization, host-path omission, and `STORE_LOCKED` (HTTP 423) error mapping in `apps/local-api/src/server.ts`.

### Done when

- Case metadata and persisted findings (`findings.jsonl`) survive restart.
- Deletion requires exact `DELETE <caseId>` confirmation.
- Lifecycle and CORS security checks pass in `apps/local-api/test/server.test.ts`.

## Milestone 4 — Import and provenance [VERIFIED — AUTO-MAPPED & COLUMN MAPPING]

### Work

- Implemented CSV and JSON parsing, `10 MB` limit, duplicate SHA-256 warnings, and 10-minute `fileToken` staging in `apps/local-api/src/importer.ts`.
- Implemented auto-mapped field normalization (`text`/`message`/`summary`/`description`, `occurredAt`/`timestamp`/`date`, `sourceType`/`type`, `complaint`/`category`/`summary`) plus interactive `ColumnMappingConfig` override (`textColumn`, `occurredAtColumn`, `sourceTypeColumn`, `complaintColumn`, `issueIdColumn`, `issueTitleColumn`, `releaseVersionColumn`) in `apps/local-api/src/importer.ts`, `server.ts`, and `apps/web/src/App.tsx` (Sources tab & Quick Import modal).
- Retained exact imported bytes on disk and added `POST /api/v1/cases/:caseId/imports/:sourceFileId/verify-digest`.

### Done when

- Valid CSV/JSON imports commit transactionally into Relate with rollback cleanup on failure.
- Duplicate digest warnings and byte re-verification pass in `apps/local-api/test/server.test.ts`.

## Milestone 5 — Evidence query and user interface [VERIFIED]

### Work

- Built dual-mode React UI in `apps/web/src/`:
  - `LandingPage.tsx`: overview, interactive hotspot diorama, and 3-tab preview.
  - `App.tsx`: 7-tab Investigation Workspace (`Overview`, `Evidence`, `Timeline`, `Findings`, `Sources`, `Exports`, `Operations`), case/import/export/delete modals, and `Demo Mode (API Offline)` fallback (`demoData.ts` with `sha256: null`).
  - `components/RelateGraph.tsx`: dynamic SVG graph path visualizer (`75%–160%` zoom) derived from `EvidenceEnvelope.paths` and `records`.
- Implemented all 4 finding review statuses (`proposed`, `accepted`, `edited`, `rejected`) with `userNotes` persisted to `findings.jsonl` and `audit.jsonl`.

### Done when

- Graph view renders from query results and clicks open safely rendered source text.
- Unsupported questions are declined and user input is never interpolated into Cypher.

## Milestone 6 — Exports and personal-use hardening [VERIFIED — JSON & DIRECTORY BACKUP]

### Work

- Implemented `GET /api/v1/cases/:caseId/export` returning `CaseExportEnvelope` JSON with review states, citations, source SHA-256 digests, local timezone, and non-causality / non-admissibility disclaimers.
- Implemented verified directory-store backup (`POST /api/v1/cases/:caseId/backup`) and recovery-preserving restore (`POST /api/v1/cases/:caseId/restore`).
- Implemented board-ready Executive HTML Report export (`apps/web/src/utils/executiveReport.ts`) with XSS protection and evidence-grounded dynamic ARR, plus portable Relate `.rl` single-file export (`GET /api/v1/cases/:caseId/export-rl`, exporting nodes and relationships with properties into `cases/<caseId>/exports/`).
- **Deferred items:** Export redaction preview UI and automated multi-tenant cloud sync.

### Done when

- JSON export, printable executive HTML report, portable `.rl` export, and directory-store backup/restore with read-only count verification pass automated tests.

## Milestone 7 — Optional AI adapter [VERIFIED — LOCAL SYNTHESIS ROUTE & UI]

### Work

- Implemented `AiAdapter` (`apps/local-api/src/ai-adapter.ts`) disabled by default (`AI_ADAPTER_ENABLED=true` required), with normalized prompt-injection filtering across questions and untrusted source records, and `evidenceRecordIds` grounding validation against Relate.
- Exposed via opt-in `POST /api/v1/cases/:caseId/ai-synthesis` (`userOptIn: true` required; synthesizes only persisted findings from `findings.jsonl`; `AI_ADAPTER_ENABLED=false` disables the route) and interactive UI Grounded AI Synthesis card with deterministic local synthesis (zero external model calls).

### Done when

- Core app runs with zero external model calls.
- Prompt injection rejection and claim grounding pass in `apps/local-api/test/ai-adapter.test.ts`.

## Milestone 8 — Team pilot and company adoption [DOCUMENTED — PILOT GATES DEFINED]

### Work

- Defined loopback boundary, operational runbook, and pilot readiness gates in [OPERATIONS.md](OPERATIONS.md) and [SECURITY_PRIVACY.md](SECURITY_PRIVACY.md).
- Implementation of pilot authentication, RBAC, CSRF tokens, automated schema migrations, and enterprise packaging has **not** started and remains gated on organizational review.

## Quality gates

- **Every milestone:** keep docs synchronized with verified commands and separate implemented behavior from planned gaps.
- **Every import change:** test valid, malformed, duplicate, oversized, and adversarial inputs.
- **Every query change:** test positive evidence, no evidence, conflicting evidence, and parameter boundaries.
- **Every persistence change:** test restart, backup/restore, lock behavior, and migration/version compatibility.
- **Every AI change:** test prompt injection and evidence grounding with external calls disabled by default.

## Hackathon overlay (optional)

If packaging for the Neo4j Relate Hackathon, use synthetic data only, keep a reproducible README and persistent inspectable Relate store, tag the public GitHub repository with `relate`, and verify current rules before submission. [Official rules](https://relate.devpost.com/rules) · [Contest page](https://relate.devpost.com/)
