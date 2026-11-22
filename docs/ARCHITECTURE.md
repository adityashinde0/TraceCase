# Architecture: TraceCase

**Status:** Proposed implementation architecture  
**Last reviewed:** 2026-11-20

## 1. Architecture decision

Build the first release as a **local-first desktop-style web application**:

- **UI:** React + TypeScript + Vite.
- **Local application service:** Node.js + TypeScript + Fastify. Pin the currently supported Fastify major when scaffolding and verify its Node.js requirements from official docs.
- **Graph engine:** Relate's `@relate/relate` Node.js client, embedded inside the local service process.
- **Persistence:** one Relate directory store per active case; keep source files, manifest, and audit events in the case-managed directory. Provide a portable `.rl` graph export/backup through Relate's documented clone workflow.
- **Question answering:** deterministic intent routing plus reviewed, parameterized Cypher templates. A local or external LLM is a later optional adapter, disabled by default.
- **Packaging:** start with a local development server; evaluate Tauri or another signed desktop wrapper after the workflows stabilize.

### Proposed repository structure

```text
TraceCase/
  AGENTS.md
  README.md
  docs/
  apps/
    web/                 # React + TypeScript UI
    local-api/           # Fastify API and Relate ownership
  packages/
    contracts/           # Shared request/response schemas and types
    graph/               # Relate store adapter, schema, and query catalog
    importers/           # CSV/JSON parsing and normalization
  data/
    demo/                # Synthetic fixtures only
  scripts/               # Seed, inspect, backup, and restore commands
```

Use a workspace package manager with a committed lockfile. Keep this layout small in the first milestone; Antigravity may propose a simpler equivalent if it preserves the UI/API/Relate ownership boundary and explains the trade-off before creating extra packages.

This is an implementation recommendation, not a claim that the product already exists. The Relate Node client is documented for embedded Node.js use and supports `Database.open()` on `:memory:`, directory stores, and `.rl` single-file stores. [Relate Node.js client guide](https://relatedb.ai/docs/guides/embed/node/) · [Store layout guide](https://relatedb.ai/docs/guides/storage/choose-a-store-layout/)

## 2. Why Node-embedded Relate for v1

The initial product needs persistent local graph state, safe backups, and a portable graph export. Use a directory store for active work because Relate documents that the CLI can clone a directory store while a writer is using it. Export a single-file `.rl` graph copy when needed. The Node client supports both layouts; browser WASM uses OPFS/in-memory storage and cannot open `.rl` files, so it is not the persistence layer for this workflow. [Node guide](https://relatedb.ai/docs/guides/embed/node/) · [Store layout guide](https://relatedb.ai/docs/guides/storage/choose-a-store-layout/) · [Backup and restore guide](https://relatedb.ai/docs/guides/storage/backup-and-restore/) · [Browser guide](https://relatedb.ai/docs/guides/embed/browser/)

## 3. Logical components

```mermaid
flowchart LR
  U[Local user] --> UI[React UI]
  UI -->|loopback HTTP; typed API| API[Local Node service]
  API --> ING[Import and normalization]
  API --> Q[Intent router and query catalog]
  ING --> DB[Relate embedded database]
  Q --> DB
  DB --> GRAPH[Evidence subgraph and source references]
  GRAPH --> ANSWER[Deterministic answer assembly]
  ANSWER --> API
  API --> UI
  ING --> FILES[Case-local source files and manifest]
  API --> AUDIT[Append-only application audit events]
```

### Component responsibilities

#### React UI

- Case list and active-case context.
- Import preview and field mapping.
- Question input with supported-intent guidance.
- Evidence graph, timeline, source-record detail, and review panel.
- Export and deletion flows.
- Must not contain Relate file paths, secrets, or unrestricted database access.

#### Local Node service

- Owns access to case directories and Relate connections.
- Validates requests, enforces case-level access, handles imports/exports, and emits structured audit events.
- Binds to `127.0.0.1` by default and applies an origin/CSRF strategy suitable for a local web UI.
- Exposes application-specific endpoints, never raw unrestricted Cypher in the normal user API.

#### Import and normalization

- Parses only allowlisted formats and documented schemas.
- Produces a preview with validation warnings before graph writes.
- Stores source-file references and digests; normalizes records into stable source-scoped IDs.
- Uses idempotent imports and reports duplicate, changed, and skipped records.

#### Query catalog and answer assembly

- Maps supported investigation intents to versioned, reviewed Cypher templates.
- Binds all user inputs as parameters.
- Returns structured rows and the evidence subgraph used to form a response.
- Assembles factual statements only from returned rows; each sentence that asserts a fact carries evidence IDs.
- Detects no-result and conflicting-result cases.

#### Relate

- Holds the case graph and performs relationship traversal.
- Does not provide the application's user identity, tenant authorization, cloud clustering, or full deployment security by itself. Those controls belong to the surrounding application and its deployment.

## 4. Request and evidence flow

1. The UI submits an import request with file bytes through the local API.
2. The service enforces limits, calculates SHA-256 over the original bytes, writes the original into the case's source folder, and stores an import manifest entry.
3. The parser returns normalized records and validation results. The UI requires confirmation for warnings and identity merge suggestions.
4. The service begins a Relate transaction, writes the source record and normalized entities/relationships with stable IDs, commits, and records the application-level import event.
5. On a question, the intent router classifies it into an allowlisted query type or rejects it as unsupported.
6. The query catalog runs a parameterized Cypher template against the active case.
7. The service produces an evidence envelope: answer facts, source record IDs, path relationships, dates, and caveats.
8. The UI renders the evidence envelope. The user review action is written to the audit log.
9. Exports are generated from the same evidence envelope and include status and limitations.

## 5. Persistence layout

Proposed per-case layout:

```text
TraceCaseData/
  cases/
    <case-id>/
      graph/                 # Active Relate directory store, including its WAL
      sources/
        <source-id>/original.<ext>
      manifest.json
      audit.jsonl
      exports/
        graph-export-<timestamp>.rl
```

The precise layout and write/checkpoint/backup behavior must be verified against the selected Relate version. Keep a versioned manifest with the app schema version, Relate version, source records, digest algorithm, and import status. Never hand-edit a Relate store. Follow [OPERATIONS.md](OPERATIONS.md) for the documented clone/restore workflow, and test restores as part of release readiness. The `.rl` export contains the graph only; it does not automatically include source files, the case manifest, or application audit events.

Relate permits one writer per store. Its docs allow a directory store to be cloned read-only beside an active writer, while a `.rl` file cannot be cloned or opened while a writer holds it. The engine is single-machine and does not provide clustering. The application must surface locking errors and avoid concurrent writer processes for one case. [Node client guide](https://relatedb.ai/docs/guides/embed/node/) · [Backup and restore guide](https://relatedb.ai/docs/guides/storage/backup-and-restore/) · [Relate limitations](https://relatedb.ai/docs/reference/limitations/)

Relate keeps the open graph in memory and loads the store at open time. Establish supported case-size limits with measured memory and startup benchmarks before company use; do not imply the engine pages large graphs from disk on demand. [Relate storage and durability](https://relatedb.ai/docs/concepts/storage-and-durability/) · [Relate limitations](https://relatedb.ai/docs/reference/limitations/)

## 6. API outline

Application API (illustrative; finalize and version during implementation):

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/api/v1/health` | Local service readiness; no sensitive data |
| `GET` | `/api/v1/cases` | List local cases |
| `POST` | `/api/v1/cases` | Create a case |
| `GET` | `/api/v1/cases/:caseId` | Read case metadata |
| `POST` | `/api/v1/cases/:caseId/imports/preview` | Validate and preview a file |
| `POST` | `/api/v1/cases/:caseId/imports` | Commit a confirmed import |
| `POST` | `/api/v1/cases/:caseId/questions` | Run a supported investigation intent |
| `GET` | `/api/v1/cases/:caseId/records/:recordId` | Read one source record |
| `POST` | `/api/v1/cases/:caseId/findings/:findingId/review` | Accept, edit, or reject a finding |
| `POST` | `/api/v1/cases/:caseId/exports` | Create a reviewed export |
| `DELETE` | `/api/v1/cases/:caseId` | Delete case after explicit confirmation |

Do not expose `POST /query` with arbitrary Cypher to the browser UI. A separate developer-only diagnostic interface, if added, must be disabled in packaged builds and must remain local.

## 7. Enterprise-adoption path

### Personal/local release

- One user, one machine, local file access, local service, synthetic demo, explicit case files.
- OS-level disk encryption is recommended; app-managed encryption is a separate design and is not provided by Relate merely because it is embedded.

### Team pilot

- Pick a supported deployment model (managed workstation app, or organization-managed host with a reverse proxy).
- Define identity, per-case authorization, file access, encrypted backups, audit retention, upgrade/rollback, and support ownership.
- Validate the local service's loopback controls, origin policy, token/session behavior, and protection against malicious web pages.
- Do not expose Relate's Bolt, HTTP, or MCP surfaces to untrusted networks without a separately reviewed secure deployment design.

### Production evaluation

- Benchmark representative case sizes and concurrent users.
- Confirm whether single-machine/single-writer-per-store behavior fits the deployment. If not, select a different persistence/deployment topology rather than claiming Relate provides clustering.
- Complete threat modeling, dependency review, security testing, backup/restore exercises, privacy and data-residency review, incident response, and release governance.

Relate's documented limitations describe a one-process, one-machine database with one writer per store and no cluster. Its served surfaces default to loopback and have no TLS; do not treat an exposed service as production-secure by default. [Limitations](https://relatedb.ai/docs/reference/limitations/) · [Security reference](https://relatedb.ai/docs/reference/security/)

## 8. Architecture decisions

### ADR-001: Local Node service owns Relate

**Decision:** Use the Node.js client inside a local service, with a directory store for active work and a `.rl` graph export for portability.  
**Reason:** The Node client supports both layouts. The official backup guide documents cloning a live directory store, while a `.rl` file needs to be free of open processes before it can be cloned. Browser WASM cannot open `.rl` files.  
**Trade-off:** A portable `.rl` export is not a complete case archive; source files, manifest, and audit events remain separate and need an explicit archive policy.

### ADR-002: Allowlisted query intents

**Decision:** Use deterministic intent routing and parameterized query templates for v1.  
**Reason:** This constrains query scope, improves reproducibility, and makes evidence references auditable.  
**Trade-off:** Users cannot ask every conceivable question. Add intent coverage only with documented query behavior and evidence tests.

### ADR-003: No default hosted model

**Decision:** The first release must work without an LLM or network connection.  
**Reason:** The core value is connected evidence and transparent reasoning, and local-first behavior is a product requirement.  
**Trade-off:** Initial answers are template-based. Optional model assistance can be considered behind explicit disclosure and policy controls.
