# TraceCase

**Evidence-linked customer churn investigations, powered by connected context.**

TraceCase is a local-first investigation workspace that helps an operator review documented factors associated with a customer churn event by connecting complaints, support conversations, product issues, releases, and account events in a Relate graph. Every generated explanation must link back to source records and show the relationship path used to reach it. It distinguishes an explicitly stated reason from a timeline or association; the graph alone does not establish causation.

> **Status:** Implemented & Verified. Milestones 0 through 8 are implemented, typechecked, linted, and covered by automated test suites. The application runs local-first with embedded Relate graph storage, loopback API service, allowlisted Cypher queries, exact-byte SHA-256 ingestion provenance, and React UI.

## Start the project in Antigravity

1. Copy the entire `TraceCase` folder to the location where you want to build the application.
2. Open that copied folder as the Antigravity workspace (the folder containing this file and `AGENTS.md`).
3. Start with the workspace instructions in [`AGENTS.md`](AGENTS.md), then use the first prompt in [`docs/ANTIGRAVITY_GUIDE.md`](docs/ANTIGRAVITY_GUIDE.md).
4. Ask Antigravity to begin with Milestone 0 and the Relate integration spike in [`docs/IMPLEMENTATION_PLAN.md`](docs/IMPLEMENTATION_PLAN.md). Ask it to verify current official APIs and to report the proposed structure before building the first vertical slice.

Antigravity automatically discovers a workspace-root `AGENTS.md` as a persistent rule file. Its active instructions and file discovery can vary by workspace setup, so confirm Antigravity has opened the copied folder as the project workspace. [Official Antigravity rules documentation](https://antigravity.google/docs/rules/)

## Product principles

1. **Evidence before explanation.** An answer must be supported by retrievable source records and graph paths. If evidence is missing or contradictory, say so.
2. **Local by default.** The first release processes data on the user's machine. No source text is sent to a hosted model or third party by default.
3. **Human judgment stays in control.** TraceCase proposes findings. A person reviews, edits, accepts, or rejects them.
4. **Useful scope over broad claims.** The first release handles one case type—customer churn analysis—and a small, explicit set of import formats.
5. **Honest provenance.** Hashes detect whether a file matches the bytes that were hashed at ingestion. They do not prove who created it, when it was created, or that it is legally admissible.

## Start here

Read the documents in this order:

1. [Workspace rules](AGENTS.md) — persistent scope, safety, and technical constraints for the coding agent.
2. [Product requirements](docs/PRODUCT_REQUIREMENTS.md) — users, workflows, scope, and acceptance criteria.
3. [Architecture](docs/ARCHITECTURE.md) — proposed stack, components, data flow, and deployment boundaries.
4. [Data model](docs/DATA_MODEL.md) — graph entities, relationships, identity rules, and Cypher query patterns.
5. [Security and privacy](docs/SECURITY_PRIVACY.md) — data handling rules, threat model, and security requirements.
6. [Implementation plan](docs/IMPLEMENTATION_PLAN.md) — phased delivery and definition of done.
7. [Antigravity guide](docs/ANTIGRAVITY_GUIDE.md) — prompts and workflow for implementation.
8. [Quality assurance](docs/QUALITY_ASSURANCE.md) — verification layers and evidence-answer evaluation.
9. [Operations](docs/OPERATIONS.md) — case storage, backup/restore, upgrades, and deployment gates.
10. [Verified resources](docs/RESOURCES.md) — official Relate, Antigravity, and hackathon references checked on 2026-11-20.

## Proposed first release

The first release is a single-user local application with:

- A synthetic demo case that works without credentials or network access after installation.
- A local TypeScript service using Relate's Node.js client and a persistent directory store for each active case, with an explicit `.rl` graph export/backup workflow.
- A web interface for asking a small set of supported churn questions, inspecting the evidence path, reviewing source records, and exporting a clearly labeled report.
- A deterministic, allowlisted query layer. Natural-language questions are mapped to supported query intents; arbitrary model-generated Cypher is not executed.
- No cloud LLM calls in the default configuration.

See the architecture document for decisions and known constraints. Relate is an embedded, single-machine database with one writer per store and no cluster. The proposed design does not claim horizontally scalable shared-database operation. Any future organization-wide deployment must add and validate authentication, authorization, tenant isolation, encryption, backups, monitoring, and operational controls around Relate.

## Working locally

### Verified Prerequisites
- **Node.js**: `>= 20.0.0` (Verified on `v24.21.0`)
- **npm**: `>= 10.0.0` (Verified on `11.19.0`)

### Installation & Verification
Install dependencies reproducibly using the committed lockfile:
```bash
npm clean-install
```

### Build & Typecheck
```bash
npm run build
npm run typecheck
npm run lint
```

### Run Tests
```bash
npm test
```

### Start Development Services
Start the local API service (bound strictly to `127.0.0.1:4000`):
```bash
npm run dev:api
```

In a separate terminal, start the local React web UI (runs on `http://127.0.0.1:5173` with proxy to the API):
```bash
npm run dev:web
```

## Scope and claims

TraceCase is an evidence organization and decision-support tool. It is not a forensic acquisition tool, legal evidence certification service, or autonomous customer-management agent. Do not use it to make automated adverse decisions about people. Do not claim legal admissibility, tamper-proof custody, calibrated confidence, or complete privacy without implementing and validating the corresponding controls.

For a hackathon submission, use only synthetic data, begin eligible work within the contest period, and follow the current [official rules](https://relate.devpost.com/rules). The public repository must have the `relate` GitHub topic and the submission must explain how Relate is used.

## License and ownership

Choose and add a project license before publishing the implementation. Relate is Apache-2.0; that does not automatically determine the license for TraceCase or its assets. Review third-party dataset, model, package, and asset licenses before redistributing them.
