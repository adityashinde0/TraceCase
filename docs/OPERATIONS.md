# Operations and Release Readiness

**Status:** Operational requirements for implementation  
**Last reviewed:** 2026-11-20

## 1. Purpose and deployment stages

This document defines how TraceCase should store, back up, restore, upgrade, and support case data. It contains operational requirements, not verified application commands. Antigravity must replace placeholders with working commands only after validating them in the implementation.

| Stage | Intended use | Data allowed | Deployment boundary |
|---|---|---|---|
| Development | Build and debug | Synthetic fixtures | Developer workstation |
| Personal use | One user investigating approved material | User-selected data under the user's policy | One local workstation; local service bound to loopback |
| Team pilot | Evaluate shared workflows | Only data approved by the organization | Isolated, access-controlled deployment with named owner |
| Production evaluation | Operational validation | Only after security/privacy approval | Organization-designed deployment, reviewed before use |

Do not advance a stage just because the previous one works technically. The company adoption gates in `PRODUCT_REQUIREMENTS.md` and `SECURITY_PRIVACY.md` still apply.

## 2. Active case storage

Each case has:

- A Relate **directory store** used for active graph work.
- A source folder containing original files the user chose to retain.
- A versioned manifest that records source IDs, digests, imports, application schema version, and Relate version.
- An application audit log containing event metadata but not full source text.
- An exports folder for explicitly created graph exports and reports.

The directory store is the active database. A `.rl` file is a portable Relate graph export; it is not a complete TraceCase archive because the source files, manifest, and application audit log live separately.

## 3. Backup policy

### Personal use

- Tell the user the exact case-data directory and what each file contains.
- Recommend OS full-disk encryption and an encrypted backup destination for sensitive material.
- Provide a manual **Create verified backup** flow that stores a dated snapshot outside the active case directory.
- A Relate graph export does not back up original source files or application metadata unless those items are included by a separately defined archive format.
- Show backup time, store version, case ID, included components, and verification status.

### Relate backup behavior to respect

The official Relate backup guide documents `relate clone` as the consistent way to make a committed-state copy. It can clone a directory store while another process writes to it. A single-file `.rl` store cannot be cloned or copied while a process has it open. A `.rl` destination also requires that the destination not already exist; for a directory-store source, its parent folder must exist. Pin or otherwise verify that the CLI version used for cloning is compatible with the Node client version. [Relate backup and restore guide](https://relatedb.ai/docs/guides/storage/backup-and-restore/)

### Backup verification

- Open each graph backup read-only and run a small set of required count and evidence queries.
- Record the Relate version, source case ID, backup time, backup type, and verification result in the backup manifest.
- Verify a restore into a fresh directory before treating the backup procedure as release-ready.
- Keep backup generations according to a user- or organization-defined retention policy.
- Never overwrite an existing backup implicitly.
- Measure the active graph's memory requirement and startup time as part of the backup and restore capacity plan; Relate loads the graph into memory when a store opens.

## 4. Restore and case recovery

Restore workflow requirements:

1. Stop writes to the case and identify the exact case ID and backup generation.
2. Preserve the current case directory by moving it to a clearly labeled recovery location; do not delete it automatically.
3. Restore the Relate graph into a new path using the pinned, compatible Relate tooling.
4. Restore or reconnect the source folder and manifest only if they correspond to the same case snapshot.
5. Validate store version, entity/relationship counts, required evidence queries, and source-file digest checks.
6. Show a recovery summary to the user, then make the restored case active only after validation.

The graph export alone cannot reconstruct separate source files or audit events. Recovery must disclose missing components and must not silently mark citations as verified if the original source is absent.

## 5. Upgrades and schema migrations

- Pin Relate package and CLI versions together; record both in case metadata and release notes.
- Back up the case before a Relate or application schema upgrade.
- Test each migration on a copy of representative synthetic stores.
- Relate store upgrades can move a store forward; verify current official upgrade guidance and backward-compatibility behavior before release.
- Do not allow downgrade by overwriting the upgraded store with an older binary. Restore a verified pre-upgrade backup if rollback is needed.
- Use explicit app schema version migrations and show progress/errors in the UI.
- Keep migrations idempotent or record completion so they cannot apply twice accidentally.

References: [Relate upgrade a store](https://relatedb.ai/docs/guides/operate/upgrade-a-store/) · [Relate storage and durability](https://relatedb.ai/docs/concepts/storage-and-durability/)

## 6. Startup, shutdown, and locks

- The local API owns all active Relate write connections. The UI never opens a store directly.
- Only one writer process may modify a case at a time. Detect the Relate lock and show which recovery action is available without deleting lock files manually.
- Graceful shutdown should stop accepting new work and finish or safely abort in-flight imports before the process exits.
- If the service terminates unexpectedly, report that recovery is in progress before accepting new writes; never assume an incomplete import succeeded.
- Document the supported OS/browser combination for the local UI and test it before release.

## 7. Logs, diagnostics, and support

- Keep operational logs local by default.
- Log event IDs, case IDs (or privacy-preserving internal IDs), operation type, status, duration, and error category.
- Do not log source text, credentials, full questions if they can contain confidential details, or report contents by default.
- Provide a diagnostic bundle that is opt-in, previews included files, excludes case data by default, and can be inspected before export.
- Document how users report a defect without attaching sensitive data.

## 8. Deletion and retention

- Case deletion must list app-managed items to be removed and require explicit confirmation.
- Explain that deletion from the active workspace does not remove copies in OS backups, cloud-synced folders, exported reports, or previously shared `.rl` graph files.
- Do not claim secure erasure from SSDs, snapshots, or backups unless that behavior has been technically established.
- Provide retention and deletion controls for source files, graph stores, exports, audit events, and backups as separate categories.

## 9. Release and company-pilot checklist

Before a team pilot:

- Name a technical and data owner.
- Confirm approved data categories, residency, retention, and user access.
- Verify loopback or reverse-proxy network exposure and authentication model.
- Verify encrypted storage and backup handling.
- Confirm backup/restore and version migration on a representative non-production copy.
- Record known limitations of the single-machine and single-writer design.
- Provide incident response, support, dependency update, and vulnerability-reporting paths.

Before production evaluation, also complete every adoption gate in `SECURITY_PRIVACY.md` and obtain organization-specific approvals. Relate's embedded engine does not provide clustering; do not select an architecture that depends on a cluster unless the database layer changes and is re-evaluated.
