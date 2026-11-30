<div align="center">
  <img src="apps/web/public/tracecase-logo.svg" alt="TraceCase logo" width="64" height="64" />
  <h1>TraceCase</h1>
  <p><strong>Evidence-Linked Customer Churn Investigations Powered by Connected Graph Context</strong></p>

  <p>
    <a href="https://youtu.be/cHcNAg-_QQU"><img src="https://img.shields.io/badge/Demo_Video-Watch_Walkthrough-FF0000?style=flat-square&logo=youtube&logoColor=white" alt="Demo Video" /></a>
    <a href="https://github.com/relatedb/relate"><img src="https://img.shields.io/badge/Graph_Store-Relate_1.2.0-0B5CFF?style=flat-square&logo=neo4j&logoColor=white" alt="Relate 1.2.0" /></a>
    <img src="https://img.shields.io/badge/Architecture-Local--First_127.0.0.1-10B981?style=flat-square" alt="Local First" />
    <img src="https://img.shields.io/badge/Tests-23%2F23_Passing-059669?style=flat-square" alt="Tests 23/23 Passing" />
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-Apache_2.0-125580?style=flat-square" alt="License: Apache-2.0" /></a>
    <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5.7" />
    <img src="https://img.shields.io/badge/Fastify-5.2-000000?style=flat-square&logo=fastify&logoColor=white" alt="Fastify 5.2" />
    <img src="https://img.shields.io/badge/React-18.3-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 18.3" />
  </p>

  <p>
    <a href="https://youtu.be/cHcNAg-_QQU">▶ Watch Demo Video</a> ·
    <a href="#overview">Overview</a> ·
    <a href="#the-problem-speculative-churn-analysis">The Problem</a> ·
    <a href="#core-capabilities">Capabilities</a> ·
    <a href="#architecture--graph-model">Architecture</a> ·
    <a href="#grounded-ai-synthesis--defense">Defensive AI</a> ·
    <a href="#quick-start">Quick Start</a> ·
    <a href="#allowlisted-cypher-query-catalog">Query Catalog</a> ·
    <a href="#api-reference">API</a> ·
    <a href="#documentation">Docs</a>
  </p>
</div>

---

## Overview

When an enterprise customer churns, the root causes are scattered across CRM notes, Zendesk tickets, Jira defects, and release changelogs. Traditional post-mortems rely on ungrounded generative summaries that hallucinate plausible excuses or spreadsheet lookups that lose temporal sequence.

**TraceCase** is an open-source, local-first investigation platform built on an embedded **Relate** (`@relate/relate@1.2.0`) graph database. It connects support messages, customer complaints, engineering defects, and cancellation records into a verifiable graph ledger—delivering citation-grounded `EvidenceEnvelope` answers, inspectable graph paths, and human-in-the-loop review.

```mermaid
flowchart LR
    classDef customer fill:#0B5CFF,stroke:#003BB3,stroke-width:2px,color:#fff;
    classDef complaint fill:#F59E0B,stroke:#D97706,stroke-width:2px,color:#fff;
    classDef defect fill:#EF4444,stroke:#B91C1C,stroke-width:2px,color:#fff;
    classDef release fill:#8B5CF6,stroke:#6D28D9,stroke-width:2px,color:#fff;
    classDef churn fill:#10B981,stroke:#047857,stroke-width:2px,color:#fff;
    classDef evidence fill:#374151,stroke:#111827,stroke-width:2px,color:#fff;

    CUST["👤 Customer<br/><b>Northstar Labs</b><br/><code>crm:acct-104</code>"]:::customer
    COMP["⚠️ Complaint<br/><b>Export Failures</b><br/><code>complaint-001</code>"]:::complaint
    DEFECT["🐛 Product Defect<br/><b>Parquet Timeout</b><br/><code>tracker:ISSUE-1842</code>"]:::defect
    REL["🚀 Release<br/><b>v2.4.0 Deployment</b><br/><code>rel:v2.4.0</code>"]:::release
    CHURN["🛑 Churn Event<br/><b>Cancelled $120k ARR</b><br/><code>crm:cancel-021</code>"]:::churn
    REC["📄 Source Record<br/><b>Raw Ticket &amp; Hash</b><br/><code>support:msg-318</code><br/><i>SHA-256 Verified</i>"]:::evidence

    CUST -->|"RAISED (2026-10-04)"| COMP
    COMP -->|"TRACKED_AS"| DEFECT
    DEFECT -->|"INTRODUCED_IN"| REL
    COMP -->|"SUPPORTED_BY"| REC
    CUST -->|"EXPERIENCED (2026-11-02)"| CHURN

    click COMP "#-the-120000-arr-churn-autopsy" "Inspect Northstar case"
```

<p align="center">
  <img src="apps/web/public/hero-diorama.png" alt="TraceCase evidence graph connecting customer, complaint, product defect, cancellation event, and SHA-256 byte-integrity lock" width="620" />
  <br />
  <em>Synthetic investigation diorama: Visualizing the complete multi-hop causal chain prior to cancellation.</em>
</p>

---

## At a Glance: Traditional Post-Mortem vs. TraceCase

```mermaid
flowchart TD
    subgraph Traditional["❌ Traditional Speculative Post-Mortem (~4.5 Hours)"]
        direction TB
        T1["Zendesk Tickets"] --> T4["Copy-Pasted Notes &amp; Spreadsheets"]
        T2["Jira Tickets"] --> T4
        T3["CRM Accounts"] --> T4
        T4 --> T5["Ungrounded LLM Summary<br/><i>(Hallucinated Causation, Zero Citations, Unverified Bytes)</i>"]
    end

    subgraph TraceCaseFlow["✅ TraceCase with Relate Graph (&lt; 50 Milliseconds)"]
        direction TB
        G1["Ingested CSV / JSON"] --> G2["SHA-256 Cryptographic Lock"]
        G2 --> G3["Relate Embedded Graph Store (127.0.0.1:4000)"]
        G3 --> G4["Allowlisted Cypher Traversal ($customerId)"]
        G4 --> G5["EvidenceEnvelope<br/><i>(100% Citations · Verified Graph Path · Human Review Disposition)</i>"]
    end
```

| Evaluation Factor | ❌ Traditional Post-Mortem | ✅ TraceCase with Relate Graph |
| :--- | :--- | :--- |
| **Evidence Basis** | Speculative summaries based on disconnected notes | **Deterministic Evidence:** Every claim anchors directly to an immutable `recordId` and graph path. |
| **Query Security** | Natural-language-to-SQL/Cypher risking injection | **5 Parameterized Cypher Templates:** `$customerId` strictly bound. No free text in Cypher. |
| **Data Privacy** | Cloud uploads exposing customer PII and internal tickets | **100% Local-First:** Ingests, stores, and queries on `127.0.0.1:4000`. Zero external egress. |
| **Byte Provenance** | Copy-pasted text with no tamper check | **Cryptographic Verification:** Retained source bytes verified on demand against SHA-256 hashes. |
| **Causation Boundary** | AI confuses temporal correlation with legal blame | **Temporal Sequence Guardrails:** Enforces `occurredAt <= churn.occurredAt` with honest disclaimers. |
| **Accountability** | Automated AI decisions without human audit | **Human Review Ledger:** Findings require an operator review (`accepted`, `edited`, `rejected`) in `findings.jsonl`. |

---

## Real-World Case: The $120,000 ARR Churn Autopsy

Consider a Tier-1 customer (**Northstar Labs**, \$120,000 ARR) who cancels citing *"unresolved platform reliability"*:

```
[Customer: Northstar Labs (crm:acct-104)] 
       │
       ├──(RAISED)─────────▶ [Complaint: Export Failures (complaint-001)]
       │                              │
       │                         (TRACKED_AS)
       │                              ▼
       │                     [Defect: Parquet Timeout (tracker:ISSUE-1842)]
       │                              │
       │                       (INTRODUCED_IN)
       │                              ▼
       │                     [Release: v2.4.0 (rel:v2.4.0)]
       │
       └──(EXPERIENCED)────▶ [Churn Event: Cancelled 2026-11-02]
```

- **Manual Investigation (3–5 Hours):** Customer Success, Engineering, and Support cross-reference disparate databases, arriving at conflicting conclusions.
- **TraceCase with Relate (< 50 Milliseconds):** Relate traverses from the cancellation event back through customer complaints to open defect `ISSUE-1842` introduced in `v2.4.0`, assembling a complete evidence chain with exact source citations and SHA-256 verification.

---

## Core Capabilities

1. **Embedded Graph Database (`@relate/relate`):** High-performance embedded graph engine running natively inside the local Node.js process via Foreign Function Interface (FFI).
2. **Deterministic Query Catalog:** Maps natural language questions to reviewed Cypher templates with parameter binding, preventing Cypher injection.
3. **Interactive Graph Visualizer:** Dynamic SVG graph rendering with pan/zoom (`75%–160%`) and click-to-inspect source record provenance modals.
4. **Append-Only Evidence Ledger:** State machine (`proposed` ➔ `accepted` | `edited` | `rejected`) with reviewer notes persisted to `findings.jsonl` and `audit.jsonl`.
5. **Board-Ready Executive Reports:** Generates standalone, printable HTML post-mortem briefings with evidence-scoped ARR calculation and mandatory non-causality notices.
6. **Model Context Protocol (MCP) Server:** Standalone read-only stdio bridge enabling local AI developer agents (Claude Code, Cursor) to safely query case evidence without write access.

---

## Architecture & Graph Model

### Ingestion & Query Pipeline

```mermaid
flowchart LR
    A["CSV / JSON Ingestion"] -->|"10 MB cap, preview + fileToken"| B["SHA-256 Digest Staging"]
    B -->|"Transactional commit + raw bytes"| C["Relate Store (127.0.0.1:4000)"]
    D["Operator Question"] -->|"matchQuestionIntent"| E["5 Allowlisted Cypher Templates"]
    E -->|"Bound $customerId parameter"| C
    C -->|"Graph paths + record IDs"| F["EvidenceEnvelope Response"]
    F -->|"User review"| G["findings.jsonl & Executive HTML Export"]
    F -->|"User opt-in"| H["Grounded AI Synthesis"]
```

### Relate Graph Schema

Initialized with **7 uniqueness constraints** (`Customer.customerId`, `Complaint.complaintId`, `ProductIssue.issueId`, `ChurnEvent.churnEventId`, `SourceRecord.recordId`, `SourceFile.sourceFileId`, `Release.releaseId`, `SupportInteraction.interactionId`):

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

## Grounded AI Synthesis & Defense

TraceCase includes a defensive, graph-grounded agentic synthesis engine (`apps/local-api/src/ai-adapter.ts`) engineered for zero-trust environments:

| Defense Vector | Threat Model | Mitigation Architecture |
| :--- | :--- | :--- |
| **Dual-Layer Threat Scanning** | Direct overrides and indirect prompt injections hidden in imported customer records | Normalizes Unicode lookalikes and zero-width characters; scans across 20+ injection vectors (`<\|im_start\|>`, delimiters, eval, exfiltration webhooks). |
| **Deterministic Graph Grounding** | LLM hallucination of false complaints or invented Jira IDs | Strictly verifies that 100% of synthesized claims map to active `recordId`s in the Relate graph; ungrounded assertions are rejected. |
| **Temporal Precedence Filter** | Attributing churn to bugs introduced *after* account departure | Enforces strict sequence queries (`observedAt <= churn.occurredAt`); highlights correlation while explicitly disclaiming causation. |
| **Air-Gapped Operation** | Exposure of confidential customer conversations to cloud LLM APIs | Runs 100% on `127.0.0.1`. Outbound network transfers and external model calls are disabled by default. |

---

## Quick Start

### Prerequisites

- **Node.js** `>= 20.0.0`
- **npm** `>= 10.0.0`

### 1. Installation

```bash
git clone https://github.com/adityashinde0/TraceCase.git
cd TraceCase
npm clean-install
```

### 2. Run Local Stack

Start the API service with embedded Relate graph storage:

```bash
# Terminal 1: Fastify API on http://127.0.0.1:4000
npm run dev:api
```

Start the React web workspace:

```bash
# Terminal 2: React UI on http://127.0.0.1:5173
npm run dev:web
```

- Navigate to `http://127.0.0.1:5173/` for the landing page.
- Navigate to `http://127.0.0.1:5173/#workspace` to open the Investigation Workspace.

> **Offline Demo Mode:** Running `npm run dev` starts the UI independently. If the API is unreachable, the UI gracefully falls back to synthetic demonstration fixtures with `sha256: null` provenance warnings.

---

## Allowlisted Cypher Query Catalog

TraceCase prevents arbitrary Cypher injection by routing inquiries to 5 vetted, parameterized templates:

| Intent Identifier | Investigation Focus | Traversal Pattern |
| :--- | :--- | :--- |
| `documented_issues_before_churn` | Pre-cancellation complaints and defects | `(Customer)-[:RAISED]->(Complaint)-[:TRACKED_AS]->(ProductIssue)` with temporal filter `WHERE source.occurredAt <= churn.occurredAt` |
| `unresolved_complaint_timeline` | Chronological customer grievance history | `(Customer)-[:RAISED]->(Complaint)-[:SUPPORTED_BY]->(SourceRecord)` ordered by timestamp |
| `repeated_linked_issues` | Recurring product defects across tickets | `(Customer)-[:RAISED]->(Complaint)-[:TRACKED_AS]->(ProductIssue)` grouped by defect count |
| `release_linked_issues` | Defects traced to specific deployment releases | `(Customer)-[:RAISED]->(Complaint)-[:TRACKED_AS]->(ProductIssue)-[:INTRODUCED_IN]->(Release)` |
| `support_resolution_timeline` | Support escalation and resolution lifecycle | `(Customer)-[:HAD_INTERACTION]->(SupportInteraction)-[:ESCALATED_TO]->(ProductIssue)` |

---

## API Reference

The local service exposes 20 loopback routes under `/api/v1`:

| Group | Method & Endpoint | Description |
| :--- | :--- | :--- |
| **Health** | `GET /api/v1/health` | Service status, engine version, and uptime |
| **Cases** | `GET /api/v1/cases` | List local cases (auto-seeds synthetic demo if empty) |
| **Cases** | `POST /api/v1/cases` | Create a new isolated case store |
| **Cases** | `GET /api/v1/cases/:caseId` | Retrieve case details and ingested file manifests |
| **Cases** | `DELETE /api/v1/cases/:caseId` | Explicit deletion requiring confirmation payload |
| **Imports** | `POST /api/v1/cases/:caseId/imports/preview` | Validate CSV/JSON (`<= 10 MB`), check duplicate SHA-256 digests, issue 10-min `fileToken` |
| **Imports** | `POST /api/v1/cases/:caseId/imports/commit` | Persist raw bytes and commit graph entities transactionally |
| **Imports** | `POST /api/v1/cases/:caseId/imports/:sourceFileId/verify-digest` | Cryptographically verify retained file bytes against manifest hash |
| **Query** | `POST /api/v1/cases/:caseId/questions` | Execute allowlisted intent and return citation-backed `EvidenceEnvelope` |
| **Query** | `GET /api/v1/cases/:caseId/records/:recordId` | Retrieve raw source text and source file provenance |
| **AI** | `POST /api/v1/cases/:caseId/ai-synthesis` | Opt-in grounded AI synthesis with prompt-injection defense |
| **Review** | `POST /api/v1/cases/:caseId/findings/:findingId/review` | Persist human disposition (`accepted`, `edited`, `rejected`) + notes |
| **Review** | `GET /api/v1/cases/:caseId/findings` | Read persisted findings from `findings.jsonl` |
| **Export** | `GET /api/v1/cases/:caseId/export` | Download `CaseExportEnvelope` JSON with audit signatures |
| **Export** | `GET /api/v1/cases/:caseId/export-rl` | Export standalone portable Relate `.rl` database archive |
| **Ops** | `POST /api/v1/cases/:caseId/backup` | Create verified directory-store backup with read-only validation |
| **Ops** | `GET /api/v1/cases/:caseId/backups` | List case backups with timestamps and entity counts |
| **Ops** | `POST /api/v1/cases/:caseId/restore` | Snapshot current state to `recovery/` and restore from backup |

---

## Developer Reference

### Monorepo Structure

```text
TraceCase/
├── apps/
│   ├── local-api/          # Fastify v5 service, CaseManager, Importer, AiAdapter
│   └── web/                # React 18, Vite 6, RelateGraph SVG visualizer
├── packages/
│   ├── contracts/          # Shared TypeScript interfaces & DTO envelopes
│   └── graph/              # Embedded Relate wrapper, schema, demo seed, Cypher intents
├── data/
│   └── cases/case-alpha-seed/ # Inspectable synthetic seed store
├── fixtures/               # Sample synthetic support tickets (CSV, JSON)
└── docs/                   # Architectural specs, QA rubric, and operations runbook
```

### Verification & Testing

```bash
npm run typecheck   # Typecheck all 4 workspaces (tsc --noEmit)
npm run lint        # Lint across all packages
npm test            # Execute 23 automated tests across graph, api, and web
npm run build       # Production build across all packages
```

All 23 unit, integration, and regression tests run offline without external dependencies.

---

## Technical & Data Boundaries

- **Causation Disclaimer:** Graph relationships reflect documented chronological associations across imported records; they do not constitute proof of legal or commercial causation.
- **SHA-256 Scope:** Verifies that retained file bytes on disk match the bytes received during ingestion; it does not verify source authenticity prior to ingestion.
- **Single-Writer Concurrency:** Relate manages single-writer file locking per directory store. Concurrent write attempts return HTTP `423 STORE_LOCKED` to prevent database corruption.
- **Synthetic Data:** All bundled sample records (`Northstar Labs`, `crm:acct-104`, `tracker:ISSUE-1842`) are strictly synthetic.

---

## Documentation

| Guide | Description |
| :--- | :--- |
| [Architecture](docs/ARCHITECTURE.md) | System boundaries, IPC protocols, and architectural decisions |
| [Data Model](docs/DATA_MODEL.md) | Node constraints, edge topologies, and envelope definitions |
| [Security & Privacy](docs/SECURITY_PRIVACY.md) | Threat modeling, injection vectors, and trust boundaries |
| [Quality Assurance](docs/QUALITY_ASSURANCE.md) | Test catalog, groundedness rubric, and verification standards |
| [Operations](docs/OPERATIONS.md) | Case backup, recovery procedures, and store maintenance |
| [Strategic Assessment](docs/assessments/TRACECASE_NEO4J_STRATEGIC_ASSESSMENT.md) | Deep technical assessment and engineering roadmap |

---

## License

TraceCase is open-source software licensed under the [Apache License, Version 2.0](LICENSE).  
Copyright 2026 TraceCase Contributors.
