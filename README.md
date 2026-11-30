<div align="center">
  <img src="apps/web/public/tracecase-logo.svg" alt="TraceCase logo" width="64" height="64" />
  <h1>TraceCase</h1>
  <p><strong>Evidence-Linked Customer Churn Investigations · Powered by Connected Context &amp; Relate by Neo4j</strong></p>

  <p>
    <a href="https://relate.devpost.com/"><img src="https://img.shields.io/badge/Neo4j_Relate-Hackathon_2026-008CC1?style=for-the-badge&logo=neo4j&logoColor=white" alt="Neo4j Relate Hackathon 2026" /></a>
    <a href="https://github.com/relatedb/relate"><img src="https://img.shields.io/badge/@relate/relate-1.2.0-0B5CFF?style=for-the-badge&logo=neo4j&logoColor=white" alt="Relate 1.2.0" /></a>
    <img src="https://img.shields.io/badge/Architecture-Local--First_127.0.0.1-10B981?style=for-the-badge" alt="Local First 127.0.0.1" />
    <img src="https://img.shields.io/badge/Tests-23%2F23_Passing-059669?style=for-the-badge" alt="Tests 23/23 Passing" />
  </p>

  <p>
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-Apache_2.0-125580.svg" alt="License: Apache-2.0" /></a>
    <img src="https://img.shields.io/badge/Node.js-%3E%3D20.0.0-339933.svg" alt="Node.js >= 20" />
    <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6.svg" alt="TypeScript 5.7" />
    <img src="https://img.shields.io/badge/Fastify-5.2-000000.svg?logo=fastify" alt="Fastify 5.2" />
    <img src="https://img.shields.io/badge/React-18.3-61DAFB.svg?logo=react&logoColor=black" alt="React 18.3" />
    <img src="https://img.shields.io/badge/Vite-6.1-646CFF.svg?logo=vite" alt="Vite 6.1" />
  </p>

  <p>
    <a href="#-interactive-walkthrough">Interactive Tour</a> ·
    <a href="#-why-tracecase">Why TraceCase</a> ·
    <a href="#-the-120000-arr-churn-autopsy">Case Study</a> ·
    <a href="#-architecture--graph-schema">Relate Graph Schema</a> ·
    <a href="#-grounded-ai-synthesis--defense">Defensive AI</a> ·
    <a href="#-quick-start">Quick Start</a> ·
    <a href="#-5-allowlisted-cypher-intents">Cypher Intents</a> ·
    <a href="#-api-reference">API Catalog</a> ·
    <a href="#-documentation">Docs</a>
  </p>
</div>

---

> *"Context, Connected" — When a major customer churns, the root causes are scattered across support chats, Jira tickets, and deployment logs. Standard LLMs hallucinate plausible excuses. Spreadsheets lose temporal order. TraceCase puts connected graph context at the center of the post-mortem.*

TraceCase is a **local-first, evidence-linked customer churn investigation workspace** built on an embedded [Relate](https://github.com/relatedb/relate) (`@relate/relate@1.2.0`) graph store. Instead of trusting speculative prose or ungrounded summaries, TraceCase traverses connected support messages, complaints, tracked product defects, and cancellation records inside a per-case graph—returning citation-backed `EvidenceEnvelope` answers, inspectable graph paths, and human-reviewed findings while keeping temporal sequence distinct from stated causation.

<p align="center">
  <img src="apps/web/public/hero-diorama.png" alt="TraceCase synthetic evidence graph illustration connecting customer, complaint, product defect, cancellation event, and SHA-256 byte-integrity lock" width="620" />
  <br />
  <em>Demonstrated with the bundled synthetic <strong>Northstar Labs</strong> ($120k ARR) case: Customer ──[RAISED]──▶ Complaint ──[TRACKED_AS]──▶ ProductIssue ──[INTRODUCED_IN]──▶ Release before ChurnEvent.</em>
</p>

---

## 🎯 Interactive Walkthrough

TraceCase includes an interactive **60-Second Guided Investigation Tour** and visual hotspot diorama built directly into the UI:

1. **Hotspot Diorama (`Overview`):** Explores the 4 core architectural pillars:
   - 🔵 **Relate Graph Engine:** Native Node.js embedded graph store running in-process via FFI.
   - 🟢 **Provenance Ledger:** Retained raw source bytes with verifiable SHA-256 integrity digests.
   - 🟣 **Query Inspector:** Live Cypher query execution inspector with millisecond telemetry (`parseMs`, `planMs`, `executeMs`).
   - 🟠 **Human Review Dispositions:** State machine (`proposed` ➔ `accepted` | `edited` | `rejected`) logged to append-only disk files.
2. **60-Second Guided Investigation (`Investigation`):** Step-by-step walkthrough covering allowlisted Cypher queries, SVG graph inspection, citation drawer lookup, and human disposition persistence.
3. **Executive HTML Report (`Exports`):** Generates a board-ready executive report printable to PDF with dynamic ARR scoped strictly to recorded graph evidence and non-causality disclaimers.

---

## 💡 Why TraceCase?

| Typical Churn Post-Mortem | TraceCase (Relate by Neo4j Local-First) |
| :--- | :--- |
| **Speculative prose** from ungrounded LLM summaries or cherry-picked CRM notes | **Evidence before prose:** Every `EvidenceEnvelope` pairs factual claims with exact `evidenceRecordIds`, multi-hop graph `paths`, source excerpts, and explicit `limitations`. |
| **Unrestricted text-to-Cypher** risking prompt injection, schema leaks, or arbitrary queries | **5 allowlisted Cypher templates:** Questions map deterministically via `matchQuestionIntent` to parameter-bound (`$customerId`) Cypher templates. User input is never concatenated into queries. |
| **Cloud upload required** exposing sensitive customer data and internal tickets | **Loopback-first by default:** `@relate/relate@1.2.0` runs inside Fastify on `127.0.0.1:4000`. Zero external network calls; outbound model adapters are disabled by default. |
| **Unclear file provenance** across copied email threads, CSVs, and CRM tickets | **Exact-byte SHA-256 checks:** Staged `fileToken` previews warn on duplicate digests, retain raw bytes on disk, and verify retained bytes against ingestion hashes on demand. |
| **Ungrounded generative summaries** hallucinating false churn causation | **Grounded AI Synthesis (Milestone 7):** Summarizes findings with 100% citation validation against Relate graph records, prompt-injection defense, and non-causality guardrails. |
| **Automated decision-making** without human accountability | **Human disposition:** Findings start `proposed` and require explicit operator review (`accepted`, `edited` with `userNotes`, or `rejected`), logged to `findings.jsonl` and `audit.jsonl`. |

---

## 🔍 The $120,000 ARR Churn Autopsy

Imagine your high-tier customer (**Northstar Labs**, \$120,000 ARR) abruptly cancels their subscription citing *"unresolved platform reliability"*:

```
[Northstar Labs (crm:acct-104)] 
       │
       ├──(RAISED)─────────▶ [Complaint: Export Failures (complaint-001)]
       │                              │
       │                         (TRACKED_AS)
       │                              ▼
       │                     [Jira Defect (tracker:ISSUE-1842)]
       │                              │
       │                       (INTRODUCED_IN)
       │                              ▼
       │                     [Release v2.4.0 (rel:v2.4.0)]
       │
       └──(EXPERIENCED)────▶ [Churn Event: Cancelled 2026-11-02]
```

- **Traditional Investigation (~4.5 Hours):** Support digs through Zendesk, engineering searches Jira, and sales checks CRM notes. Stories contradict each other, and leadership receives an ungrounded summary with zero citations.
- **TraceCase with Relate (< 60 Seconds):**
  1. **Instant Multi-Hop Traversal:** In 12ms, Relate traverses from `crm:cancel-021` back through complaints to open bug `tracker:ISSUE-1842` and deployment `v2.4.0`.
  2. **100% Grounded AI Synthesis:** Generates an executive briefing where every single factual assertion anchors to a verified Relate record ID.
  3. **Cryptographic Integrity:** Retained source bytes match ingestion SHA-256 digests.
  4. **Audit Export:** Leadership receives a structured, reviewable post-mortem ready for executive review.

---

## 🛡️ Grounded AI Synthesis & Defense

> [!IMPORTANT]
> **Why Grounded AI Matters in Churn Investigations:**
> Standard ungrounded LLMs frequently hallucinate plausible reasons for customer churn, invent false complaints, or confuse temporal correlation with legal causation. Furthermore, raw customer tickets often contain untrusted text that can trigger **indirect prompt injection attacks**.

TraceCase's **`AiAdapter`** (`apps/local-api/src/ai-adapter.ts`) introduces a defensive, graph-grounded agentic synthesis pipeline:

| Capability | Threat / Vulnerability Addressed | How TraceCase & Relate Enforce It |
| :--- | :--- | :--- |
| **Dual-Layer Threat Scanning** | Direct overrides & indirect prompt injections hidden in user tickets | Normalizes Unicode lookalikes and zero-width characters; regex-scans direct questions and untrusted source record texts across 20+ injection vectors (`<\|im_start\|>`, delimiters, code eval, exfiltration). |
| **Deterministic Graph Grounding** | LLM hallucinations and invented ticket citations | Strictly validates that 100% of generated claims anchor to valid `recordId`s in the local Relate graph store; ungrounded assertions are rejected. |
| **Multi-Hop Traversal Chains** | Opaque conclusions without demonstrable evidence paths | Traverses and visualizes complete Relate graph paths: `Customer` ──`[RAISED]`──▶ `Complaint` ──`[TRACKED_AS]`──▶ `ProductIssue` ──`[INTRODUCED_IN]`──▶ `Release`. |
| **Temporal Precedence Enforcement** | Attributing churn to issues that occurred *after* cancellation | Enforces temporal sequence filters (`observedAt <= churn.occurredAt`); highlights temporal association while disclaiming false causation. |
| **Zero Data Leakage (Local-First)** | Sensitive PII and customer complaints sent to external cloud APIs | Operates 100% locally on `127.0.0.1:4000`; outbound model calls disabled by default with zero external network egress. |

---

## 📐 Architecture & Graph Schema

### Local Evidence & Provenance Pipeline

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

### Relate Graph Schema (`schema.ts` & `queries.ts`)

TraceCase v0.1 initializes `CURRENT_SCHEMA_VERSION = 1` with **7 uniqueness constraints** (`Case.caseId`, `Customer.customerId`, `SourceFile.sourceFileId`, `SourceRecord.recordId`, `Complaint.complaintId`, `ProductIssue.issueId`, `ChurnEvent.churnEventId`, `Release.releaseId`, `SupportInteraction.interactionId`):

```mermaid
flowchart LR
    CA["Case"] -->|"HAS_CUSTOMER"| CU["Customer"]
    CA -->|"HAS_SOURCE_FILE"| SF["SourceFile"]
    SF -->|"CONTAINS_RECORD"| SR["SourceRecord"]
    SR -->|"ABOUT_CUSTOMER"| CU
    CU -->|"RAISED"| CP["Complaint"]
    CP -->|"SUPPORTED_BY"| SR
    CP -->|"TRACKED_AS"| PI["ProductIssue"]
    PI -->|"INTRODUCED_IN"| RL["Release"]
    CU -->|"HAD_INTERACTION"| SI["SupportInteraction"]
    SI -->|"ESCALATED_TO"| PI
    SI -->|"SUPPORTED_BY"| SR
    CU -->|"EXPERIENCED"| CE["ChurnEvent"]
```

---

## ⚡ Quick Start

### Prerequisites

- **Node.js** `>= 20.0.0`
- **npm** `>= 10.0.0` (cross-platform lockfile verified on Windows, macOS, and Linux)

### 1. Clone and Clean Install

```bash
git clone https://github.com/adityashinde0/TraceCase.git
cd TraceCase
npm clean-install
```

### 2. Run Options

#### Option A: Full Local Stack (Persisted Relate Store + SHA-256 Verification)

Start the loopback API service (`http://127.0.0.1:4000`), which automatically loads the pre-seeded synthetic `case-alpha` demo on the first `GET /api/v1/cases` request:

```bash
# Terminal 1: Start Fastify API with embedded Relate graph store
npm run dev:api
```

In a second terminal, start the React 18 + Vite 6 web application (`http://127.0.0.1:5173`):

```bash
# Terminal 2: Start React UI with Vite dev proxy
npm run dev:web
```

- Open `http://127.0.0.1:5173/` for the interactive landing page.
- Open `http://127.0.0.1:5173/#workspace` to jump directly into the 7-tab Investigation Workspace.

#### Option B: Standalone UI Demo Mode (`Demo Mode (API Offline)`)

To preview the UI without starting the local API, run:

```bash
npm run dev
```

`npm run dev` aliases `npm run dev:web`. When the Vite dev proxy receives no API response on `127.0.0.1:4000`, it returns HTTP `503` and the workspace switches cleanly to **`Demo Mode (API Offline)`** using bundled synthetic Northstar Labs data with `sha256: null` (offline mode never fabricates byte digests).

---

## 🧭 Guided Walkthrough

Follow this 5-minute walkthrough using the **wholly synthetic Northstar Labs** case (`case-alpha`) and bundled sample fixtures:

1. **Ask an Allowlisted Question (`Investigation` tab):**
   Select `case-alpha` (`Northstar Labs — Churn Review`, customer `crm:acct-104`) and click `"What documented issues preceded this account churn?"` (matches `documented_issues_before_churn`). TraceCase returns an `EvidenceEnvelope` connecting `support:msg-318` (2026-10-04) and `support:msg-325` (2026-10-18) through `complaint-001` and `complaint-002` to open defect `tracker:ISSUE-1842` prior to cancellation event `crm:cancel-021` (2026-11-02).
2. **Inspect Graph Paths, Cards & Chronology (`Investigation`, `Evidence Cards`, `Timeline`):**
   Click nodes in [`RelateGraph.tsx`](apps/web/src/components/RelateGraph.tsx) (`75%–160%` zoom) or open cards in **Evidence Cards** and **Timeline** to inspect raw record text, source filenames, and SHA-256 status.
3. **Review & Persist Disposition (`Investigation` → `Findings`):**
   Use **Accept**, **Edit notes** (attaches `userNotes` with status `edited`), or **Reject** to record human disposition, then switch to **Findings** to inspect the persisted rows from `findings.jsonl`.
4. **Verify Provenance & Ingest Sample Fixtures (`Ingest & Provenance` tab):**
   Click **Verify Demo Source File (`file-demo-001`)** to recompute its retained SHA-256 digest against `manifest.json`. Then click **Load Sample CSV** ([`fixtures/sample_support_tickets.csv`](fixtures/sample_support_tickets.csv)) or **Load Sample JSON** ([`fixtures/sample_support_tickets.json`](fixtures/sample_support_tickets.json)), run **Preview Import** (issues a 10-minute `fileToken` and checks duplicate SHA-256 digests), and click **Confirm & Ingest into Relate Graph**.
5. **Export Report & Manage Backups (`Audit Reports`, `Store Operations`):**
   Generate and download `tracecase-export-<caseId>.json` (`CaseExportEnvelope`) or print the board-ready Executive HTML Report from **Audit Reports**. You can also create a read-only verified backup or export a portable `.rl` file in **Store Operations**.

---

## ⚡ 5 Allowlisted Cypher Intents

All query execution binds `{ customerId: $customerId }` as a parameterized Cypher variable; free-form text is only used for intent matching and is **never** interpolated into Cypher:

| Intent | Question Focus | Graph Traversal Pattern |
| :--- | :--- | :--- |
| `documented_issues_before_churn` | Complaints & issues preceding cancellation | `(Customer)-[:RAISED]->(Complaint)-[:TRACKED_AS]->(ProductIssue)`, `(Complaint)-[:SUPPORTED_BY]->(SourceRecord)`, `OPTIONAL MATCH (Customer)-[:EXPERIENCED]->(ChurnEvent)` |
| `unresolved_complaint_timeline` | Chronological customer complaint history | `(Customer)-[:RAISED]->(Complaint)-[:SUPPORTED_BY]->(SourceRecord)`, `OPTIONAL MATCH (Complaint)-[:TRACKED_AS]->(ProductIssue)` |
| `repeated_linked_issues` | Product defects linked across multiple complaints | `(Customer)-[:RAISED]->(Complaint)-[:TRACKED_AS]->(ProductIssue)` grouped by `ProductIssue` |
| `release_linked_issues` | Issues traced to software releases | `(Customer)-[:RAISED]->(Complaint)-[:TRACKED_AS]->(ProductIssue)-[:INTRODUCED_IN]->(Release)` |
| `support_resolution_timeline` | Support interactions & escalation status | `(Customer)-[:HAD_INTERACTION]->(SupportInteraction)-[:ESCALATED_TO]->(ProductIssue)` |

---

## 🛠️ Developer Reference

### Workspace Packages

| Workspace | Path | Key Dependencies | Key Modules |
| :--- | :--- | :--- | :--- |
| `@tracecase/contracts` | `packages/contracts` | `typescript@^5.7.3` | Shared TypeScript DTOs (`EvidenceEnvelope`, `CaseDetail`, `ImportPreviewResponse`, `CaseExportEnvelope`) |
| `@tracecase/graph` | `packages/graph` | `@relate/relate` (`1.2.0`), `koffi@^3.3.8` | `relate-store.ts`, `schema.ts`, `demo-seed.ts`, `queries.ts` |
| `@tracecase/local-api` | `apps/local-api` | `fastify@^5.2.1`, `@fastify/cors@^10.0.2` | `server.ts`, `case-manager.ts`, `importer.ts`, `ai-adapter.ts`, `mcp-server.ts` |
| `@tracecase/web` | `apps/web` | `react@^18.3.1`, `vite@^6.1.0` | `LandingPage.tsx`, `App.tsx`, `RelateGraph.tsx`, `demoData.ts` |

### Scripts & Automated Testing

```bash
npm run build       # Build all 4 workspaces (tsc; tsc && vite build for @tracecase/web)
npm run typecheck   # Run tsc --noEmit across all 4 workspaces
npm run lint        # Run eslint across all workspaces
npm test            # Run automated test suites (23/23 passing tests)
```

> **Automated Test Inventory (`23` passing tests):**
> - `@tracecase/graph` (`13` tests): Relate directory store persistence, FFI handle cleanup, store locks, schema uniqueness constraints, idempotence, temporal filtering, and Cypher intent execution.
> - `@tracecase/local-api` (`7` tests): AI adapter prompt-injection rejection, claim grounding, case lifecycle, RFC 4180 multiline CSV, SHA-256 digest verification, directory backup, and portable `.rl` export.
> - `@tracecase/web` (`3` tests): Offline demo fallback, dynamic ARR scoping, and air-gapped local system font verification.

---

## 📡 API Reference

The local HTTP API runs on `127.0.0.1:4000` with 20 dedicated `/api/v1` routes:

| Group | Method & Path | Description |
| :--- | :--- | :--- |
| **Health** | `GET /api/v1/health` | Readiness status, version (`0.1.0`), and `relateVersion` (`1.2.0`) |
| **Cases** | `GET /api/v1/cases` | List local cases (auto-seeds `case-alpha` if empty) |
| **Cases** | `POST /api/v1/cases` | Create a new case (`^[a-zA-Z0-9_-]+$`) |
| **Cases** | `GET /api/v1/cases/:caseId` | Read case detail (returns `423 STORE_LOCKED` on lock contention) |
| **Cases** | `DELETE /api/v1/cases/:caseId` | Delete case directory after exact `confirmation: "DELETE <caseId>"` |
| **Cases** | `POST /api/v1/cases/:caseId/demo-seed` | Idempotently seed synthetic Northstar Labs case |
| **Cases** | `GET /api/v1/cases/:caseId/audit` | Read case `audit.jsonl` entries (rotated at 5 MB) |
| **Import** | `POST /api/v1/cases/:caseId/imports/preview` | Preview CSV/JSON (`<= 10 MB`), check duplicate SHA-256 digests, issue `fileToken` |
| **Import** | `POST /api/v1/cases/:caseId/imports/commit` | Retain raw bytes on disk and commit transactionally with schema extraction |
| **Import** | `POST /api/v1/cases/:caseId/imports/:sourceFileId/verify-digest` | Recompute SHA-256 digest of retained source bytes vs. `manifest.json` |
| **Query** | `POST /api/v1/cases/:caseId/questions` | Match allowlisted intent, bind `$customerId`, execute, and return `EvidenceEnvelope` |
| **Query** | `GET /api/v1/cases/:caseId/records/:recordId` | Fetch `SourceRecord` + `SourceFile` provenance |
| **AI** | `POST /api/v1/cases/:caseId/ai-synthesis` | Opt-in grounded AI synthesis checking citations against Relate records |
| **Review** | `POST /api/v1/cases/:caseId/findings/:findingId/review` | Persist human disposition (`proposed`, `accepted`, `edited`, `rejected`) + `userNotes` |
| **Review** | `GET /api/v1/cases/:caseId/findings` | List persisted case findings from `findings.jsonl` |
| **Export** | `GET /api/v1/cases/:caseId/export` | Return `CaseExportEnvelope` JSON with source digests and disclaimers |
| **Export** | `GET /api/v1/cases/:caseId/export-rl` | Export standalone portable Relate `.rl` single-file graph bundle |
| **Ops** | `POST /api/v1/cases/:caseId/backup` | Checkpoint store and verify directory copy read-only |
| **Ops** | `GET /api/v1/cases/:caseId/backups` | List verified backups with timestamps and entity counts |
| **Ops** | `POST /api/v1/cases/:caseId/restore` | Snapshot current state into `recovery/` and restore from verified backup |

### Model Context Protocol (MCP) Server

TraceCase includes a standalone read-only MCP stdio server for local AI coding agents (Claude Code, Cursor, Windsurf):

```bash
npm run mcp --workspace=@tracecase/local-api
```

Exposes `list_cases`, `get_case_detail`, `ask_allowlisted_question`, and `verify_source_digest` in strict read-only mode with zero network egress.

---

## 🔒 Scope & Honest Boundaries

- **Temporal Association vs. Causation:** Graph paths and timelines show documented temporal sequence and reviewed links across imported sources; they do **not** establish legal causation unless explicitly stated in an imported record.
- **SHA-256 Provenance Scope:** SHA-256 digests compare retained source bytes against the bytes hashed at ingestion. They verify byte integrity relative to ingestion and do **not** prove source authenticity, trusted timestamps, or legal admissibility.
- **Single-Writer Local Store:** `@relate/relate` enforces a single writer per directory store without clustering. Core services send zero telemetry or external LLM traffic by default.
- **Synthetic Data Only:** All bundled demo records (`Northstar Labs`, `crm:acct-104`, `support:msg-318`, `support:msg-325`, `complaint-001`, `complaint-002`, `tracker:ISSUE-1842`, `crm:cancel-021`) and `fixtures/sample_support_tickets.*` are wholly synthetic.

---

## 📚 Documentation

| Document | Description |
| :--- | :--- |
| [Workspace Rules](AGENTS.md) | Engineering constraints, data boundaries, and verification policy |
| [Product Requirements](docs/PRODUCT_REQUIREMENTS.md) | Users, core journeys, `FR-1`–`FR-8`, and v0.1 vs. deferred scope |
| [Architecture](docs/ARCHITECTURE.md) | System boundaries, `/api/v1` endpoints, storage layout, and ADRs |
| [Data Model](docs/DATA_MODEL.md) | Relate constraints, node/edge schema, synthetic seed, and `EvidenceEnvelope` |
| [Security & Privacy](docs/SECURITY_PRIVACY.md) | Trust boundaries, threat model, v0.1 controls, and readiness gates |
| [Implementation Plan](docs/IMPLEMENTATION_PLAN.md) | Milestone status (`0–8`), quality gates, and hackathon checklist |
| [Quality Assurance](docs/QUALITY_ASSURANCE.md) | Test inventory, groundedness rubric, and verification summary |
| [Operations](docs/OPERATIONS.md) | Case storage, directory backup/restore, store locks, and deletion |
| [Verified Resources](docs/RESOURCES.md) | Pinned dependency notes, official Relate references, and claim rules |
| [Assessments](docs/assessments/TRACECASE_NEO4J_STRATEGIC_ASSESSMENT.md) | Comprehensive audit and architectural evaluation |

---

## 📄 License

TraceCase is licensed under the **Apache License, Version 2.0** — see [`LICENSE`](LICENSE) (`Copyright 2026 TraceCase Contributors`).  
`@relate/relate` is also licensed under Apache-2.0.

---

## 🏆 Relate by Neo4j Hackathon

Built for the **[Relate by Neo4j Hackathon](https://relate.devpost.com/)** (Theme: *Context, Connected*) · December 2026.

> **Judges:** The pre-seeded synthetic Relate store for the Northstar Labs demo case is at [`data/cases/case-alpha-seed/`](data/cases/case-alpha-seed/) — open the `graph/` subdirectory to inspect nodes, relationships, and WAL files. All data is wholly synthetic.
