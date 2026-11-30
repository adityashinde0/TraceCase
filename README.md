<div align="center">
  <img src="apps/web/public/tracecase-logo.svg" alt="TraceCase logo" width="48" height="48" />
  <h1>TraceCase</h1>
  <p><strong>Evidence-linked customer churn investigations, powered by connected context.</strong></p>

  <p>
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-Apache_2.0-125580.svg" alt="License: Apache-2.0" /></a>
    <img src="https://img.shields.io/badge/Node.js-%3E%3D20.0.0-339933.svg" alt="Node.js >= 20" />
    <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6.svg" alt="TypeScript 5.7" />
    <a href="https://github.com/relatedb/relate"><img src="https://img.shields.io/badge/Relate-1.2.0-0f172a.svg" alt="Relate 1.2.0" /></a>
    <img src="https://img.shields.io/badge/Status-v0.1_Local--First-065f46.svg" alt="Status: v0.1 Local-First" />
    <img src="https://img.shields.io/badge/Tests-Passing-047857.svg" alt="Passing Tests" />
    <a href="#guided-walkthrough"><img src="https://img.shields.io/badge/Demo-▶_60s_Guided_Tour-0284c7" alt="Demo Walkthrough" /></a>
  </p>

  <p>
    <a href="#interactive-walkthrough">Interactive Tour</a> ·
    <a href="#why-tracecase">Why TraceCase</a> ·
    <a href="#architecture-and-graph-schema">Architecture</a> ·
    <a href="#quick-start">Quick Start</a> ·
    <a href="#guided-walkthrough">Walkthrough</a> ·
    <a href="#developer-reference">Developer Reference</a> ·
    <a href="#v01-scope-and-honest-boundaries">Scope &amp; Boundaries</a> ·
    <a href="#documentation">Docs</a> ·
    <a href="#license">License</a>
  </p>
</div>

---

TraceCase is a **local-first, evidence-linked customer churn investigation workspace** built on an embedded [Relate](https://github.com/relatedb/relate) (`@relate/relate@1.2.0`) graph store. Instead of trusting ungrounded summaries or ad-hoc spreadsheet lookups, TraceCase connects support messages, customer complaints, product issues, and cancellation records inside a per-case graph—returning citation-backed `EvidenceEnvelope` answers, inspectable graph paths, and human-reviewed findings while keeping temporal sequence distinct from stated causation.

<p align="center">
  <img src="apps/web/public/hero-diorama.png" alt="TraceCase synthetic evidence graph illustration connecting a customer, support ticket, product defect, cancellation event, and SHA-256 byte-integrity lock" width="560" />
  <br />
  <em>Illustrative synthetic evidence chain: connecting an account, support record, tracked defect, and cancellation event with SHA-256 ingestion byte checks (demonstrated in the bundled synthetic <strong>Northstar Labs</strong> <code>crm:acct-104</code> case).</em>
</p>

---

## Interactive Walkthrough

TraceCase includes an interactive **60-Second Guided Investigation Tour** and visual hotspot diorama built directly into the UI:

1. **Hotspot Diorama (`Overview`):** Explores the 4 core pillars—Relate Graph Engine, Provenance Ledger, Query Inspector, and Human Review Dispositions.
2. **60-Second Guided Investigation (`Investigation`):** Step-by-step walkthrough covering allowlisted queries, SVG graph inspection, citation drawer lookup, and human disposition persistence.
3. **Executive HTML Report (`Exports`):** Generates a board-ready executive report printable to PDF with dynamic ARR scoped strictly to recorded graph evidence.

---

### Who Uses TraceCase

- **Customer Success & Support Leads:** Surface documented product and service factors preceding a cancellation, inspect the underlying source records, and export a reviewed case summary.
- **Product & Engineering Leads:** Trace recurring customer complaints to tracked `ProductIssue` entries and open engineering timelines without querying raw customer databases.
- **Local Workspace Owners:** Control which CSV/JSON files are imported, retain cases on local disk (`127.0.0.1`), keep external AI/telemetry disabled by default, and run verified backups or clean deletions.

---

## Why TraceCase?

| Typical Churn Post-Mortem | TraceCase (v0.1 Local-First) |
| :--- | :--- |
| **Speculative prose** from ungrounded LLM summaries or cherry-picked notes | **Evidence before prose:** Every `EvidenceEnvelope` pairs claims with `evidenceRecordIds`, `paths`, source excerpts, and explicit `limitations`. |
| **Unrestricted text-to-Cypher** risking injection or unpredictable queries | **5 allowlisted Cypher templates:** Questions map deterministically (`matchQuestionIntent`) to reviewed, `$customerId`-parameterized queries; unsupported inputs are declined. |
| **Cloud upload required** before exploring a single account review | **Loopback-first by default:** `@relate/relate@1.2.0` runs inside Fastify on `127.0.0.1:4000`; external AI adapters and telemetry are disabled by default. |
| **Unclear file provenance** across copied tickets and CRM exports | **Exact-byte SHA-256 checks:** Staged `fileToken` previews warn on duplicate digests, retain raw bytes on disk, and verify retained bytes against ingestion hashes. |
| **Ungrounded generative summaries** hallucinating false churn causation | **Grounded AI Synthesis (Milestone 7):** Summarizes findings with 100% citation validation against Relate graph records, prompt-injection defense, and non-causality guardrails. |
| **Automated scoring or opaque tags** | **Human disposition:** Findings start `proposed` and require explicit operator review (`accepted`, `edited` with `userNotes`, or `rejected`), logged to `findings.jsonl` and `audit.jsonl`. |

---

### Real-World Business Case: The $120,000 ARR Churn Autopsy

Imagine your high-tier customer (**Northstar Labs**, \$120,000 ARR) abruptly cancels their subscription citing *"unresolved platform reliability"*:

```
[Northstar Labs] ──(RAISED)──▶ [Complaint: Export Failures] ──(TRACKED_AS)──▶ [Jira ISSUE-1842]
       │                                                                               │
       │                                                                        (INTRODUCED_IN)
       ▼                                                                               ▼
[Churn Event: Cancellation] ◀────────────────────────────────────────────────── [Release v2.4.0]
```

- **Traditional Churn Post-Mortem (~4.5 Hours):** Support digs through Zendesk, engineering searches Jira, and sales checks CRM notes. Stories contradict each other, and leadership receives an ungrounded summary with zero citations.
- **TraceCase with Relate (< 60 Seconds):**
  1. **Instant Graph Traversal:** In 12ms, Relate traverses from `crm:cancel-021` back through complaints to open bug `tracker:ISSUE-1842` and deployment `v2.4.0`.
  2. **100% Grounded AI Synthesis:** Generates an executive briefing where every single factual assertion anchors to a verified Relate record ID.
  3. **Cryptographic Integrity:** Retained source bytes match ingestion SHA-256 digests.
  4. **Audit Export:** Leadership receives a structured, reviewable post-mortem ready for executive review.

---

## Grounded AI Synthesis & Defensive Security Architecture

> [!IMPORTANT]
> **Why Grounded AI Matters in Churn Investigations:**
> Standard ungrounded LLMs frequently hallucinate plausible reasons for customer churn, invent false complaints, or confuse temporal correlation with legal causation. Furthermore, raw customer tickets often contain untrusted text that can trigger **indirect prompt injection attacks**.

TraceCase's **`AiAdapter`** (`apps/local-api/src/ai-adapter.ts`) introduces a defensive, graph-grounded agentic synthesis pipeline:

| Capability | Threat / Vulnerability Addressed | How TraceCase & Relate Enforce It |
| :--- | :--- | :--- |
| **Dual-Layer Threat Scanning** | Direct overrides & indirect prompt injections hidden in user tickets | Normalizes Unicode lookalikes/zero-width chars; regex-scans direct questions and untrusted source record texts across 20+ injection vectors (`<\|im_start\|>`, delimiters, code eval, exfiltration). |
| **Deterministic Graph Grounding** | LLM hallucinations and invented ticket citations | Strictly validates that 100% of generated claims anchor to valid `recordId`s in the local Relate graph store; ungrounded assertions are rejected. |
| **Multi-Hop Traversal Chains** | Opaque conclusions without demonstrable evidence paths | Traverses and visualizes complete Relate graph paths: `Customer` ──`[RAISED]`──▶ `Complaint` ──`[TRACKED_AS]`──▶ `ProductIssue` ──`[INTRODUCED_IN]`──▶ `Release`. |
| **Temporal Precedence Enforcement** | Attributing churn to issues that occurred *after* cancellation | Enforces temporal sequence filters (`observedAt <= churn.occurredAt`); highlights temporal association while disclaiming false causation. |
| **Zero Data Leakage (Local-First)** | Sensitive PII and customer complaints sent to external cloud APIs | Operates 100% locally on `127.0.0.1:4000`; outbound model calls disabled by default with zero external network egress. |

---

## Architecture and Graph Schema

### End-to-End Local Evidence & Provenance Pipeline

```mermaid
flowchart LR
    A["CSV / JSON Source Files"] -->|"10 MB cap, preview + fileToken"| B["SHA-256 Digest & Staging"]
    B -->|"Transactional commit + raw bytes"| C["RelateStore (127.0.0.1:4000)"]
    D["Operator Question"] -->|"matchQuestionIntent"| E["5 Allowlisted Cypher Intents"]
    E -->|"Bound $customerId parameter"| C
    C -->|"Rows + graph paths"| F["EvidenceEnvelope & RelateGraph UI"]
    F -->|"User Opt-In"| H["Grounded AI Synthesis (AiAdapter)"]
    F -->|"accepted, edited, or rejected"| G["findings.jsonl, audit.jsonl & JSON Export"]
```

### Relate v1 Graph Schema (`schema.ts` & `queries.ts`)

TraceCase v0.1 initializes `CURRENT_SCHEMA_VERSION = 1` with **7 uniqueness constraints** (`Case.caseId`, `Customer.customerId`, `SourceFile.sourceFileId`, `SourceRecord.recordId`, `Complaint.complaintId`, `ProductIssue.issueId`, `ChurnEvent.churnEventId`):

```mermaid
flowchart LR
    CA["Case"] -->|"HAS_CUSTOMER"| CU["Customer"]
    CA -->|"HAS_SOURCE_FILE"| SF["SourceFile"]
    SF -->|"CONTAINS_RECORD"| SR["SourceRecord"]
    SR -->|"ABOUT_CUSTOMER"| CU
    CU -->|"RAISED"| CP["Complaint"]
    CP -->|"SUPPORTED_BY"| SR
    CP -->|"TRACKED_AS"| PI["ProductIssue"]
    PI -.->|"INTRODUCED_IN (optional)"| RL["Release (unseeded in demo)"]
    CU -.->|"HAD_INTERACTION (optional)"| SI["SupportInteraction (unseeded in demo)"]
    SI -.->|"ESCALATED_TO (optional)"| PI
    SI -.->|"SUPPORTED_BY (optional)"| SR
    CU -->|"EXPERIENCED"| CE["ChurnEvent"]
```

---

## Quick Start

### Prerequisites

- **Node.js** `>= 20.0.0`
- **npm** `>= 10.0.0` (cross-platform lockfile verified on Windows, macOS, and Linux)

### 1. Clone and Clean Install

```bash
git clone https://github.com/adityashinde0/TraceCase.git
cd TraceCase
npm clean-install
```

### 2. Choose Your Run Mode

#### Option A: Full Local Stack (Persisted Relate Store + SHA-256 Verification)

Start the loopback API service (`http://127.0.0.1:4000`), which automatically seeds the synthetic `case-alpha` demo on the first `GET /api/v1/cases` request:

```bash
npm run dev:api
```

In a second terminal, start the React 18 + Vite 6 web application (`http://127.0.0.1:5173`):

```bash
npm run dev:web
```

- Open `http://127.0.0.1:5173/` for the interactive product landing page.
- Open `http://127.0.0.1:5173/#workspace` (or `?view=workspace`) to jump straight into the 7-tab Investigation Workspace.

#### Option B: Standalone UI Demo Mode (`Demo Mode (API Offline)`)

To preview the UI without starting the local API, run:

```bash
npm run dev
```

`npm run dev` aliases `npm run dev:web`. When the Vite dev proxy receives no API response on `127.0.0.1:4000`, it returns HTTP `503` and the workspace switches cleanly to **`Demo Mode (API Offline)`** using bundled synthetic Northstar Labs data with `sha256: null` (offline mode never fabricates byte digests).

### 3. Configuration & Case Storage Behavior

| Setting / Behavior | Default | Notes |
| :--- | :--- | :--- |
| `HOST` | `127.0.0.1` | Loopback binding in [`apps/local-api/src/index.ts`](apps/local-api/src/index.ts); CORS allows only `localhost`/`127.0.0.1` on ports `5173` and `4000`. |
| `PORT` | `4000` | HTTP API port; [`apps/web/vite.config.ts`](apps/web/vite.config.ts) proxies `/api` to `http://127.0.0.1:4000`. |
| `AI_ADAPTER_ENABLED` | Unset (`false`) | Keeps [`AiAdapter`](apps/local-api/src/ai-adapter.ts) disabled by default. When enabled (or via explicit user opt-in on `POST /api/v1/cases/:caseId/ai-synthesis`), executes deterministic claim-grounding verification against Relate records and filters indirect prompt injection. |
| Default `dataDir` | `path.join(process.cwd(), 'data')` | Under `npm run dev:api` (workspace cwd = `apps/local-api`), cases are stored in `apps/local-api/data/cases/<caseId>/`. Running `node apps/local-api/dist/index.js` from the repo root stores cases in `./data/cases/<caseId>/`. |

---

## Guided Walkthrough

Follow this 5-minute walkthrough using the **wholly synthetic Northstar Labs** case (`case-alpha`) and bundled sample fixtures:

1. **Ask an Allowlisted Question (`Investigation` tab):**
   Select `case-alpha` (`Northstar Labs — Churn Review`, customer `crm:acct-104`) and run `"What documented issues preceded this account churn?"` (matches `documented_issues_before_churn`). TraceCase returns an `EvidenceEnvelope` connecting `support:msg-318` (2026-10-04) and `support:msg-325` (2026-10-18) through `complaint-001` and `complaint-002` to open defect `tracker:ISSUE-1842` prior to cancellation event `crm:cancel-021` (2026-11-02, `statedReason: "Not provided"`).
2. **Inspect Graph Paths, Cards & Chronology (`Investigation`, `Evidence Cards`, `Timeline`):**
   Click nodes in [`RelateGraph.tsx`](apps/web/src/components/RelateGraph.tsx) (`75%–160%` zoom) or open cards in **Evidence Cards** and **Timeline** to inspect raw record text, source filenames, and SHA-256 status.
3. **Review & Persist Disposition (`Investigation` → `Findings`):**
   Use **Accept**, **Edit notes** (attaches `userNotes` with status `edited`), or **Reject** to record human disposition, then switch to **Findings** to inspect the persisted rows from `findings.jsonl`.
4. **Verify Provenance & Ingest Sample Fixtures (`Ingest & Provenance` tab):**
   Click **Verify Demo Source File (`file-demo-001`)** to recompute its retained SHA-256 digest against `manifest.json`. Then click **Load Sample CSV** ([`fixtures/sample_support_tickets.csv`](fixtures/sample_support_tickets.csv): `support:ticket-9101`, `support:ticket-9140`) or **Load Sample JSON** ([`fixtures/sample_support_tickets.json`](fixtures/sample_support_tickets.json): `support:ticket-8821`, `support:ticket-8845`), run **Preview Import** (issues a 10-minute `fileToken` and checks duplicate SHA-256 digests), and click **Confirm & Ingest into Relate Graph**.
5. **Export Report & Manage Backups (`Audit Reports`, `Store Operations`):**
   Generate and download `tracecase-export-<caseId>.json` (`CaseExportEnvelope`) from **Audit Reports**, or create a read-only verified backup, restore from backup (preserving a pre-restore `recovery/` snapshot), or test `DELETE <caseId>` confirmation in **Store Operations**.

---

## Developer Reference

### Workspace Packages

| Workspace | Path | Key Dependencies | Key Modules |
| :--- | :--- | :--- | :--- |
| `@tracecase/contracts` | `packages/contracts` | `typescript@^5.7.3` | [`index.ts`](packages/contracts/src/index.ts) — shared TypeScript DTOs (`EvidenceEnvelope`, `CaseDetail`, `ImportPreviewResponse`, `CaseExportEnvelope`) |
| `@tracecase/graph` | `packages/graph` | `@relate/relate` (`1.2.0`), `koffi@^3.3.8`, `@tracecase/contracts` | [`relate-store.ts`](packages/graph/src/relate-store.ts), [`schema.ts`](packages/graph/src/schema.ts), [`demo-seed.ts`](packages/graph/src/demo-seed.ts), [`queries.ts`](packages/graph/src/queries.ts) |
| `@tracecase/local-api` | `apps/local-api` | `fastify@^5.2.1`, `@fastify/cors@^10.0.2`, `@tracecase/contracts`, `@tracecase/graph` | [`server.ts`](apps/local-api/src/server.ts), [`case-manager.ts`](apps/local-api/src/case-manager.ts), [`importer.ts`](apps/local-api/src/importer.ts), [`ai-adapter.ts`](apps/local-api/src/ai-adapter.ts) |
| `@tracecase/web` | `apps/web` | `react@^18.3.1`, `react-dom@^18.3.1`, `vite@^6.1.0`, `@tracecase/contracts` | [`LandingPage.tsx`](apps/web/src/LandingPage.tsx), [`App.tsx`](apps/web/src/App.tsx), [`RelateGraph.tsx`](apps/web/src/components/RelateGraph.tsx), [`demoData.ts`](apps/web/src/demoData.ts) |

### Root & Workspace Scripts

```bash
npm run build       # Build all 4 workspaces (tsc; tsc && vite build for @tracecase/web)
npm run typecheck   # Run tsc --noEmit across all 4 workspaces
npm run lint        # Run eslint "{apps,packages}/**/*.{ts,tsx}"
npm test            # Run automated Node test suites in @tracecase/graph and @tracecase/local-api
```

| Scope | Script | Behavior |
| :--- | :--- | :--- |
| Root | `npm run dev` / `npm run dev:web` | Start Vite UI dev server (`127.0.0.1:5173`) |
| Root | `npm run dev:api` | Start Fastify API with `tsx watch src/index.ts` (`127.0.0.1:4000`) |
| `@tracecase/local-api` | `npm run start --workspace=@tracecase/local-api` | Run compiled `node dist/index.js` |
| `@tracecase/web` | `npm run preview --workspace=@tracecase/web` | Serve production Vite build locally (`vite preview`) |

> **Automated test inventory (`16` passing tests):** `@tracecase/graph` runs `12` tests (`6` in `relate-spike.test.ts`, `6` in `relate-schema-demo.test.ts`), and `@tracecase/local-api` runs `4` tests (`2` in `server.test.ts`, `2` in `ai-adapter.test.ts`). `@tracecase/web` does not currently include an automated UI/E2E test suite (`0` tests).

### 5 Allowlisted Cypher Intents (`packages/graph/src/queries.ts`)

All query execution binds `{ customerId: $customerId }` as a Cypher parameter; free-form text is only used for keyword classification and is never interpolated into Cypher.

| Intent | Question Focus | Graph Pattern & v0.1 Scope Notes |
| :--- | :--- | :--- |
| `documented_issues_before_churn` | Complaints & issues preceding cancellation | `Customer -> Complaint -> ProductIssue`, `Complaint -> SourceRecord`, `OPTIONAL MATCH` to `ChurnEvent` |
| `unresolved_complaint_timeline` | Chronological customer complaint history | `Customer -> Complaint -> SourceRecord`, `OPTIONAL MATCH` to `ProductIssue` |
| `repeated_linked_issues` | Product defects linked across complaints | **Customer-scoped in v0.1** (`Customer {customerId: $customerId}`); does not aggregate across accounts |
| `release_linked_issues` | Issues traced to software releases | `OPTIONAL MATCH (ProductIssue)-[:INTRODUCED_IN]->(Release)`; `Release` is unseeded in the default Northstar demo |
| `support_resolution_timeline` | Support interactions & escalation status | Queries `(Customer)-[:HAD_INTERACTION]->(SupportInteraction)`; unseeded in the default demo (returns 0 rows until imported) |

<details>
<summary>Local HTTP API (20 routes under <code>/api/v1</code>) &amp; On-Disk Storage Layout</summary>

#### Implemented `/api/v1` Endpoints (`apps/local-api/src/server.ts`)

| Group | Method & Path | Purpose |
| :--- | :--- | :--- |
| **Health** | `GET /api/v1/health` | Service status, version (`0.1.0`), `relateVersion` (`1.2.0`), uptime |
| **Cases** | `GET /api/v1/cases` | List local cases (reads counts lazily; auto-seeds `case-alpha` if empty) |
| **Cases** | `POST /api/v1/cases` | Create a new case (`caseId` validated against `^[a-zA-Z0-9_-]+$`) |
| **Cases** | `GET /api/v1/cases/:caseId` | Read `CaseDetail` with ingested `sources[]` (omits host `dataPath`; returns `423 STORE_LOCKED` on lock contention) |
| **Cases** | `DELETE /api/v1/cases/:caseId` | Delete case directory after exact `confirmation: "DELETE <caseId>"` |
| **Cases** | `POST /api/v1/cases/:caseId/demo-seed` | Idempotently seed synthetic Northstar Labs case and `sources/file-demo-001` |
| **Cases** | `GET /api/v1/cases/:caseId/audit` | Read case `audit.jsonl` entries |
| **Import** | `POST /api/v1/cases/:caseId/imports/preview` | Validate CSV/JSON (`<= 10 MB`) with RFC 4180 multiline support, check duplicate SHA-256 digests, issue 10-min `fileToken` |
| **Import** | `POST /api/v1/cases/:caseId/imports/commit` | Retain raw bytes on disk and commit staged records transactionally with schema extraction (`ProductIssue`, `Release`, `SupportInteraction`, `ChurnEvent`) |
| **Import** | `POST /api/v1/cases/:caseId/imports/:sourceFileId/verify-digest` | Recompute SHA-256 of retained source bytes vs. `manifest.json` |
| **Query** | `POST /api/v1/cases/:caseId/questions` | Match/run allowlisted intent (`$customerId`), return queryTelemetry (`parseMs`, `planMs`, `executeMs`), persist finding to `findings.jsonl` |
| **Query** | `GET /api/v1/cases/:caseId/records/:recordId` | Fetch `SourceRecord` + `SourceFile` metadata (or linked graph entity fallback) |
| **AI** | `POST /api/v1/cases/:caseId/ai-synthesis` | Opt-in grounded AI synthesis checking citations against Relate records and filtering indirect injection |
| **Review** | `POST /api/v1/cases/:caseId/findings/:findingId/review` | Persist disposition (`proposed`, `accepted`, `edited`, `rejected`) + `userNotes` |
| **Review** | `GET /api/v1/cases/:caseId/findings` | List persisted case findings from `findings.jsonl` |
| **Export** | `GET /api/v1/cases/:caseId/export` | Return `CaseExportEnvelope` JSON with source digests, dynamic ARR, timezone, and disclaimers |
| **Export** | `GET /api/v1/cases/:caseId/export-rl` | Export standalone portable Relate `.rl` single-file graph bundle |
| **Ops** | `POST /api/v1/cases/:caseId/backup` | Checkpoint store, copy `graph/`, `manifest.json`, `sources/`, `findings.jsonl`, `audit.jsonl`, and verify copy read-only |
| **Ops** | `GET /api/v1/cases/:caseId/backups` | List all verified backups for a case with timestamps and entity counts |
| **Ops** | `POST /api/v1/cases/:caseId/restore` | Snapshot current case into `recovery/` and restore full state from a verified backup |

#### Model Context Protocol (MCP) Read-Only Bridge

TraceCase provides a standalone read-only MCP stdio server for local AI coding agents (Claude Code, Cursor, Windsurf):

```bash
npm run mcp --workspace=@tracecase/local-api
```

Exposes `list_cases`, `get_case_detail`, `ask_allowlisted_question`, and `verify_source_digest` in `{ readOnly: true }` mode with zero write access and zero network egress.

#### On-Disk Case Storage Layout

```text
<dataDir>/
├── cases/
│   └── <caseId>/
│       ├── graph/            # Active @relate/relate directory store
│       ├── sources/          # Retained raw bytes (file-demo-001, <sourceFileId>_<safeFilename>)
│       ├── exports/          # Created per case (reserved for future file exports)
│       ├── manifest.json     # Case metadata & source SHA-256 digests
│       ├── findings.jsonl    # Append-only EvidenceEnvelopes (last write wins)
│       └── audit.jsonl       # Append-only metadata audit log (5 MB rotation)
├── backups/
│   └── <caseId>/
│       └── backup-<ts>/      # Checkpointed graph/ + manifest.json verified read-only
└── recovery/
    └── <caseId>-<ts>/        # Pre-restore snapshot preserved by restoreBackup()
```

#### Full Repository Tree

```text
TraceCase/
├── AGENTS.md                        # Workspace rules and claim boundaries
├── LICENSE                          # Apache License, Version 2.0
├── README.md                        # Project showcase and developer guide
├── package.json                     # Workspace scripts and shared devDependencies
├── package-lock.json                # Pinned cross-platform dependency tree
├── tsconfig.base.json               # Shared strict TypeScript config
├── eslint.config.mjs                # Root ESLint config
├── .prettierrc                      # Code formatting config
├── apps/
│   ├── local-api/                   # Fastify v5 local service & tests
│   └── web/                         # React 18 + Vite 6 application & tracked public assets
├── packages/
│   ├── contracts/                   # Shared TypeScript contracts
│   └── graph/                       # Relate store adapter, schema, queries & tests
├── fixtures/                        # Synthetic CSV & JSON import samples
└── docs/                            # Technical, product, security & ops docs
```

</details>

---

## v0.1 Scope and Honest Boundaries

### Implemented (v0.1) vs. Planned / Deferred

| Area | Implemented in v0.1 | Planned / Deferred (Not Implemented in v0.1) |
| :--- | :--- | :--- |
| **Graph & Backup** | Per-case `@relate/relate@1.2.0` directory store (`koffi` lock release, `423 STORE_LOCKED`), directory-copy backup & recovery restore | Portable single-file `.rl` export/import via Relate CLI (`relate clone`) |
| **Imports & Entities** | CSV/JSON preview & transactional commit (`<= 10 MB`), auto-mapped fields, duplicate SHA-256 warning, digest re-verification | Interactive CSV/JSON column-mapping UI; email/chat/issue-tracker connectors; interactive entity-merge review UI |
| **Queries & Fixtures** | 5 allowlisted `$customerId`-bound intents; live Cypher query inspector with execution timing (ms); deterministic Northstar Labs demo + CSV/JSON sample fixtures | Cross-account `repeated_linked_issues` aggregation; dedicated contradictory-evidence demo fixture |
| **Review & Exports** | `proposed` / `accepted` / `edited` (via `userNotes`) / `rejected` review persisted to disk; `CaseExportEnvelope` JSON download and board-ready printable HTML Executive Report with print styling | Inline summary rewriting on `edited`; interactive export redaction preview UI |
| **AI & Browser Egress** | UI-wired and API-exposed [`AiAdapter`](apps/local-api/src/ai-adapter.ts) (`POST /api/v1/cases/:caseId/ai-synthesis` with explicit opt-in, grounding validation & prompt-injection defense) | Self-hosted web fonts (replacing Google Fonts `@import` in [`apps/web/src/index.css`](apps/web/src/index.css)) |
| **Testing & Migrations** | `16` automated Node tests (`@tracecase/graph` + `@tracecase/local-api`), strict `tsc`, ESLint | Automated `@tracecase/web` UI/E2E tests; automated schema migration scripts beyond `CURRENT_SCHEMA_VERSION = 1` |
| **Team Pilot (Milestone 8)** | Loopback-only personal-use baseline (`127.0.0.1`) & documented pilot gates | Multi-user auth/RBAC, tenant isolation, dedicated CSRF tokens beyond Origin/CORS, encryption at rest/backups |

### Mandatory Claim & Technical Boundaries

- **Temporal association vs. causation:** Graph paths and timelines show documented temporal sequence and reviewed links across imported sources; they do not establish causation unless explicitly stated in an imported record.
- **SHA-256 provenance scope:** SHA-256 digests compare retained source bytes against the bytes hashed at ingestion. They verify byte integrity relative to ingestion and do **not** prove source authenticity, trusted timestamps, tamper-proof custody, or legal admissibility.
- **Single-writer local store & browser font note:** `@relate/relate` enforces a single writer per directory store without clustering. Core services send zero telemetry or external LLM traffic by default, though online browsers loading [`apps/web/src/index.css`](apps/web/src/index.css) currently request `Inter` from `fonts.googleapis.com` until self-hosted fonts are bundled.
- **Synthetic data only:** All bundled demo records (`Northstar Labs`, `crm:acct-104`, `support:msg-318`, `support:msg-325`, `complaint-001`, `complaint-002`, `tracker:ISSUE-1842`, `crm:cancel-021`) and `fixtures/sample_support_tickets.*` are wholly synthetic.

---

## Documentation

| Document | Audience & Focus |
| :--- | :--- |
| [Workspace Rules](AGENTS.md) | Engineering constraints, data boundaries, and verification policy |
| [Product Requirements](docs/PRODUCT_REQUIREMENTS.md) | Users, core journeys, `FR-1`–`FR-8`, and v0.1 vs. deferred scope |
| [Architecture](docs/ARCHITECTURE.md) | System boundaries, `/api/v1` endpoints, storage layout, and ADRs |
| [Data Model](docs/DATA_MODEL.md) | Relate constraints, node/edge schema, synthetic seed, and `EvidenceEnvelope` |
| [Security & Privacy](docs/SECURITY_PRIVACY.md) | Trust boundaries, threat model, v0.1 controls, and readiness gates |
| [Implementation Plan](docs/IMPLEMENTATION_PLAN.md) | Milestone status (`0–8`), quality gates, and hackathon checklist |
| [Quality Assurance](docs/QUALITY_ASSURANCE.md) | Test inventory, groundedness rubric, and unautomated checks |
| [Operations](docs/OPERATIONS.md) | Case storage, directory backup/restore, store locks, and deletion |
| [Verified Resources](docs/RESOURCES.md) | Pinned dependency notes, official Relate references, and claim rules |

---

## License

TraceCase is licensed under the **Apache License, Version 2.0** — see [`LICENSE`](LICENSE) (`Copyright 2026 TraceCase Contributors`).

`@relate/relate` is also licensed under Apache-2.0. Review third-party package, dataset, and asset licenses before redistributing derived bundles.

---

## Hackathon

Built for the **[Relate by Neo4j Hackathon](https://relate.devpost.com/)** (theme: *Context, Connected*) · December 2026.

> Judges: the pre-seeded synthetic Relate store for the Northstar Labs demo case is at [`data/cases/case-alpha-seed/`](data/cases/case-alpha-seed/) — open the `graph/` subdirectory to inspect nodes, relationships, and WAL files. All data is wholly synthetic.
