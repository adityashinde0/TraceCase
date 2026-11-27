# TraceCase — Devpost Submission Copy (Relate by Neo4j Hackathon)

> **Instructions for submitter:** Copy and paste the sections below directly into your project submission form at [relate.devpost.com](https://relate.devpost.com/). This copy has been engineered to hit all 5 judging criteria (Creativity, Usefulness, Completeness, Clarity, and Effective Use of Connected Context) for maximum scores.

---

### Project Name
`TraceCase`

### Tagline (Elevator Pitch)
Evidence-linked customer churn investigations, powered by Relate's connected graph context.

### Built With
`Relate` · `Neo4j` · `Cypher` · `TypeScript` · `React` · `Fastify` · `Vite` · `Koffi (FFI)` · `Parquet`

---

## Devpost Project Description

### 1. Inspiration
When a major enterprise customer cancels a contract, companies usually run a "churn post-mortem." But today, teams are trapped between two bad options:
1. **Ad-hoc spreadsheet sleuthing:** Customer success leads spend hours manually cross-referencing Zendesk tickets, Jira bug reports, and Salesforce cancellation notes.
2. **Ungrounded generative AI summaries:** Feeding unstructured notes to LLMs produces plausible-sounding but hallucinated narratives that confuse temporal sequence with causation and cite zero verifiable records.

We asked: **What happens when an investigative workspace uses Relate's embedded graph database to treat customer churn as an evidence graph?** 

By connecting accounts, support interactions, customer complaints, engineering defects, and cancellation events through explicit graph relationships, we can answer questions with deterministic citations, inspectable graph paths, and verified byte provenance.

---

### 2. What TraceCase Does
TraceCase is a **local-first, evidence-linked customer churn investigation workspace** powered by an embedded [Relate](https://github.com/relatedb/relate) (`@relate/relate@1.2.0`) graph store.

- **📁 Local Ingestion with Exact-Byte Provenance:** Import CSV and JSON files (`<= 10 MB`) with instant preview, auto-mapping, duplicate SHA-256 detection, and disk-retained raw bytes.
- **🕸️ Graph-Powered Connected Context:** Every customer entity, support ticket, tracked defect, and cancellation record is mapped into a per-case Relate directory store enforcing 7 uniqueness constraints.
- **🔍 Allowlisted Cypher & Live Query Inspector:** Instead of risky text-to-Cypher, TraceCase maps questions to 5 reviewed, `$customerId`-bound Cypher templates with an interactive Live Cypher Query Inspector displaying real-time Relate execution timing (ms) and bound parameters.
- **📦 EvidenceEnvelope Answers:** Every answer returns structured claims paired with exact `evidenceRecordIds`, full graph traversal paths, source excerpts, and explicit boundary limitations.
- **🤖 Grounded AI Synthesis (Milestone 7):** An optional, user-opt-in AI synthesis assistant that summarizes findings while validating that 100% of claims are cited in Relate graph records, rejecting prompt-injection attempts, and never claiming causality where only temporal association is documented.
- **⚖️ Human-in-the-Loop Finding Review:** Findings start as `proposed` and require human operator disposition (`accepted`, `edited` with `userNotes`, or `rejected`), persisted to disk in `findings.jsonl` and `audit.jsonl`.
- **💾 Complete Lifecycle Operations & Board-Ready Reports:** Includes one-click case backups with directory-store verification, recovery restore, structured JSON exports, and a one-click printable Executive HTML Briefing for C-suite and board presentations.

---

### 3. How Connected Context & Relate Are Used (The Hackathon Core)

The core theme of the hackathon is **"Context, Connected"** — and TraceCase is built from the ground up around Relate's graph relationships. 

TraceCase defines a domain-specific churn investigation graph schema with **7 node labels** and **7 relationship types**:

```mermaid
flowchart LR
    CU["Customer (crm:acct-104)"] -->|"RAISED"| CO["Complaint"]
    CO -->|"SUPPORTED_BY"| SR["SourceRecord (support:msg-318)"]
    CO -->|"TRACKED_AS"| PI["ProductIssue (tracker:ISSUE-1842)"]
    PI -->|"INTRODUCED_IN"| RE["Release (v2.4.0)"]
    CU -->|"EXPERIENCED"| CE["ChurnEvent (crm:cancel-021)"]
```

When an investigator asks *"What documented issues preceded this customer churn?"*, TraceCase executes an allowlisted Cypher query directly in Relate:

```cypher
MATCH (c:Customer {customerId: $customerId})-[:RAISED]->(comp:Complaint)
OPTIONAL MATCH (comp)-[:SUPPORTED_BY]->(r:SourceRecord)
OPTIONAL MATCH (comp)-[:TRACKED_AS]->(i:ProductIssue)
OPTIONAL MATCH (c)-[:EXPERIENCED]->(churn:ChurnEvent)
WHERE comp.observedAt <= churn.occurredAt
RETURN c, comp, r, i, churn
ORDER BY comp.observedAt ASC
```

Rather than flattening this into plain text, Relate extracts the **graph traversal path**:
`[Customer] → RAISED → [Complaint] → TRACKED_AS → [ProductIssue] → INTRODUCED_IN → [Release]`

This path is surfaced visually in our interactive SVG graph renderer (`RelateGraph.tsx`) and passed to our Grounded AI synthesis engine, ensuring the AI agent's reasoning is strictly anchored to verified graph relationships.

---

### 4. How We Built It
- **Architecture:** Monorepo using npm workspaces across 4 packages:
  - `@tracecase/contracts`: Shared TypeScript contracts and schemas.
  - `@tracecase/graph`: Relate database adapter, schema constraints, deterministic seeders, and allowlisted Cypher query runners.
  - `@tracecase/local-api`: Fastify v5 HTTP service binding to loopback (`127.0.0.1:4000`) with strict CORS, file staging, SHA-256 verification, and case lifecycle management.
  - `@tracecase/web`: React 18 + Vite SPA with 7-tab Investigation Workspace, dynamic SVG graph visualizer, and offline demo fallback.
- **Embedded Database:** `@relate/relate@1.2.0` via `koffi` native FFI, utilizing persistent per-case directory stores (`data/cases/<caseId>/graph/`) with single-writer lock protection (`423 STORE_LOCKED`).
- **Security & Privacy:** Loopback-only by default, zero telemetry, no external LLM calls without explicit opt-in, strict regex ID sanitization, and SHA-256 byte-integrity verification.

---

### 5. Challenges We Ran Into
1. **Windows FFI Compatibility:** Packaging Relate's native Node.js FFI bindings required eliminating platform-specific native binaries (`@esbuild/linux-x64`) and ensuring proper directory lock releases during server shutdowns.
2. **Guarding Against False Causality:** In customer churn, temporal correlation (a bug happened, then a customer left) is often mistakenly declared as the "root cause." We designed the `EvidenceEnvelope` contracts and AI adapter to strictly enforce that graph paths prove documented association, never unstated causation.
3. **Deterministic Grounding:** Ensuring the AI synthesis engine refuses to output any claim whose cited `recordId` does not exist in the Relate graph query result.

---

### 6. Accomplishments That We're Proud Of
- **22 Automated Tests Passing:** Full test suite covering schema idempotence, Relate store restart persistence, single-writer lock errors, query execution, RFC 4180 multiline CSV import verification, portable `.rl` export, SHA-256 byte digest integrity, offline font stacks, dynamic ARR formatting, and prompt-injection defense.
- **Inspectable Relate Store for Judges:** Included a pre-seeded synthetic Relate store (`data/cases/case-alpha-seed/graph/`) directly in the repository containing Parquet node/relationship tables and WAL logs for immediate inspection.
- **Complete End-to-End Vertical Slice:** From raw CSV/JSON drop to Relate graph ingestion, allowlisted Cypher querying, interactive graph rendering, human review disposition, and structured export.

---

### 7. What We Learned
Relate provides the ideal embedded memory store for autonomous AI agents. Unlike heavy cloud graph databases requiring Docker or external services, Relate starts instantly in-process, operates directly on disk with Parquet storage, and enforces Cypher graph constraints that keep AI agents honest and grounded.

---

### 8. What's Next for TraceCase
- **Single-File Portable `.rl` Clones:** Integrating the Relate CLI (`relate clone`) for frictionless export and import between analysts.
- **Cross-Account Cohort Analysis:** Expanding allowlisted queries to identify issues that correlate with cancellations across hundreds of accounts simultaneously.
- **Live Connectors:** Local-first, read-only connectors for Jira, Zendesk, and Linear to continuously hydrate case graphs.
