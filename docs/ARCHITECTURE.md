# Architecture: TraceCase

**Status:** Implemented (v0.1) with documented planned/deferred items  
**Last reviewed:** 2026-11-25

## 1. Architecture overview

TraceCase is implemented as a **local-first TypeScript monorepo** with an embedded Relate graph store inside a loopback HTTP service and a React web interface:

- **UI (`@tracecase/web`):** React 18 + TypeScript + Vite 6 (`apps/web`, `http://127.0.0.1:5173`), proxying `/api` requests to the local API service.
- **Local application service (`@tracecase/local-api`):** Node.js + TypeScript + Fastify v5 (`apps/local-api`, bound to `127.0.0.1:4000` by default).
- **Graph engine (`@tracecase/graph`):** `@relate/relate@1.2.0` embedded inside `@tracecase/local-api`, with `koffi@^3.3.8` native FFI handle cleanup on `close()`.
- **Shared contracts (`@tracecase/contracts`):** Typed DTOs and envelopes shared across API and UI.
- **Persistence (v0.1):** One Relate directory store (`graph/`) per active case under `<dataDir>/cases/<caseId>/`, paired with retained source files, `manifest.json`, `audit.jsonl`, `findings.jsonl`, and verified directory-store backups. Portable `.rl` single-file export is supported via `GET /api/v1/cases/:caseId/export-rl`.
- **Question answering:** Deterministic scored keyword routing (`matchQuestionIntent`) across **5 allowlisted, parameterized Cypher templates** (`ALLOWLISTED_INTENTS`). `AiAdapter` (`apps/local-api/src/ai-adapter.ts`) provides deterministic claim-grounding verification and normalized injection-pattern filtering, exposed via opt-in `POST /api/v1/cases/:caseId/ai-synthesis` (`userOptIn: true` required) and the UI Grounded AI Synthesis card (zero external model calls).
- **Packaging:** Runs as local Node.js/Vite development services in v0.1; a signed desktop wrapper (e.g., Tauri) remains a future evaluation.

### Repository structure (actual)

```text
TraceCase/
  AGENTS.md                        # Persistent workspace rules & claim boundaries
  LICENSE                          # Apache License, Version 2.0
  README.md                        # Public GitHub overview & quick start
  package.json                     # Workspaces, scripts, engines, devDependencies
  package-lock.json                # Locked dependency tree
  tsconfig.base.json               # Shared strict TypeScript configuration
  eslint.config.mjs                # Root ESLint configuration
  .prettierrc                      # Formatting configuration
  docs/                            # Contributor & developer specifications
  fixtures/                        # Synthetic sample CSV/JSON import files
    sample_support_tickets.csv
    sample_support_tickets.json
  apps/
    web/                           # React 18 + Vite 6 UI
      public/                      # Static UI assets & SVG logo
      src/
        App.tsx                    # Dual-mode switcher & 7-tab Investigation Workspace
        LandingPage.tsx            # Overview & interactive sandbox landing page
        demoData.ts                # Offline synthetic fallback (sha256: null)
        components/RelateGraph.tsx # Dynamic SVG graph visualizer (75%–160% zoom)
        index.css
        landing.css
      vite.config.ts               # Loopback dev server + /api proxy to 127.0.0.1:4000
    local-api/                     # Fastify v5 API, CaseManager, Importer, AiAdapter
      src/
        index.ts                   # Loopback startup & SIGINT/SIGTERM graceful shutdown
        server.ts                  # /api/v1 routes, strict CORS, bodyLimit, onClose hook
        case-manager.ts            # Case dirs, findings.jsonl, audit.jsonl, backup/restore
        importer.ts                # CSV/JSON preview/commit, fileToken staging, SHA-256
        ai-adapter.ts              # Opt-in grounded AI synthesis with prompt-injection defense
        mcp-server.ts              # Standalone read-only stdio MCP server for AI coding agents
      test/
        server.test.ts
        ai-adapter.test.ts
  packages/
    contracts/                     # Shared TypeScript interfaces & DTOs
      src/index.ts
    graph/                         # Embedded Relate wrapper, schema, demo seed, intents
      src/
        index.ts
        relate-store.ts            # RelateStore wrapper + koffi FFI close() cleanup
        schema.ts                  # CURRENT_SCHEMA_VERSION = 1 & 7 uniqueness constraints
        demo-seed.ts               # Deterministic Northstar Labs seed & resetCaseData()
        queries.ts                 # 5 ALLOWLISTED_INTENTS & executeQuestionQuery()
      test/
        relate-spike.test.ts
        relate-schema-demo.test.ts
```

Note: `CSV/JSON` import parsing and normalization live directly in `apps/local-api/src/importer.ts`, deterministic demo graph seeding lives in `packages/graph/src/demo-seed.ts`, and sample import files live in `fixtures/`.

## 2. Why Node-embedded Relate for v1

TraceCase needs persistent local graph state and safe directory-store backups. Relate's Node.js client (`@relate/relate@1.2.0`) supports `:memory:`, directory stores, and `.rl` single-file stores; browser WASM uses OPFS/in-memory storage and cannot open `.rl` files, so persistence stays inside the local Node service. [Node guide](https://relatedb.ai/docs/guides/embed/node/) · [Store layout guide](https://relatedb.ai/docs/guides/storage/choose-a-store-layout/) · [Backup and restore guide](https://relatedb.ai/docs/guides/storage/backup-and-restore/) · [Browser guide](https://relatedb.ai/docs/guides/embed/browser/)

## 3. Logical components

```mermaid
flowchart LR
  U[Local user] --> UI[React UI: LandingPage + 7-tab Workspace]
  UI -->|loopback HTTP via Vite /api proxy| API[Local Node service: Fastify v5]
  API --> ING[Importer: CSV/JSON preview & commit]
  API --> Q[Intent router & 5 allowlisted templates]
  ING --> DB[Relate embedded directory store]
  Q --> DB
  DB --> GRAPH[Evidence subgraph & SourceRecords]
  GRAPH --> ANSWER[Deterministic EvidenceEnvelope assembly]
  ANSWER --> API
  API --> UI
  ING --> FILES[Case sources/, manifest.json]
  API --> FINDINGS[Append-only findings.jsonl]
  API --> AUDIT[Append-only audit.jsonl with 5 MB rotation]
```

### Component responsibilities

#### React UI (`apps/web`)

- **Dual-mode navigation (`App.tsx`):** Defaults to `LandingPage.tsx` (overview, hotspot diorama, illustrative 3-tab preview) or launches directly into the Investigation Workspace via `#workspace` / `?view=workspace`.
- **7-tab Investigation Workspace:** `Overview` (Investigation + `RelateGraph.tsx`), `Evidence` (Evidence Cards), `Timeline`, `Findings` (with `proposed | accepted | edited | rejected` review and `userNotes`), `Sources` (Ingest & Provenance), `Exports` (Audit Reports), and `Operations` (Store Operations).
- **Dynamic graph visualization (`components/RelateGraph.tsx`):** Renders SVG nodes and edges derived from `EvidenceEnvelope.paths` and `records`, with zoom (`75%–160%`) and click-to-inspect source record modals.
- **Offline sandbox fallback (`demoData.ts`):** When the local API is unreachable (Vite proxy returns HTTP 503), the workspace switches to `Demo Mode (API Offline)` using synthetic Northstar Labs data with `sha256: null` so offline mode never fabricates byte digests.
- **Boundary:** Never embeds Relate filesystem paths, secrets, or unrestricted Cypher execution. (Note: interactive column-mapping UI and export redaction preview remain deferred; `Sources` tab currently surfaces a one-click digest-verify button for `file-demo-001`.)

#### Local Node service (`apps/local-api`)

- `CaseManager` owns all case directories, Relate store instances (`openStores`), `manifest.json`, `findings.jsonl`, `audit.jsonl`, backups, and recovery snapshots.
- Binds to `127.0.0.1:4000` by default (`HOST`, `PORT` env overrides) with strict loopback CORS allowing only no-`Origin` requests or `localhost`/`127.0.0.1` on ports `5173` and `4000`.
- Enforces `10 MB` Fastify `bodyLimit`, regex sanitization on `caseId` / `sourceFileId` / `backupId`, and omits host filesystem paths (`dataPath`, `backupPath`) from API responses.
- Surfaces active store lock contention as HTTP `423 STORE_LOCKED` and cleanly checkpoints/closes all open stores via `app.addHook('onClose', ...)`.

#### Import and normalization (`apps/local-api/src/importer.ts`)

- Accepts `json` and `csv` via base64 preview (`10 MB` byte limit), detects duplicate SHA-256 digests against `manifest.json`, and stages parsed records in memory under a `fileToken` with a 10-minute TTL (`STAGED_TOKEN_TTL_MS`).
- Automatically maps common field names (`text`/`message`/`summary`/`description`, `timestamp`/`occurredAt`/`date`, `type`/`sourceType`, `complaint`/`category`/`summary`). Interactive user column-mapping UI is not implemented in v0.1.
- Writes exact source bytes to `sources/<sourceFileId>_<safeFilename>`, commits Relate `SourceFile`, `Customer`, `SourceRecord`, and optional `Complaint` nodes inside a Relate transaction (`beginTransaction` / `commitTransaction` / `rollbackTransaction` + `checkpoint`), unlinks the staged disk file if the transaction rolls back, and updates `manifest.json` only after commit succeeds.

#### Query catalog and answer assembly (`packages/graph/src/queries.ts`)

- Classifies questions via normalized scored keyword matching (`matchQuestionIntent`) into 5 allowlisted intents:
  1. `documented_issues_before_churn`
  2. `unresolved_complaint_timeline`
  3. `repeated_linked_issues` (currently customer-scoped via `{customerId: $customerId}`)
  4. `release_linked_issues`
  5. `support_resolution_timeline`
- Executes the corresponding parameterized Cypher template with `{ customerId }` bound as a parameter.
- Builds an `EvidenceEnvelope` containing grounded `claims` (each carrying `evidenceRecordIds`), `paths`, `records`, `summary`, and explicit `limitations`. Unsupported questions return `{ supported: false, message }`; queries with zero matching rows return a no-evidence envelope.
- `AiAdapter` (`apps/local-api/src/ai-adapter.ts`) provides deterministic claim-grounding verification and normalized injection-pattern filtering across questions and source records behind `AI_ADAPTER_ENABLED=true` (or via opt-in on `POST /api/v1/cases/:caseId/ai-synthesis` and the UI Grounded AI Synthesis card).

#### Relate (`packages/graph/src/relate-store.ts`)

- Wraps `@relate/relate@1.2.0` (`Database.open`, `db.connect('neo4j')`, `conn.query`, `conn.begin`/`commit`/`rollback`, `db.checkpoint`) and invokes native `koffi` FFI disconnect/close helpers so file locks release deterministically on `close()`.
- Relate does not provide user authentication, tenant authorization, clustering, or encryption at rest by itself.

## 4. Request and evidence flow (v0.1)

1. The UI calls `POST /api/v1/cases/:caseId/imports/preview` with filename, format (`json` or `csv`), and base64 bytes.
2. `Importer.preview` enforces the 10 MB limit, hashes raw bytes with SHA-256, checks `manifest.json` for matching digests, and returns `ImportPreviewResponse` with a 10-minute `fileToken`.
3. On confirmation, `POST /api/v1/cases/:caseId/imports/commit` writes the original bytes to `sources/<sourceFileId>_<safeFilename>`, writes Relate nodes/edges in a transaction, checkpoints, updates `manifest.json`, and appends an `import_file` audit event.
4. On a question, `POST /api/v1/cases/:caseId/questions` classifies the text via `matchQuestionIntent` (or accepts an explicit `intent`), rejects unsupported inputs, runs the allowlisted Cypher template with bound `$customerId`, persists the resulting `EvidenceEnvelope` to `findings.jsonl`, and logs `ask_question`.
5. Clicking any citation calls `GET /api/v1/cases/:caseId/records/:recordId` (or falls back to `DEMO_RECORDS_MAP` when offline).
6. Reviewing a finding via `POST /api/v1/cases/:caseId/findings/:findingId/review` updates status (`proposed | accepted | edited | rejected`) and `userNotes`, appends the updated envelope to `findings.jsonl` (last write wins), and logs `review_finding`.
7. `GET /api/v1/cases/:caseId/export` assembles a `CaseExportEnvelope` JSON report containing findings, source digests, local timezone, and non-causality / non-admissibility disclaimers.

## 5. Persistence layout (actual)

`CaseManager` resolves `dataDir` from `options.dataDir` or defaults to `path.join(process.cwd(), 'data')` (which is `apps/local-api/data/` when launched via `npm run dev:api`):

```text
<dataDir>/
  cases/
    <caseId>/
      graph/                 # Active Relate directory store
      sources/
        file-demo-001        # Deterministic Northstar demo JSON bytes (when seeded)
        <sourceFileId>_<safeFilename>
      exports/               # Created per case (reserved for file-based exports)
      manifest.json          # caseId, name, schemaVersion, relateVersion, sources
      findings.jsonl         # Append-only persisted EvidenceEnvelopes (last write wins)
      audit.jsonl            # Append-only audit events (rotated at 5 MB)
  backups/
    <caseId>/
      backup-<timestamp>/
        graph/               # Checkpointed directory-store copy verified read-only
        manifest.json
  recovery/
    <caseId>-<timestamp>/    # Pre-restore snapshot preserved by restoreBackup()
```

### Implemented backup vs. planned `.rl` export

- **Implemented in v0.1 (`CaseManager.createBackup` / `restoreBackup`):** Runs `store.checkpoint()`, copies `graph/` and `manifest.json` into `<dataDir>/backups/<caseId>/backup-<ts>/`, opens the **copied** backup store read-only via `RelateStore.open(..., { readOnly: true })` to verify node and relationship counts, and preserves the pre-restore case directory in `<dataDir>/recovery/<caseId>-<ts>/` during restore.
- **Planned (not yet implemented):** Invoking Relate's `relate clone` CLI to produce standalone `.rl` single-file graph exports under `exports/`. As documented by Relate, a `.rl` file contains graph data only and excludes `sources/`, `manifest.json`, `findings.jsonl`, and `audit.jsonl`.

Relate permits one writer per store and keeps the open graph in memory. [Node client guide](https://relatedb.ai/docs/guides/embed/node/) · [Backup and restore guide](https://relatedb.ai/docs/guides/storage/backup-and-restore/) · [Relate limitations](https://relatedb.ai/docs/reference/limitations/) · [Relate storage and durability](https://relatedb.ai/docs/concepts/storage-and-durability/) · [OPERATIONS.md](OPERATIONS.md)

## 6. Implemented API routes (`apps/local-api/src/server.ts`)

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/api/v1/health` | Service readiness, version (`0.1.0`), `relateVersion` (`1.2.0`), uptime |
| `GET` | `/api/v1/cases` | List local cases (auto-seeds `case-alpha` if empty) |
| `POST` | `/api/v1/cases` | Create a new case |
| `GET` | `/api/v1/cases/:caseId` | Read case detail (omits host path; returns `423 STORE_LOCKED` if locked) |
| `DELETE` | `/api/v1/cases/:caseId` | Delete case after exact `confirmation: "DELETE <caseId>"` |
| `POST` | `/api/v1/cases/:caseId/demo-seed` | Seed deterministic Northstar Labs demo case and source bytes |
| `GET` | `/api/v1/cases/:caseId/audit` | Read case `audit.jsonl` entries |
| `POST` | `/api/v1/cases/:caseId/imports/preview` | Validate CSV/JSON (`<= 10 MB`), check SHA-256 duplicates, issue `fileToken` |
| `POST` | `/api/v1/cases/:caseId/imports/commit` | Commit staged import transactionally into Relate + retain source bytes |
| `POST` | `/api/v1/cases/:caseId/imports/:sourceFileId/verify-digest` | Recompute SHA-256 of retained disk bytes vs. `manifest.json` |
| `POST` | `/api/v1/cases/:caseId/questions` | Match/run allowlisted intent, persist finding to `findings.jsonl` |
| `GET` | `/api/v1/cases/:caseId/records/:recordId` | Fetch `SourceRecord` + `SourceFile` provenance (or linked graph entity) |
| `POST` | `/api/v1/cases/:caseId/findings/:findingId/review` | Update finding status (`proposed`, `accepted`, `edited`, `rejected`) & `userNotes` |
| `GET` | `/api/v1/cases/:caseId/findings` | List persisted findings for the case |
| `GET` | `/api/v1/cases/:caseId/export` | Generate `CaseExportEnvelope` JSON report with disclaimers |
| `POST` | `/api/v1/cases/:caseId/backup` | Create and read-only verify a checkpointed directory-store backup |
| `POST` | `/api/v1/cases/:caseId/restore` | Preserve current state to `recovery/` and restore from a verified backup |

Unrestricted Cypher endpoints (such as `POST /query`) are intentionally excluded.

## 7. Deployment stages

### Personal/local release (v0.1 target)

- Single user, single machine, local service on `127.0.0.1:4000`, React UI on `127.0.0.1:5173`, synthetic demo or explicit local case files.
- OS-level disk encryption is recommended; TraceCase does not implement application-managed encryption at rest.

### Team pilot & production evaluation (planned — gates defined)

- Require explicit authentication/authorization, CSRF protection beyond Origin/CORS checks, encrypted backups, audit retention policies, benchmarked case-size/memory limits, and organizational security/privacy review.
- Relate is single-machine/single-writer with no clustering and no built-in TLS on its own serving surfaces. [Limitations](https://relatedb.ai/docs/reference/limitations/) · [Security reference](https://relatedb.ai/docs/reference/security/)

## 8. Architecture decisions

### ADR-001: Local Node service owns Relate

**Decision:** Embed `@relate/relate@1.2.0` inside `@tracecase/local-api` using a persistent directory store per case, with directory-store backup/restore implemented in v0.1 and portable `.rl` CLI export deferred.  
**Reason:** Browser WASM cannot open `.rl` files and keeps storage in browser OPFS, whereas Node embedding owns disk persistence, locking, and transactional writes cleanly.  
**Trade-off:** Directory-store backups live under `<dataDir>/backups/<caseId>/`; portable single-file `.rl` archives await CLI integration and an archive manifest policy covering `sources/`, `manifest.json`, `findings.jsonl`, and `audit.jsonl`.

### ADR-002: Allowlisted query intents

**Decision:** Use deterministic keyword scoring (`matchQuestionIntent`) and 5 parameterized Cypher templates for v0.1.  
**Reason:** Constrains query scope, prevents Cypher injection, and ensures every answer maps deterministically to `SourceRecord` citations.  
**Trade-off:** Questions outside the 5 intents are declined; expanding coverage requires adding tested templates to `ALLOWLISTED_INTENTS`.

### ADR-003: No default hosted model

**Decision:** Core v0.1 workflows run without any external LLM or API key. `AiAdapter` (`apps/local-api/src/ai-adapter.ts`) executes local deterministic synthesis, exposed via `POST /api/v1/cases/:caseId/ai-synthesis` strictly upon explicit per-request user opt-in (`userOptIn: true`) and UI card activation, filtering indirect prompt injections and verifying claims against Relate evidence records.  
**Reason:** Keeps evidence assembly deterministic, offline-capable, and free of unintended outbound data transfers.  
**Trade-off:** AI synthesis is deterministic and template-grounded in v0.1; connecting external or local LLMs remains a documented opt-in pilot feature.
