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
  </p>

  <p>
    <a href="#quick-start">Quick Start</a> ·
    <a href="#how-it-works">How It Works</a> ·
    <a href="#key-features">Key Features</a> ·
    <a href="#architecture--packages">Architecture</a> ·
    <a href="#documentation">Documentation</a> ·
    <a href="#license">License</a>
  </p>
</div>

---

TraceCase is a local-first investigation workspace that helps customer-success, support, and product teams review documented factors surrounding customer churn. It links support transcripts, customer complaints, product issues, and cancellation events inside an embedded [Relate](https://github.com/relatedb/relate) graph store—surfacing verifiable source records and graph paths while keeping temporal association distinct from stated causation.

## How It Works

```mermaid
flowchart LR
    A["CSV / JSON Sources"] -->|"10 MB cap + preview"| B["SHA-256 Digest & Staging"]
    B -->|"Confirmed import"| C["Relate Graph Store<br/>(127.0.0.1:4000)"]
    D["Operator Question"] -->|"Deterministic matcher"| E["5 Allowlisted Cypher Intents"]
    E -->|"Bound $customerId"| C
    C -->|"Records + paths"| F["EvidenceEnvelope &<br/>Human Review"]
    F -->|"accepted / edited / rejected"| G["JSON Export &<br/>Audit Log"]
```

## Key Features

- **Embedded Relate Graph Storage:** Runs `@relate/relate@1.2.0` inside a loopback-only Fastify API (`127.0.0.1:4000`) with one persistent directory store per case and explicit writer-lock protection (`423 STORE_LOCKED`).
- **Allowlisted Parameterized Cypher:** Maps questions to five reviewed, parameter-bound Cypher intents—never concatenating user input or executing model-generated Cypher.
- **Exact-Byte SHA-256 Provenance:** Stages CSV/JSON imports with short-lived `fileToken` previews, hashes raw bytes on commit, and lets operators re-verify retained files against ingestion digests.
- **Human-in-the-Loop Review:** Findings start as `proposed` and require operator disposition (`accepted`, `edited` with reviewer notes, or `rejected`), persisted to `findings.jsonl` and `audit.jsonl`.
- **Dual-Mode React Workspace:** Includes an interactive product landing view ([`LandingPage.tsx`](apps/web/src/LandingPage.tsx)), a 7-tab workspace ([`App.tsx`](apps/web/src/App.tsx)), a dynamic SVG path visualizer ([`RelateGraph.tsx`](apps/web/src/components/RelateGraph.tsx)), and an offline synthetic demo fallback ([`demoData.ts`](apps/web/src/demoData.ts)) that never fabricates SHA-256 hashes.
- **Local by Default:** Requires no API keys, telemetry, or external LLM calls. An optional `AiAdapter` ([`ai-adapter.ts`](apps/local-api/src/ai-adapter.ts)) is disabled by default (`AI_ADAPTER_ENABLED=true`) and not exposed in the v0.1 UI or HTTP routes.

---

## Quick Start

### Prerequisites

- **Node.js** `>= 20.0.0`
- **npm** `>= 10.0.0` (cross-platform lockfile compatible with Windows, macOS, and Linux)

### 1. Clone and Install

```bash
git clone https://github.com/adityashinde0/TraceCase.git
cd TraceCase
npm clean-install
```

### 2. Start the Local Services

Start the loopback API service (`http://127.0.0.1:4000`, which seeds the synthetic `case-alpha` demo on first load):

```bash
npm run dev:api
```

In a second terminal, start the React web UI (`http://127.0.0.1:5173`):

```bash
npm run dev:web
```

> **Tip:** Open `http://127.0.0.1:5173/#workspace` to jump straight into the Investigation Workspace. You can also run `npm run dev` (alias for `npm run dev:web`) standalone to explore `Demo Mode (API Offline)` with synthetic Northstar Labs data.

### 3. Try Sample Imports

With both services running, open **Ingest & Provenance (`Sources`)** or click **Import Evidence** in the top bar and paste the contents of either synthetic fixture:

- [`fixtures/sample_support_tickets.csv`](fixtures/sample_support_tickets.csv)
- [`fixtures/sample_support_tickets.json`](fixtures/sample_support_tickets.json)

### 4. Verify Build, Lint & Tests

```bash
npm run build
npm run typecheck
npm run lint
npm test
```

> **Test coverage:** `npm test` runs the automated Node test suites in `@tracecase/graph` (`12` tests) and `@tracecase/local-api` (`4` tests). `@tracecase/web` does not currently include an automated UI test suite.

---

## Supported Investigation Intents

| Intent | Question Focus | Key Graph Entities |
| :--- | :--- | :--- |
| `documented_issues_before_churn` | Complaints & issues preceding cancellation | `Customer`, `Complaint`, `ProductIssue`, `ChurnEvent` |
| `unresolved_complaint_timeline` | Chronological customer complaint history | `Customer`, `Complaint`, `SourceRecord`, `ProductIssue` |
| `repeated_linked_issues` | Product defects linked across complaints | `ProductIssue`, `Complaint`, `SourceRecord` |
| `release_linked_issues` | Issues traced to software releases | `Complaint`, `ProductIssue`, `Release` |
| `support_resolution_timeline` | Support interactions & escalation status | `Customer`, `SupportInteraction`, `ProductIssue` |

---

## Architecture & Packages

| Workspace | Role | Key Modules |
| :--- | :--- | :--- |
| `@tracecase/web` | React 18 + Vite 6 dual-mode UI (`127.0.0.1:5173`) | [`App.tsx`](apps/web/src/App.tsx), [`LandingPage.tsx`](apps/web/src/LandingPage.tsx), [`RelateGraph.tsx`](apps/web/src/components/RelateGraph.tsx), [`demoData.ts`](apps/web/src/demoData.ts) |
| `@tracecase/local-api` | Fastify v5 loopback service (`127.0.0.1:4000`) | [`server.ts`](apps/local-api/src/server.ts), [`case-manager.ts`](apps/local-api/src/case-manager.ts), [`importer.ts`](apps/local-api/src/importer.ts), [`ai-adapter.ts`](apps/local-api/src/ai-adapter.ts) |
| `@tracecase/graph` | Relate wrapper, schema constraints, seed & queries | [`relate-store.ts`](packages/graph/src/relate-store.ts), [`schema.ts`](packages/graph/src/schema.ts), [`demo-seed.ts`](packages/graph/src/demo-seed.ts), [`queries.ts`](packages/graph/src/queries.ts) |
| `@tracecase/contracts` | Shared TypeScript interfaces and DTOs | [`index.ts`](packages/contracts/src/index.ts) |

<details>
<summary>Full repository tree</summary>

```text
TraceCase/
├── AGENTS.md                        # Workspace rules and claim boundaries
├── LICENSE                          # Apache License, Version 2.0
├── README.md                        # Project overview and quick start
├── package.json                     # Workspace scripts and shared devDependencies
├── package-lock.json                # Locked dependency tree
├── tsconfig.base.json               # Shared strict TypeScript config
├── eslint.config.mjs                # Root ESLint config
├── .prettierrc                      # Code formatting config
├── apps/
│   ├── local-api/                   # Fastify v5 local service & tests
│   └── web/                         # React 18 + Vite 6 application
├── packages/
│   ├── contracts/                   # Shared TypeScript contracts
│   └── graph/                       # Relate store adapter, schema, queries & tests
├── fixtures/                        # Synthetic CSV & JSON import samples
└── docs/                            # Technical, product, security & ops docs
```

</details>

---

## Scope & Honest Boundaries

- **Association vs. causation:** Graph paths and timelines show documented sequence and reviewed links; they do not establish causality unless explicitly stated in an imported record.
- **Provenance scope:** SHA-256 digests verify whether retained bytes match the bytes hashed at ingestion; they do not prove source authenticity, trusted timestamps, tamper-proof custody, or legal admissibility.
- **Single-machine v0.1 architecture:** `@relate/relate` uses a single writer per directory store with no clustering.
- **Planned (post-v0.1):** Portable single-file `.rl` export/import via Relate CLI, HTML/PDF report formatting, interactive CSV/JSON field mapping, automated schema migrations, and multi-user authentication/tenant isolation.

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
