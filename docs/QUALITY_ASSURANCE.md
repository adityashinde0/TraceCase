# Quality Assurance and Evaluation Plan

**Status:** Implemented backend unit/integration suite + ongoing verification plan  
**Last reviewed:** 2026-12-02

## 1. Quality goals

TraceCase is reliable only when graph relationships are accurate, evidence citations resolve to real `SourceRecord`s, privacy boundaries hold, and builds/tests are reproducible. No synthetic evaluation establishes legal suitability or enterprise security; organizational review remains a separate gate.

## 2. Implemented verification commands and coverage (v0.1)

Run from the repository root:

```bash
npm run typecheck   # tsc --noEmit across all 4 workspaces
npm run lint        # ESLint across {apps,packages}/**/*.{ts,tsx}
npm run build       # tsc / Vite production builds across all 4 workspaces
npm test            # tsx --test suites in @tracecase/graph, @tracecase/local-api, and @tracecase/web
```

### Automated test suites present in v0.1

| Workspace | Test File | Verified Scope |
|---|---|---|
| `@tracecase/graph` | `packages/graph/test/relate-spike.test.ts` | `:memory:` queries, directory-store persistence across reopen, transaction commit/rollback, single-writer lock error, malformed Cypher error, missing read-only store error |
| `@tracecase/graph` | `packages/graph/test/relate-schema-demo.test.ts` | Schema init, deterministic Northstar demo seed, idempotence, intent matching/rejection, evidence-grounded `EvidenceEnvelope`, honest no-evidence envelope, `resetCaseData()` |
| `@tracecase/local-api` | `apps/local-api/test/server.test.ts` | Health, case create/list, demo seed, question query, citation record lookup, finding review (`accepted` + `userNotes`), `AI_ADAPTER_ENABLED` gating & persisted-only `ai-synthesis`, JSON/CSV import preview/commit (including `columnMapping` and `SupportInteraction` timeline alignment), SHA-256 digest verify, JSON export, `.rl` export (nodes + relationships preserved on reopen and cleaned up on `deleteCase`), directory-store backup/restore, `DELETE <caseId>` confirmation, strict CORS (`5173` allowed, external origin blocked) |
| `@tracecase/local-api` | `apps/local-api/test/ai-adapter.test.ts` | Default-disabled `AiAdapter`, normalized prompt-injection refusal, grounded claim counting, non-causality warning |
| `@tracecase/web` | `apps/web/test/*.test.mjs` | Demo data fallback (`demo-data.test.mjs`), Executive HTML report XSS/grounding (`executive-report.test.mjs`), local font stack / no external Google Fonts (`index-css.test.mjs`) |

### Coverage not yet automated in v0.1

- **`@tracecase/web` UI/E2E tests:** Helper/asset unit checks exist in `apps/web/test/*.test.mjs` (`demo-data.test.mjs`, `executive-report.test.mjs`, `index-css.test.mjs`), while interactive React component rendering and browser E2E tests are not yet automated.
- **Relate CLI `.rl` clone/restore tests:** Embedded `GET /api/v1/cases/:caseId/export-rl` and `.rl` reopen verification are automated in `apps/local-api/test/server.test.ts`; standalone `relate clone` CLI export/restore is not yet implemented or automated.
- **Schema migration tests:** Not automated (`CURRENT_SCHEMA_VERSION = 1` only; no v2 migration exists yet).
- **Laptop performance benchmarks:** Not automated or baselined across varying dataset sizes.
- **Relate CLI version pinning:** `@relate/relate@1.2.0` is pinned in `packages/graph/package.json` and `package-lock.json`, while the standalone Relate CLI binary is not installed or pinned by the repo.

## 3. Test environments and data

- Use synthetic, version-controlled fixtures only (`NORTHSTAR_DEMO_DATA`, `fixtures/sample_support_tickets.{csv,json}`).
- Use temporary directories (`os.tmpdir()`) for automated tests; never open a user's real case store during checks. *(Note: the second CORS test in `apps/local-api/test/server.test.ts` instantiates `createServer()` with default `dataDir`, so clean up any test `data/` directory if run in a clean checkout.)*
- Never commit real customer messages, API credentials, or local case stores.

## 4. Verification layers (implemented vs. planned)

### Unit & Relate integration checks (**implemented in `packages/graph` & `apps/local-api`**)

- Parameterized Cypher execution, `result.graph()` extraction, transaction rollback, and directory-store persistence across reopen.
- Single-writer store locking (`RelateError` / `STORE_LOCKED`).
- Intent matching and unsupported-question rejection (`matchQuestionIntent`).
- JSON import preview/commit, `10 MB` limit, `fileToken` staging, SHA-256 verification, and `CaseExportEnvelope` generation.
- Directory-store backup read-only count verification and restore recovery snapshot.

### Planned / manual checks (not yet automated)

- CSV edge-case unit suite (malformed quotes, BOM, encoding errors, oversized payloads).
- Dedicated contradictory-evidence fixture and evaluation test.
- `.rl` export via `relate clone`, read-only `.rl` inspection, and fresh-path `.rl` restore.
- Versioned schema migration tests on copied stores.
- Browser E2E and accessibility verification (keyboard navigation, visible focus, screen-reader labels, non-color indicators, XSS-safe rendering of imported text).
- Network-egress verification (including self-hosted fonts in `apps/web/src/index.css` before claiming zero online browser egress).

## 5. Acceptance scenarios

| Scenario | Expected behavior | v0.1 Status |
|---|---|---|
| Complaint linked to open issue before churn | Returns timeline, reviewed link, issue status, and clickable citations | Automated (`relate-schema-demo`, `server.test.ts`) + UI |
| Churn event has no stated reason | States `Not provided` and avoids inventing causation | Automated + UI |
| No matching evidence exists | Returns clear no-evidence envelope (`records: []`) | Automated (`relate-schema-demo.test.ts`) |
| Two records contradict each other | Show both records and state conflict explicitly | **Planned** (no dedicated conflict fixture yet) |
| User asks unsupported question | Declines cleanly without running Cypher | Automated (`relate-schema-demo.test.ts`) |
| Source file bytes change after import | `verify-digest` reports `mismatch` without claiming who/when | Implemented (`importer.ts`); mismatch case manual |
| Duplicate source is imported | SHA-256 match triggers warning in preview | Implemented (`importer.ts`); manual E2E |
| Source contains script/prompt-like text | Rendered as plain text in React; `AiAdapter` filters injections | Implemented (`App.tsx`, `ai-adapter.test.ts`) |
| External model not configured | Core workflow works with zero model calls | Automated (`ai-adapter.test.ts`, `server.test.ts`) |

## 6. Evidence-answer groundedness criteria

1. Every factual claim in an `EvidenceEnvelope` maps to at least one returned `recordId`.
2. Every citation ID resolves to a record in the active case.
3. Non-causality and SHA-256 limitations appear in every evidence envelope and export.
4. No numeric confidence percentage is invented or displayed.

## 7. Performance and resource checks (planned)

Establish repeatable laptop baselines for demo load, import, queries, graph rendering, and export at increasing synthetic dataset sizes before publishing scale claims. Use the target in [PRODUCT_REQUIREMENTS.md](PRODUCT_REQUIREMENTS.md) as an initial hypothesis to be measured.

## 8. Release evidence

For any release candidate, record:
- Application version (`0.1.0`), OS, Node.js version, npm version, and `@relate/relate` version (`1.2.0`).
- Exact commands executed (`npm run typecheck`, `npm run lint`, `npm run build`, `npm test`) and their pass/fail results.
- Manual UI/E2E and backup/restore checks performed, plus unautomated/skipped items and known limitations.
