# Security and Privacy: TraceCase

**Status:** Baseline requirements and v0.1 control status; not a completed security assessment  
**Last reviewed:** 2026-11-25

## 1. Security posture statement

TraceCase is built to process a user's selected data locally by default. That design does **not** alone guarantee privacy or security. Actual protection depends on the application implementation, operating system, file permissions, disk encryption, network configuration, optional integrations, dependencies, and organizational deployment.

This document records both the security baseline and what is actually implemented versus still open in v0.1. It is not a certification, legal opinion, or claim that the application is production-ready or "100% private."

## 2. Data classification and minimization

### Data categories

- **Source files:** user-provided CSV/JSON exports stored under `<dataDir>/cases/<caseId>/sources/`. May contain confidential business or personal data.
- **Normalized records & graph data:** `SourceRecord`, `Complaint`, `ProductIssue`, `Customer`, and `ChurnEvent` properties stored in the Relate directory store (`graph/`).
- **Findings & audit events:** `findings.jsonl` stores `EvidenceEnvelope`s and `userNotes`; `audit.jsonl` records action metadata (`eventId`, `caseId`, `timestamp`, `action`, summary IDs) without full source text.
- **Optional model content:** `AiAdapter` executes local deterministic synthesis behind explicit user opt-in on `POST /api/v1/cases/:caseId/ai-synthesis` (`userOptIn: true`) and UI card activation, with zero external model calls or telemetry.

### Minimization requirements

- Import only required columns/records; keep original files separated under `sources/` and removable via case deletion.
- Public fixtures (`fixtures/`, `demo-seed.ts`, `demoData.ts`) use synthetic Northstar Labs / test data only.
- **Open gap:** Interactive field-selection and pre-export redaction preview are not yet implemented in the v0.1 UI.

## 3. Trust boundaries and v0.1 control status

| Boundary / Control | Requirement | v0.1 Implementation Status | Open Gaps / Notes |
|---|---|---|---|
| **Loopback binding** | Bind local API to `127.0.0.1` by default | **Implemented** (`apps/local-api/src/index.ts`: `127.0.0.1:4000`, env overridable) | Do not set `HOST=0.0.0.0` without auth/TLS |
| **Origin / CORS** | Restrict browser origins; do not rely on CORS alone for state-changing defense | **Implemented** (`server.ts`: allows no-`Origin` or `localhost`/`127.0.0.1` on ports `5173` and `4000` only) | **Gap:** Dedicated CSRF token / local session header beyond Origin/CORS is not yet implemented |
| **Relate exposure** | Keep Relate embedded inside local service; never expose Bolt/HTTP/MCP to untrusted networks | **Implemented** (`@relate/relate@1.2.0` embedded in `@tracecase/local-api`) | Single-process only |
| **Query injection** | Allowlisted parameterized Cypher templates only; no generated Cypher | **Implemented** (`packages/graph/src/queries.ts`: 5 `ALLOWLISTED_INTENTS`, bound `$customerId`) | Expand only via reviewed templates |
| **Import limits & staging** | Enforce size limits, safe filenames, and server-issued file tokens | **Implemented** (`server.ts` `10 MB` `bodyLimit`; `importer.ts` `10 MB` buffer check, `fileToken` 10-min TTL, regex `sourceFileId`, sanitized filenames) | Additional format adapters require separate parser hardening |
| **Path traversal & host-path hiding** | Validate IDs and avoid leaking host filesystem paths to UI | **Implemented** (`caseId` regex `^[a-zA-Z0-9_-]+$`, `backupId` regex `^backup-\d+$`, `sourceFileId` regex; `dataPath`/`backupPath` omitted from API payloads) | — |
| **Audit logging** | Metadata-only audit log with size management; not tamper-proof | **Implemented** (`audit.jsonl` rotated at `5 MB`; logs IDs/actions, not raw file contents) | Local JSONL files remain editable by local OS user |
| **AI / outbound egress** | External AI and telemetry disabled by default | **Implemented** (`AiAdapter` runs local deterministic synthesis with zero external API calls; requires explicit `userOptIn: true`) | **Air-gapped font stack:** `apps/web/src/index.css` uses a local system font stack (no Google Fonts `@import`) for 100% offline browser operation |
| **File integrity (SHA-256)** | Compute over exact bytes at import; compare on re-check without claiming authenticity | **Implemented** (`Importer.commit`, `Importer.verifyDigest`, `CaseManager.seedDemo`; offline `demoData.ts` sets `sha256: null`) | — |
| **Export redaction preview** | Preview redacted exports before download | **Planned / Not implemented** | Current `GET /export` outputs full findings/sources JSON |
| **Team pilot auth & encryption** | User auth, RBAC, tenant isolation, encryption at rest | **Planned / Not implemented** | Rely on OS full-disk encryption for local use |

## 4. Querying and AI adapter safeguards

- `matchQuestionIntent` strips control characters before normalized keyword scoring (`packages/graph/src/queries.ts`).
- `AiAdapter` (`apps/local-api/src/ai-adapter.ts`):
  - Throws unless `AI_ADAPTER_ENABLED=true` or `{ enabled: true }`.
  - Strips invisible/control Unicode characters and rejects prompt-injection patterns (`INJECTION_PATTERNS`), enforces `MAX_QUESTION_LENGTH = 1000`, verifies every claim's `evidenceRecordIds` exist in `envelope.records`, and appends non-causality warnings.

## 5. Relate-specific deployment facts

Relate (`@relate/relate@1.2.0`) is an embedded, single-machine engine with one writer per store and no cluster. Its own served surfaces default to loopback without TLS and do not provide multi-user RBAC or encryption at rest. Therefore:

- Keep Relate embedded inside `@tracecase/local-api` for v0.1.
- Add application-level authentication, authorization, CSRF protection, and transport/storage encryption before any team or shared-host pilot.
- Re-check [Relate Security](https://relatedb.ai/docs/reference/security/) and [Relate Limitations](https://relatedb.ai/docs/reference/limitations/) whenever upgrading the pinned Relate version.

## 6. Threat model

| Threat | Example | v0.1 Mitigation / Remaining Requirement |
|---|---|---|
| Malicious import | Oversized or malformed JSON/CSV | `10 MB` cap, structured parse error handling, `fileToken` TTL |
| Prompt injection in source | Imported text attempts instruction override | No LLM by default; `AiAdapter` regex filter across questions and source records + Relate citation check (`POST /ai-synthesis` opt-in) |
| Local web attack | Malicious tab calls `127.0.0.1:4000` | Loopback bind, strict CORS (`5173`/`4000`), `DELETE <caseId>` confirmation; **add CSRF token before pilot** |
| Cypher injection | Question text alters query syntax | Keyword classification to 5 allowlisted templates; bound `$customerId` |
| Evidence mismatch | Unverified claim presented as fact | Claims carry `evidenceRecordIds` from Relate rows; human review status required |
| Local device loss | Laptop stolen or shared | Recommend OS full-disk encryption & least-privilege OS account |
| Browser asset egress | External font CDN fetch | Resolved in v0.1: Offline system UI font stack in `apps/web/src/index.css` with zero Google Fonts network requests |
| False causal claim | Timeline framed as causation | Explicit non-causality disclaimers in `EvidenceEnvelope` and `CaseExportEnvelope` |

## 7. Privacy UX requirements (notes on v0.1 copy)

- Do not describe v0.1 as `"100% private"` or `"100% loopback privacy"` without verifying zero external browser requests (including self-hosting fonts in `apps/web/src/index.css`) and documenting OS/deployment boundaries.
- Clearly distinguish `Demo Mode (API Offline)` (`sha256: null`) from persisted Relate cases with computed byte digests.
- Provide case data-location guidance (`<dataDir>/cases/<caseId>/`) and confirmed `DELETE <caseId>` removal.

## 8. Production-readiness gate

Before a company pilot with real customer data, complete at minimum:
- Threat model review, secure code review, and CSRF/session defense implementation.
- Dependency inventory, vulnerability scanning, license review, and SBOM strategy.
- Authentication, authorization, and tenant/workspace isolation design.
- Encryption-at-rest and backup key-management decisions.
- Backup/restore and disaster-recovery exercises.
- Audit-event protection and retention policy.
- Self-hosted font/static assets so zero external requests occur during operation.
- Performance and resource limits measured on representative data.
- Review of current Relate release limitations and organizational privacy, legal, and security approval.
