# Product Requirements: TraceCase

**Document status:** Implemented v0.1 baseline with deferred capabilities noted  
**Product name:** TraceCase  
**Version:** 0.1  
**Last reviewed:** 2026-11-25

## 1. Product intent

TraceCase helps a customer-success, support, or product operator review documented factors associated with a churn event across disconnected records. It builds a local Relate graph from approved source material and answers supported questions with a concise explanation, linked evidence records, and an inspectable relationship path.

### Product outcome

An operator can move from “Why did this account leave?” to a reviewable explanation that identifies relevant complaints, product issues, and account events—without trusting an unsupported model response.

### Non-goals

- General-purpose investigation of people, criminal conduct, employment, or legal matters.
- Automated decisions, outreach, refunds, account closure, or other external actions.
- A forensic evidence acquisition or legal chain-of-custody system.
- Unrestricted natural-language-to-Cypher execution.
- A multi-tenant hosted SaaS in the first release.
- A guarantee that all inputs remain private in every deployment; privacy depends on configuration and operations.

## 2. Users and jobs to be done

- **Primary user (customer-success or support lead):** Identifies documented product and service factors associated with a churn event, prepares an internal review, and shows cited records.
- **Secondary user (product manager or engineering lead):** Connects customer-reported problems to issues, releases, and resolution timelines.
- **Administrator (local workspace owner):** Controls which files are imported, where the store is kept, whether optional AI adapters are enabled, and when a case is backed up, exported, or deleted.

## 3. Core user journey (implemented v0.1)

1. The user opens TraceCase (`LandingPage.tsx`) and launches the Investigation Workspace (`#workspace`), which loads persisted cases or falls back to `Demo Mode (API Offline)` when the local API is not running.
2. With the local API running, the user opens the auto-seeded demo case (`case-alpha`), clicks **Load Demo**, or creates a new case (`+ New Case`).
3. The user imports CSV or JSON files in **Ingest & Provenance (`Sources`)**. TraceCase previews detected fields and duplicate SHA-256 warnings before committing inside a Relate transaction.
4. The user asks a supported question (or picks a suggested intent). TraceCase classifies it via `matchQuestionIntent` and runs one of 5 allowlisted parameterized Cypher templates.
5. TraceCase returns an `EvidenceEnvelope` with summary, grounded `claims`, `paths` (rendered in `RelateGraph.tsx`), `records`, and explicit `limitations`.
6. Clicking any citation or graph node opens the source record modal with file provenance and SHA-256 status.
7. The user reviews the finding (`accepted`, `edited` with `userNotes`, or `rejected`), which persists to `findings.jsonl` and `audit.jsonl`.
8. The user exports a machine-readable JSON `CaseExportEnvelope` report or creates/restores a verified directory-store backup.

## 4. Functional requirements (v0.1 status vs. deferred)

### FR-1: Case lifecycle — **Implemented**

- Create, list, open, close (on shutdown), and delete a case (`CaseManager`).
- Each case uses a distinct directory store (`<dataDir>/cases/<caseId>/graph/`) and sanitized `caseId`.
- Deletion requires explicit typed confirmation (`DELETE <caseId>`).
- Contention on an already-locked store returns HTTP `423 STORE_LOCKED` rather than silently corrupting state.

### FR-2: Synthetic demo — **Implemented (partial gap noted)**

- Provides deterministic fictional Northstar Labs dataset (`NORTHSTAR_DEMO_DATA` in `packages/graph/src/demo-seed.ts` and offline fallback in `apps/web/src/demoData.ts`).
- Works without user credentials, API keys, real customer data, or external network calls.
- Demonstrates a complete evidence path (`crm:acct-104 -> complaint-001/002 -> tracker:ISSUE-1842`), missing stated reason (`statedReason: 'Not provided'`), and honest empty-evidence responses for unknown customers or unseeded `SupportInteraction`/`Release` queries.
- **Deferred gap:** A dedicated contradictory-evidence demo fixture (two conflicting source records side by side) is not yet seeded in `NORTHSTAR_DEMO_DATA`.

### FR-3: Import and source records — **Implemented (UI mapping deferred)**

- Supports CSV and JSON imports (`<= 10 MB`), preview with `detectedFields` and SHA-256 duplicate warnings (`fileToken` 10-min TTL), transactional Relate commit, original byte retention in `sources/`, and digest re-verification (`POST .../verify-digest`).
- Automatically maps common fields (`text`/`message`/`summary`/`description`, `occurredAt`/`timestamp`/`date`, `sourceType`/`type`, `complaint`/`category`/`summary`).
- **Deferred gap:** Interactive user column-mapping UI during preview is not yet implemented; additional adapters (email, chat exports, issue trackers) are future work.

### FR-4: Graph model and traceability — **Implemented (with optional labels)**

- Models `Case`, `Customer`, `SourceFile`, `SourceRecord`, `Complaint`, `ProductIssue`, and `ChurnEvent` with uniqueness constraints (`schema.ts`), plus optional `Release` and `SupportInteraction` query patterns (`queries.ts`). `Finding` envelopes persist in `findings.jsonl`.
- Every imported `SourceRecord` retains `CONTAINS_RECORD` and `sourceFileId` provenance back to `SourceFile`.
- **Deferred gap:** Interactive candidate-identity merge review UI is not implemented.

### FR-5: Question handling — **Implemented (5 intents; scope note below)**

- v0.1 implements **5 allowlisted intents** in `ALLOWLISTED_INTENTS`:
  1. `documented_issues_before_churn`
  2. `unresolved_complaint_timeline`
  3. `repeated_linked_issues`
  4. `release_linked_issues`
  5. `support_resolution_timeline`
- **v0.1 scope note:** `repeated_linked_issues` currently filters by `{customerId: $customerId}` (repeated complaints linked to an issue for the selected customer) rather than aggregating across multiple accounts in the same case.
- Unsupported questions return `{ supported: false }` with supported-topic guidance; user text is never concatenated into Cypher.
- Answers include explicit non-causality and SHA-256 limitation notices, and return a clear no-evidence envelope when zero rows match.

### FR-6: Evidence review — **Implemented (inline summary edit deferred)**

- Selecting a citation or graph node opens the exact source record and file reference.
- `RelateGraph.tsx` renders entities/paths directly from `EvidenceEnvelope.paths` and `records`.
- Supports all 4 statuses (`proposed`, `accepted`, `edited`, `rejected`) plus `userNotes` persisted in `findings.jsonl` and `audit.jsonl`.
- **v0.1 scope note:** Selecting `edited` attaches reviewer `userNotes` in the review modal rather than rewriting the generated `summary` string inline.
- Displays qualitative status (`Evidence found` / no-evidence messages) with zero invented numeric confidence percentages.

### FR-7: Export — **JSON & Executive HTML implemented; redaction preview deferred**

- `GET /api/v1/cases/:caseId/export` exports a `CaseExportEnvelope` JSON report containing `exportedAt`, `exportedAtTimezone`, `caseId`, `caseName`, `findings`, `sources` (with SHA-256 digests when available), `auditCount`, and a non-causality / non-admissibility disclaimer.
- `apps/web/src/utils/executiveReport.ts` generates a standalone, board-ready Executive HTML Report printable directly to PDF with XSS escaping and evidence-grounded ARR scoping.
- `GET /api/v1/cases/:caseId/export-rl` exports a portable single-file Relate `.rl` bundle.
- **Deferred gaps:** An interactive export redaction preview UI remains planned.

### FR-8: Privacy controls — **Implemented for local mode**

- Default mode executes ingestion, querying, and answer assembly locally without outbound model calls.
- `AiAdapter` (`apps/local-api/src/ai-adapter.ts`) executes local deterministic synthesis behind explicit per-request user opt-in (`POST /api/v1/cases/:caseId/ai-synthesis`, `userOptIn: true`) and UI card activation, filtering indirect prompt injections and verifying claims against Relate records.
- Case deletion removes the case directory after explicit `DELETE <caseId>` confirmation.
- **Air-gapped font stack:** External Google Fonts `@import` has been removed in favor of a native, local system font stack in `apps/web/src/index.css` for 100% offline browser operation.

## 5. Quality requirements

- **Reliability:** Transactional Relate imports roll back and remove staged source files on failure; `STORE_LOCKED` returns HTTP `423`; `CaseManager` handles corrupted manifests gracefully (`status: 'error'`).
- **Security:** Loopback binding (`127.0.0.1:4000`), strict CORS (`5173`/`4000`), `10 MB` payload cap, `fileToken` staging, regex ID validation, and host-path omission from API responses.
- **Accessibility & performance targets (planned formal validation):** Keyboard/screen-reader audits and multi-size laptop benchmarks are tracked in [QUALITY_ASSURANCE.md](QUALITY_ASSURANCE.md).

## 6. First-release acceptance criteria (v0.1 verification summary)

- **Verified via automated tests & code:** Fresh case creation + synthetic seed (`server.test.ts`, `relate-schema-demo.test.ts`), restart persistence (`relate-spike.test.ts`), primary churn query + citation fetch, no-evidence envelope, duplicate SHA-256 warning, digest recheck, parameter-bound Cypher, default no-external-LLM behavior (`ai-adapter.test.ts`), `DELETE <caseId>` confirmation, and directory-store backup/restore.
- **Verified by UI inspection (manual runtime E2E recommended before release):** `RelateGraph.tsx` path rendering, offline fallback, modal flows, and keyboard accessibility.

## 7. Later company-adoption gates

Do not describe TraceCase as enterprise-ready until deployment adds and validates an identity/access model, tenant isolation, encryption and key management, CSRF tokens beyond CORS, export redaction preview, backup/restore drills, audit retention, vulnerability/SBOM review, monitoring, and organizational security/legal sign-off.
