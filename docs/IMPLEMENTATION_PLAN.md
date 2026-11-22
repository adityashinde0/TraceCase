# Implementation Plan: TraceCase

**Status:** Ready for Antigravity planning and implementation  
**Last reviewed:** 2026-11-20

## Delivery approach

Build and verify a thin, complete vertical slice before adding broad imports, AI, or enterprise deployment features. Each milestone should leave the app in a runnable state and update the README with verified commands. Do not invent completed work in docs or demos.

## Milestone 0 — Repository and engineering baseline

### Work

- Create the TypeScript monorepo or single-app structure based on the smallest working setup.
- Pin supported Node and package-manager versions; commit a lockfile.
- Add formatting, linting, type checking, and a documented local development command.
- Add `.gitignore` entries for local case data, source imports, secrets, logs, build output, and temporary exports.
- Create the `apps/web` and `apps/local-api` boundaries (or equivalent) and shared typed contracts.

### Done when

- A clean checkout installs reproducibly from the lockfile.
- The app and API start locally with no external credentials.
- No private case data or secrets are in the repository.

## Milestone 1 — Relate integration spike

### Work

- Pin an explicit Relate version and install the documented `@relate/relate` package.
- Open a temporary directory store from the Node service, create a small graph, query it, checkpoint it, restart the process, and query again.
- Verify a pinned Relate CLI can clone the active directory store to a `.rl` graph export and restore the export to a temporary store.
- Verify `CREATE`, `MATCH`, bound parameters, result graph extraction, transaction behavior, and store locking on the selected platform.
- Record known Cypher compatibility constraints and package platform support.

### Done when

- The integration spike is an automated repeatable script or integration test.
- Persistence across process restart is demonstrated.
- The implementation does not assume browser WASM can open a `.rl` file.
- The active case store is a directory store; `.rl` is a portable graph export/backup, not the active case's complete archive.
- Failure cases (missing store, locked store, malformed query, incompatible version) produce usable errors.

## Milestone 2 — Synthetic demo and graph schema

### Work

- Implement schema and deterministic fictional demo seed data from [Data Model](DATA_MODEL.md).
- Add schema version metadata and stable application IDs.
- Add seed idempotence or a safe reset command.
- Create supported Cypher queries for the primary churn question and one no-evidence case.

### Done when

- The same synthetic seed creates the same logical case on each run.
- The graph can be inspected using Relate and the provided queries.
- The demo contains no real personal or company information.

## Milestone 3 — Case lifecycle and local service

### Work

- Implement create/list/open/delete case operations.
- Add loopback-only service startup, origin checks, request validation, structured error responses, and safe path handling.
- Add locked-store detection and one-writer-per-store handling.
- Document the data directory and backup procedure.

### Done when

- Case metadata survives restart.
- Deletion requires explicit confirmation and removes all app-managed case artifacts according to the documented behavior.
- A second writer cannot silently corrupt a case.

## Milestone 4 — Import and provenance

### Work

- Start with CSV and JSON schemas only.
- Implement preview, schema validation, field mapping, size limits, duplicate detection, and confirmation.
- Calculate SHA-256 over exact source bytes and store the manifest.
- Store source records and relationships in Relate in a transaction where supported by the selected client.
- Add idempotent retry behavior and a visible import status.

### Done when

- A valid synthetic export imports and appears in the graph.
- Reimport is detected and does not silently duplicate graph entities.
- Invalid input is rejected without an unreported partial import.
- A digest recheck correctly reports whether the retained original bytes match the manifest.

## Milestone 5 — Evidence query and user interface

### Work

- Implement the allowlisted intent catalog.
- Build a UI for case context, supported questions, evidence summary, graph path, timeline, source record detail, and no-evidence states.
- Ensure every factual sentence has evidence references and every evidence reference opens the source record.
- Add finding review states and local audit events.

### Done when

- The graph view is populated by Relate query results.
- Unsupported questions are safely declined.
- Source text is rendered as untrusted content (no HTML execution).
- User-supplied question text never becomes query syntax.

## Milestone 6 — Exports and personal-use hardening

### Work

- Add JSON evidence export first; add HTML/PDF after the content contract stabilizes.
- Include review state, citations, source digests, limitations, and export time.
- Add redaction preview, case deletion, backup/restore instructions, and safe error handling.
- Document local network behavior and optional network dependencies.

### Done when

- A report can be reconstructed from the evidence envelope and clearly distinguishes observation from interpretation.
- Export does not claim legal admissibility or tamper-proof custody.
- Backup and restore are demonstrated on a copied synthetic case.

## Milestone 7 — Optional AI adapter (later)

This milestone is optional and must not block the deterministic product.

### Work

- Define a provider interface and one provider at a time.
- Keep it disabled by default and require explicit opt-in.
- Send only the minimum evidence context needed for the selected question.
- Require claim-to-evidence mappings and reject unsupported claims.
- Offer a fully local model option only after its runtime, distribution, update, and hardware requirements are documented.

### Done when

- External calls are visible and auditable.
- The application can work with the provider disabled or unavailable.
- Evaluation covers hallucinations, prompt injection, contradictory evidence, and privacy leaks.

## Milestone 8 — Team pilot and company adoption

Do this only after personal-use stability and a deployment review.

- Select a supported single-machine or isolated-worker deployment topology.
- Add organizational identity and authorization outside the raw Relate engine.
- Define tenant separation, managed storage, encryption, keys, backups, retention, audit, observability, upgrades, and support.
- Perform security review, dependency/license review, load testing, restore testing, and an incident-response exercise.
- Confirm with the organization whether the single-machine/single-writer model fits real workload and availability needs.

## Quality gates

- **Every milestone:** update the docs to match what is implemented, with commands actually verified.
- **Every import change:** test valid, malformed, duplicate, oversized, and adversarial inputs.
- **Every query change:** test positive evidence, no evidence, contradictory evidence, and parameter-boundary cases.
- **Every persistence change:** test restart, backup/restore, lock behavior, migration, and incompatible-version behavior.
- **Every AI change:** test prompt injection and evidence grounding; external network disabled by default.
- **Before release:** produce a reproducible clean-install walkthrough and inspect the repository for data/secrets.

## Hackathon overlay (optional)

If entering the Neo4j Relate Hackathon, do not let contest packaging distort the core product. Add a synthetic demo flow, a concise 1–2 minute walkthrough, setup instructions, a public GitHub repository tagged `relate`, a persistent inspectable Relate store or clear demo evidence, and a statement of product/AI/tool use. Confirm the official deadline and current rules immediately before submission. The rules currently state the entry must be new and started during the contest period; the Devpost checklist requires the public topic tag `relate`. [Official rules](https://relate.devpost.com/rules) · [Contest page](https://relate.devpost.com/)
