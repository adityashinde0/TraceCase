# Implementation Plan: TraceCase

**Status:** Milestones 0 through 8 Implemented and Verified  
**Last reviewed:** 2026-11-22

## Delivery approach

Build and verify a thin, complete vertical slice before adding broad imports, AI, or enterprise deployment features. Each milestone should leave the app in a runnable state and update the README with verified commands. Do not invent completed work in docs or demos.

## Milestone 0 — Repository and engineering baseline [VERIFIED]

### Work

- Create the TypeScript monorepo structure with `@tracecase/contracts`, `@tracecase/graph`, `@tracecase/local-api`, and `@tracecase/web`.
- Pin supported Node and package-manager versions; commit a lockfile.
- Add formatting, linting, type checking, and documented local development commands.
- Add `.gitignore` entries for local case data, source imports, secrets, logs, build output, and temporary exports.

### Done when

- A clean checkout installs reproducibly from the lockfile.
- The app and API start locally with no external credentials.
- No private case data or secrets are in the repository.

## Milestone 1 — Relate integration spike [VERIFIED]

### Work

- Pin an explicit Relate version (`1.2.0`) and install `@relate/relate`.
- Open a temporary directory store from the Node service, create a small graph, query it, checkpoint it, restart the process, and query again.
- Verify `CREATE`, `MATCH`, bound parameters, result graph extraction, transaction behavior, and store locking on the selected platform.
- Record known Cypher compatibility constraints and package platform support.

### Done when

- The integration spike is an automated repeatable script (`packages/graph/test/relate-spike.test.ts`).
- Persistence across process restart is demonstrated.
- The active case store is a directory store; `.rl` is a portable graph export/backup.
- Failure cases (missing store, locked store, malformed query) produce usable errors.

## Milestone 2 — Synthetic demo and graph schema [VERIFIED]

### Work

- Implement schema constraints and deterministic fictional demo seed data from [Data Model](DATA_MODEL.md).
- Add schema version metadata (`schemaVersion = 1`) and stable application IDs.
- Add seed idempotence and clean reset capabilities.
- Create allowlisted Cypher queries for `documented_issues_before_churn`, `unresolved_complaint_timeline`, `repeated_linked_issues`, and no-evidence handling.

### Done when

- The same synthetic seed creates the same logical case on each run (`packages/graph/test/relate-schema-demo.test.ts`).
- The graph can be inspected using Relate and provided queries.
- The demo contains zero real personal or company information (uses synthetic Northstar Labs).

## Milestone 3 — Case lifecycle and local service [VERIFIED]

### Work

- Implement create/list/open/delete case operations in `CaseManager`.
- Add loopback-only service startup (`127.0.0.1:4000`), origin checks, request validation, structured error responses, and safe path handling.
- Add locked-store detection (`STORE_LOCKED`) and one-writer-per-store handling.
- Document data directory and backup procedure.

### Done when

- Case metadata survives restart.
- Deletion requires explicit confirmation (`DELETE <caseId>`) and removes all app-managed case artifacts.
- A second writer cannot silently corrupt a case (`apps/local-api/test/server.test.ts`).

## Milestone 4 — Import and provenance [VERIFIED]

### Work

- Implement CSV and JSON import schemas.
- Implement preview, schema validation, field mapping, size limits (10MB), duplicate detection, and confirmation.
- Calculate exact-byte SHA-256 digests at ingestion and store in case manifest.
- Store source records and relationships in Relate in a transaction with rollback on failure.
- Add digest recheck endpoint (`/api/v1/cases/:caseId/imports/:sourceFileId/verify-digest`) to verify disk bytes match the manifest.

### Done when

- Valid synthetic export imports and appears in the graph.
- Duplicate digest warning is generated upon re-import.
- Digest recheck correctly reports byte verification against the manifest.

## Milestone 5 — Evidence query and user interface [VERIFIED]

### Work

- Implement allowlisted intent catalog (`ALLOWLISTED_INTENTS`).
- Build web UI in `apps/web` with Case Selector, Question Asker, Evidence Envelope viewer, Graph Path Visualizer, Citation Detail Drawer, and Limitations Alert.
- Ensure every factual sentence has evidence references and every citation pill opens raw source record details rendered safely as text.
- Add finding review states (`proposed`, `accepted`, `rejected`) and local audit logging.

### Done when

- Graph view is populated from Relate query results.
- Unsupported questions are safely declined with refusal explanations.
- Source text is rendered strictly as untrusted text.
- User question text is never interpolated into Cypher syntax.

## Milestone 6 — Exports and personal-use hardening [VERIFIED]

### Work

- Add JSON Evidence Envelope report export (`/api/v1/cases/:caseId/export`) with review state, citations, source digests, and honest disclaimers.
- Add verified directory store backup (`/api/v1/cases/:caseId/backup`) and recovery restore flow (`/api/v1/cases/:caseId/restore`).
- Verify loopback binding and local-only network boundary.

### Done when

- Evidence report export clearly distinguishes observation from interpretation and causality.
- Export does not claim legal admissibility or tamper-proof custody.
- Backup and restore are demonstrated with node count and relationship validation.

## Milestone 7 — Optional AI adapter [VERIFIED]

### Work

- Implement `AiAdapter` with strict opt-in (`disabled by default`).
- Outbound data transfer blocked unless user explicitly configures `AI_ADAPTER_ENABLED=true`.
- Validate that all claims are grounded strictly against cited Relate source records.
- Block adversarial prompt injections.

### Done when

- The application works completely without external models.
- AI adapter tests verify rejection of prompt injections and ungrounded statements (`apps/local-api/test/ai-adapter.test.ts`).

## Milestone 8 — Team pilot and company adoption [DOCUMENTED & READY]

### Work

- Define single-machine deployment topology and loopback boundary.
- Document backup/restore operations, data isolation, and operational gates in `docs/OPERATIONS.md`.
- Detail audit logging and safe disposal controls.

## Quality gates

- **Every milestone:** update the docs to match what is implemented, with commands actually verified.
- **Every import change:** test valid, malformed, duplicate, oversized, and adversarial inputs.
- **Every query change:** test positive evidence, no evidence, contradictory evidence, and parameter-boundary cases.
- **Every persistence change:** test restart, backup/restore, lock behavior, migration, and incompatible-version behavior.
- **Every AI change:** test prompt injection and evidence grounding; external network disabled by default.
- **Before release:** produce a reproducible clean-install walkthrough and inspect the repository for data/secrets.

## Hackathon overlay (optional)

If entering the Neo4j Relate Hackathon, do not let contest packaging distort the core product. Add a synthetic demo flow, a concise 1–2 minute walkthrough, setup instructions, a public GitHub repository tagged `relate`, a persistent inspectable Relate store or clear demo evidence, and a statement of product/AI/tool use. Confirm the official deadline and current rules immediately before submission. The rules currently state the entry must be new and started during the contest period; the Devpost checklist requires the public topic tag `relate`. [Official rules](https://relate.devpost.com/rules) · [Contest page](https://relate.devpost.com/)
