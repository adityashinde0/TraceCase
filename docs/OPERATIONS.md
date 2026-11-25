# Operations and Release Readiness

**Status:** Implemented v0.1 local operations + pilot/future operational gates  
**Last reviewed:** 2026-11-25

## 1. Purpose and deployment stages

This document describes TraceCase's implemented v0.1 case storage, backup, restore, lock handling, audit logging, and deletion behavior, alongside operational gates required before team pilots or production use.

| Stage | Intended use | Data allowed | Deployment boundary |
|---|---|---|---|
| Development | Build and debug | Synthetic fixtures | Developer workstation |
| Personal use (v0.1) | One user investigating approved material | User-selected data under user policy | Local workstation; `127.0.0.1:4000` API + `127.0.0.1:5173` UI |
| Team pilot (planned) | Evaluate shared workflows | Organization-approved data only | Isolated, access-controlled deployment with named owner |
| Production evaluation (planned) | Operational validation | Only after security/privacy approval | Organization-designed deployment, reviewed before use |

Do not advance a deployment stage just because local mode runs. The adoption gates in [PRODUCT_REQUIREMENTS.md](PRODUCT_REQUIREMENTS.md) and [SECURITY_PRIVACY.md](SECURITY_PRIVACY.md) apply.

## 2. Active case storage (implemented v0.1)

`CaseManager` (`apps/local-api/src/case-manager.ts`) manages case data under `dataDir` (defaulting to `path.join(process.cwd(), 'data')`, i.e., `apps/local-api/data/` when launched with `npm run dev:api`):

```text
<dataDir>/
  cases/<caseId>/
    graph/              # Active Relate directory store
    sources/            # Retained original imported bytes (file-demo-001 or <sourceFileId>_<safeFilename>)
    exports/            # Case export folder (created per case)
    manifest.json       # caseId, name, schemaVersion (1), relateVersion (1.2.0), sources metadata
    findings.jsonl      # Append-only persisted EvidenceEnvelopes (last write wins)
    audit.jsonl         # Append-only metadata audit events (5 MB rotation)
  backups/<caseId>/backup-<timestamp>/
    graph/              # Checkpointed directory-store backup
    manifest.json
  recovery/<caseId>-<timestamp>/
```

Host filesystem paths (`dataPath`, `backupPath`) are intentionally omitted from API responses so browser clients do not receive host layout details.

## 3. Backup policy (implemented directory copy vs. planned `.rl` export)

### Implemented v0.1 backup (`POST /api/v1/cases/:caseId/backup`)

1. Opens the active case store (if not already open) and calls `store.checkpoint()`.
2. Creates a timestamped directory `<dataDir>/backups/<caseId>/backup-<ts>/` (never overwrites an existing backup).
3. Copies `graph/` and `manifest.json` into the backup directory.
4. Opens the **backup copy** read-only via `RelateStore.open(..., { readOnly: true })` and runs `MATCH (n) RETURN count(n)` and `MATCH ()-[r]->() RETURN count(r)` to set `verified: true | false`, then closes the read-only handle.
5. Logs `backup_case` in `audit.jsonl` and returns `BackupSummary`.

Note: v0.1 directory backups copy `graph/` and `manifest.json`; `sources/`, `findings.jsonl`, and `audit.jsonl` remain in the active case directory unless archived separately. Recommend OS full-disk encryption and encrypted external backup media for sensitive local cases.

### Planned `.rl` clone workflow (not yet implemented)

Relate documents `relate clone` as the consistent CLI mechanism for cloning a live directory store into a portable single-file `.rl` graph export ([Relate backup and restore guide](https://relatedb.ai/docs/guides/storage/backup-and-restore/)). This `.rl` CLI export workflow is not yet wired into `CaseManager` in v0.1.

## 4. Restore and case recovery (implemented v0.1)

`POST /api/v1/cases/:caseId/restore` (body: `{ "backupId": "backup-<digits>" }`):

1. Validates `caseId` (`^[a-zA-Z0-9_-]+$`) and `backupId` (`^backup-\d+$`).
2. Closes the active Relate handle via `closeCaseStore(caseId)` (`checkpoint()` + `close()`).
3. Preserves the current case directory by copying it to `<dataDir>/recovery/<caseId>-<timestamp>/` before overwriting.
4. Copies `graph/` and `manifest.json` from the chosen backup back into `<dataDir>/cases/<caseId>/`.
5. Reopens the restored store, queries live `nodeCount` and `relationshipCount`, logs `restore_case` in `audit.jsonl`, and returns `RestoreResponse`.

## 5. Upgrades and schema migrations (planned)

- `CURRENT_SCHEMA_VERSION = 1` and `relateVersion = "1.2.0"` are recorded in `manifest.json`.
- Automated schema migration tooling, pre-migration auto-backup hooks, and downgrade rollback checks remain **planned** for future schema versions.
- Do not hand-edit Relate store files or downgrade a store with an older Relate binary; restore a verified backup instead.

References: [Relate upgrade a store](https://relatedb.ai/docs/guides/operate/upgrade-a-store/) · [Relate storage and durability](https://relatedb.ai/docs/concepts/storage-and-durability/)

## 6. Startup, shutdown, and locks (implemented v0.1)

- `@tracecase/local-api` owns all Relate write handles (`openStores` map in `CaseManager`).
- If a case store is locked by another process, `openCaseStore()` maps the error to `STORE_LOCKED` and `GET /api/v1/cases/:caseId` returns HTTP `423`.
- On `SIGINT` / `SIGTERM` (`apps/local-api/src/index.ts`), Fastify triggers `onClose` (`server.ts:609-611`), calling `caseManager.closeAll()` to checkpoint and close every open Relate handle cleanly.
- If an import fails mid-transaction (`importer.ts`), Relate rolls back the transaction and unlinks the newly written `sources/<sourceFileId>_<safeFilename>` file before updating `manifest.json`.

## 7. Logs, diagnostics, and support

- Operational audit logs stay local in `<dataDir>/cases/<caseId>/audit.jsonl` and rotate automatically to `audit-<timestamp>.jsonl` when reaching `5 MB` (`AUDIT_MAX_BYTES`).
- Audit entries log `eventId`, `caseId`, `timestamp`, `action`, and summary metadata (IDs, filenames, SHA-256 digests, counts, finding review status) without raw imported file payloads.
- **Planned:** An opt-in diagnostic bundle exporter with pre-export preview remains future work.

## 8. Deletion and retention (implemented v0.1)

- `DELETE /api/v1/cases/:caseId` requires an exact body `{ "confirmation": "DELETE <caseId>" }`.
- On confirmation, `CaseManager.deleteCase()` checkpoints/closes the open store handle and deletes `<dataDir>/cases/<caseId>/` (`graph/`, `sources/`, `exports/`, `manifest.json`, `findings.jsonl`, `audit.jsonl`).
- Deletion does **not** automatically delete prior backups in `<dataDir>/backups/<caseId>/`, recovery snapshots in `<dataDir>/recovery/`, OS snapshots, or previously downloaded JSON exports. Do not claim secure SSD erasure.

## 9. Release and company-pilot checklist

Before a team pilot:
- Name a technical and data owner.
- Confirm approved data categories, residency, retention, and user access controls.
- Add authentication, authorization, CSRF protection beyond Origin/CORS, and TLS/reverse-proxy boundaries.
- Self-host browser font assets (`apps/web/src/index.css`) for strict offline/air-gapped deployments.
- Verify encrypted storage, backup/restore exercises, and schema migration procedures on a non-production copy.
- Document known single-machine/single-writer Relate limits and incident/vulnerability reporting paths.

Before production evaluation, complete every adoption gate in [SECURITY_PRIVACY.md](SECURITY_PRIVACY.md) and obtain organization-specific approvals.
