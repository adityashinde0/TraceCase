# TraceCase

**Evidence-linked customer churn investigations, powered by connected context.**

TraceCase is a local-first investigation workspace that helps customer-success, support, and product operators review documented factors associated with a customer churn event. It connects complaints, support records, product issues, and account cancellation events inside an embedded [Relate](https://github.com/relatedb/relate) (`@relate/relate@1.2.0`) graph database, surfaces exact graph paths and source citations, and separates explicitly stated churn reasons from temporal associations.

> **Status (v0.1):** Local-first TypeScript monorepo implemented across four workspace packages (`@tracecase/contracts`, `@tracecase/graph`, `@tracecase/local-api`, `@tracecase/web`). Core case management, deterministic CSV/JSON import with SHA-256 byte-integrity digests, 5 allowlisted parameterized Cypher intents, persisted finding review (`findings.jsonl`), JSON report export, verified directory-store backup/restore, and the dual-mode React UI are implemented. Portable `.rl` CLI cloning, automated schema migrations, PDF/HTML exports, and interactive column-mapping UI remain planned.

---

## Key Capabilities (v0.1)

- **Embedded Relate Graph Storage:** Runs `@relate/relate@1.2.0` inside the local Node.js API service (`127.0.0.1:4000`) with a persistent directory store per case, single-writer lock detection (`423 STORE_LOCKED`), and `koffi` native FFI cleanup on shutdown.
- **Allowlisted Parameterized Cypher Intents:** Natural-language questions map deterministically via keyword scoring to **5 allowlisted Cypher templates** (`documented_issues_before_churn`, `unresolved_complaint_timeline`, `repeated_linked_issues`, `release_linked_issues`, `support_resolution_timeline`) with bound `$customerId` parameters. Arbitrary or model-generated Cypher is never executed.
- **Exact-Byte SHA-256 Provenance:** Imported CSV and JSON files are size-capped (10 MB), previewed via short-lived `fileToken` staging (10-minute TTL), retained on disk, and hashed with SHA-256 so stored bytes can be re-verified against ingestion records.
- **Human-in-the-Loop Finding Review:** Every generated `EvidenceEnvelope` starts as `proposed` and can be reviewed as `accepted`, `edited` (with `userNotes`), or `rejected`, with actions persisted to `findings.jsonl` and `audit.jsonl`.
- **No Cloud LLM Calls by Default:** Core workflows require zero API keys or external model calls. An optional library-level `AiAdapter` (`apps/local-api/src/ai-adapter.ts`) is disabled by default (`AI_ADAPTER_ENABLED=true` opt-in) and is not exposed via HTTP or UI in v0.1.

---

## Product Experience & UI (`apps/web`)

The React 18 + Vite 6 frontend (`http://127.0.0.1:5173`, proxying `/api` to `http://127.0.0.1:4000`) provides a dual-mode interface:

1. **Overview & Interactive Sandbox (`LandingPage.tsx`):** Default entry view featuring a product walkthrough, interactive hotspot diorama, 3-tab sample query preview, architecture/use-case overview, and one-click launch into the workspace.
2. **Investigation Workspace (`App.tsx`, accessible directly via `#workspace` or `?view=workspace`):**
   - **7 Navigation Tabs:** `Overview` (Investigation), `Evidence` (Evidence Cards), `Timeline`, `Findings`, `Sources` (Ingest & Provenance), `Exports` (Audit Reports), and `Operations` (Store Operations).
   - **Dynamic SVG Graph (`components/RelateGraph.tsx`):** Renders `Customer`, `Complaint`, `ProductIssue`, and `ChurnEvent` nodes and edges (`RAISED`, `TRACKED AS`, `EXPERIENCED`) directly from `EvidenceEnvelope` paths and records, with zoom controls (`75%–160%`) and click-to-inspect source citation modals.
   - **Case & Provenance Workflows:** Case switcher, `+ New Case`, `Load Demo` (Northstar Labs synthetic fixture), CSV/JSON import preview & commit modal, SHA-256 digest re-verification, finding review notes modal, JSON `CaseExportEnvelope` export modal, backup/restore controls, and `DELETE <caseId>` confirmation modal.
   - **Graceful Offline Demo Fallback (`demoData.ts`):** When the local API service is offline, the Vite proxy returns HTTP 503 and the workspace switches to `Demo Mode (API Offline)` using synthetic Northstar Labs data with `sha256: null` so offline mode never fabricates byte digests.

---

## Repository Structure

```text
TraceCase/
├── AGENTS.md                        # Persistent workspace rules and claim boundaries
├── LICENSE                          # Apache License, Version 2.0
├── README.md                        # Project overview and quick start
├── package.json                     # Workspace scripts, engines, and shared devDependencies
├── package-lock.json                # Locked dependency tree
├── tsconfig.base.json               # Shared strict TypeScript configuration
├── eslint.config.mjs                # Root ESLint configuration
├── .prettierrc                      # Formatting configuration
├── apps/
│   ├── local-api/                   # @tracecase/local-api — Fastify v5 loopback service
│   │   ├── src/                     # server.ts, case-manager.ts, importer.ts, ai-adapter.ts
│   │   └── test/                    # server.test.ts, ai-adapter.test.ts
│   └── web/                         # @tracecase/web — React 18 + Vite 6 dual-mode UI
│       ├── public/                  # Static UI artwork & SVG logo
│       └── src/                     # App.tsx, LandingPage.tsx, demoData.ts, components/RelateGraph.tsx
├── packages/
│   ├── contracts/                   # @tracecase/contracts — Shared TypeScript interfaces & DTOs
│   └── graph/                       # @tracecase/graph — Relate wrapper, schema, demo seed, 5 intents
│       ├── src/                     # relate-store.ts, schema.ts, demo-seed.ts, queries.ts
│       └── test/                    # relate-spike.test.ts, relate-schema-demo.test.ts
├── fixtures/                        # Synthetic sample import files (CSV & JSON)
│   ├── sample_support_tickets.csv
│   └── sample_support_tickets.json
└── docs/                            # Contributor & developer documentation
```

---

## Quick Start & Local Development

### Prerequisites

- **Node.js:** `>= 20.0.0` (configured in `package.json`; verified on Node `v24.x`)
- **npm:** `>= 10.0.0` (`packageManager`: `npm@11.19.0`)

### 1. Install Dependencies

Install reproducibly from the committed lockfile:

```bash
npm clean-install
```

> **Cross-platform / Windows note:** `@esbuild/linux-x64` was removed from root `devDependencies` in `package.json` for cross-platform and Windows compatibility, while `@rollup/wasm-node` is retained for Rollup bundling without native binary mismatches and `@relate/relate@1.2.0` resolves platform-specific native packages via `optionalDependencies` in `package-lock.json`.

### 2. Start the Local Services

Start the local Fastify API service (bound to `127.0.0.1:4000`, auto-seeding `case-alpha` on first `GET /api/v1/cases` if empty):

```bash
npm run dev:api
```

In a separate terminal, start the React web UI (served on `http://127.0.0.1:5173`, proxying `/api` to `127.0.0.1:4000`):

```bash
npm run dev:web
```

> `npm run dev` is a root alias for `npm run dev:web`. You can also start the web UI alone to explore the Landing Page and `Demo Mode (API Offline)` fallback, or jump straight to the workspace at `http://127.0.0.1:5173/#workspace`.

### 3. Try Sample Imports

With both services running, open **Ingest & Provenance (`Sources`)** in the workspace and paste the contents of either synthetic fixture:

- `fixtures/sample_support_tickets.csv`
- `fixtures/sample_support_tickets.json`

TraceCase previews detected fields and SHA-256 duplicate warnings before writing records inside a Relate transaction.

### 4. Build, Typecheck, Lint & Test

```bash
npm run build
npm run typecheck
npm run lint
npm test
```

> Automated tests (`npm test`) run the Node test suites in `@tracecase/graph` (`test/relate-spike.test.ts`, `test/relate-schema-demo.test.ts`) and `@tracecase/local-api` (`test/server.test.ts`, `test/ai-adapter.test.ts`). `@tracecase/web` does not currently include an automated test script.

---

## Product Principles & Honest Scope

1. **Evidence before explanation:** Answers cite `SourceRecord` IDs and graph paths returned by Relate. Missing evidence is reported explicitly.
2. **Temporal association is not causation:** Graph paths show timing and reviewed links; they do not establish causation unless an imported record explicitly states a reason.
3. **Human judgment stays in control:** Findings are generated as `proposed` and require human review (`accepted`, `edited`, or `rejected`).
4. **Honest SHA-256 provenance:** SHA-256 compares retained bytes against bytes hashed at ingestion. It does not prove source authenticity, trusted timestamps, tamper-proof custody, or legal admissibility.
5. **Single-machine embedded store:** `@relate/relate` uses one writer per directory store with no clustering. TraceCase is an evidence organization tool—not a forensic custody system, autonomous decision engine, or multi-tenant SaaS.

---

## Documentation Index

For contributors and developers working in this repository:

1. [Workspace rules](AGENTS.md) — persistent scope, safety, and claim boundaries for agents and contributors.
2. [Product requirements](docs/PRODUCT_REQUIREMENTS.md) — users, workflows, functional requirements (`FR-1`–`FR-8`), and v0.1 vs. deferred scope.
3. [Architecture](docs/ARCHITECTURE.md) — monorepo layout, component responsibilities, persistence layout, `/api/v1` endpoints, and ADRs.
4. [Data model](docs/DATA_MODEL.md) — Relate schema constraints, node labels, relationships, synthetic seed, and `EvidenceEnvelope` contract.
5. [Security and privacy](docs/SECURITY_PRIVACY.md) — trust boundaries, implemented v0.1 controls, open gaps, and pilot readiness gates.
6. [Implementation plan](docs/IMPLEMENTATION_PLAN.md) — milestone status (`0–8`), quality gates, and optional hackathon checklist.
7. [Quality assurance](docs/QUALITY_ASSURANCE.md) — test suites, groundedness evaluation, and unautomated verification targets.
8. [Operations](docs/OPERATIONS.md) — case storage, directory-store backup/restore, store locks, audit rotation, and deletion.
9. [Verified resources](docs/RESOURCES.md) — pinned dependency/platform notes, official Relate references, and prohibited claims.

---

## License

TraceCase is licensed under the **Apache License, Version 2.0** — see [`LICENSE`](LICENSE) (`Copyright 2026 TraceCase Contributors`).

`@relate/relate` is also licensed under Apache-2.0. Review third-party package, dataset, and asset licenses before redistributing derived bundles.
