# Data Model: TraceCase Graph

**Status:** Implemented (v0.1) with conceptual/planned extensions noted  
**Last reviewed:** 2026-11-25

## 1. Modeling rules

- Model business entities and source records separately. A `SourceRecord` is the provenance anchor; a `Complaint` or `ProductIssue` is a normalized interpretation.
- Every normalized assertion must trace back to one or more `SourceRecord` nodes and a `SourceFile`.
- Keep source-scoped IDs and import IDs stable; do not rely on Relate internal `elementId` values as business identifiers.
- Store timestamps as normalized ISO 8601 strings in v0.1.
- Distinguish observations from interpretations: `SourceRecord` holds imported content, while `EvidenceEnvelope` findings (`findings.jsonl`) hold proposed or human-reviewed interpretations.
- Prefer business account identifiers (`customerId`) and avoid unnecessary personal contact details.

## 2. Labels and schema constraints (`packages/graph/src/schema.ts`)

`CURRENT_SCHEMA_VERSION = 1`. `initializeSchema()` creates **7 uniqueness constraints**:

| Label | Unique Property | Status in v0.1 | Core Properties Used in Code |
|---|---|---|---|
| `Case` | `caseId` | **Implemented + constrained** | `caseId`, `name`, `schemaVersion`, `createdAt` |
| `Customer` | `customerId` | **Implemented + constrained** | `customerId`, `displayName`, `sourceSystem` |
| `SourceFile` | `sourceFileId` | **Implemented + constrained** | `sourceFileId`, `filename`, `sha256`, `digestStatus`, `importedAt`, `mediaType`, `sizeBytes` |
| `SourceRecord` | `recordId` | **Implemented + constrained** | `recordId`, `sourceType`, `externalId`, `occurredAt`, `text`, `sourceFileId` |
| `Complaint` | `complaintId` | **Implemented + constrained** | `complaintId`, `summary`, `category`, `observedAt` |
| `ProductIssue` | `issueId` | **Implemented + constrained** | `issueId`, `title`, `status`, `openedAt` (`closedAt` in contract) |
| `ChurnEvent` | `churnEventId` | **Implemented + constrained** | `churnEventId`, `occurredAt`, `statedReason` |
| `Release` | — | **Queried in template (not constrained/seeded)** | `releaseId`, `version`, `releasedAt` (queried optionally in `release_linked_issues`) |
| `SupportInteraction` | — | **Queried in template (not constrained/seeded)** | `interactionId`, `channel`, `status`, `occurredAt`, `summary` (queried in `support_resolution_timeline`) |
| `Finding` | — | **Persisted off-graph in `findings.jsonl`** | Stored as `EvidenceEnvelope` JSON lines in `<dataDir>/cases/<caseId>/findings.jsonl` |

## 3. Relationships (`packages/graph/src/demo-seed.ts`, `queries.ts`, `importer.ts`)

### Implemented / queried in v0.1

| Relationship | Direction | Where Used | Meaning |
|---|---|---|---|
| `HAS_CUSTOMER` | `(Case)-[:HAS_CUSTOMER]->(Customer)` | `demo-seed.ts`, `importer.ts` | Account belongs to this case |
| `HAS_SOURCE_FILE` | `(Case)-[:HAS_SOURCE_FILE]->(SourceFile)` | `demo-seed.ts`, `importer.ts` | Original file imported into the case |
| `CONTAINS_RECORD` | `(SourceFile)-[:CONTAINS_RECORD]->(SourceRecord)` | `demo-seed.ts`, `importer.ts`, `server.ts` | Source record originated from this file |
| `ABOUT_CUSTOMER` | `(SourceRecord)-[:ABOUT_CUSTOMER]->(Customer)` | `demo-seed.ts`, `importer.ts` | Source record concerns this account |
| `SUPPORTED_BY` | `(Complaint\|SupportInteraction)-[:SUPPORTED_BY]->(SourceRecord)` | `demo-seed.ts`, `importer.ts`, `queries.ts`, `server.ts` | Assertion grounded in a source record (`server.ts:398` also matches `DOCUMENTED_IN`) |
| `RAISED` | `(Customer)-[:RAISED]->(Complaint)` | `demo-seed.ts`, `importer.ts`, `queries.ts` | Customer raised a complaint |
| `TRACKED_AS` | `(Complaint)-[:TRACKED_AS]->(ProductIssue)` | `demo-seed.ts`, `queries.ts` | Complaint linked to an issue with `linkMethod` and `reviewStatus` |
| `EXPERIENCED` | `(Customer)-[:EXPERIENCED]->(ChurnEvent)` | `demo-seed.ts`, `queries.ts` | Customer churn event occurred |
| `INTRODUCED_IN` | `(ProductIssue)-[:INTRODUCED_IN]->(Release)` | `queries.ts` (`release_linked_issues`) | Optional match linking an issue to a release |
| `HAD_INTERACTION` | `(Customer)-[:HAD_INTERACTION]->(SupportInteraction)` | `queries.ts` (`support_resolution_timeline`) | Customer support interaction |
| `ESCALATED_TO` | `(SupportInteraction)-[:ESCALATED_TO]->(ProductIssue)` | `queries.ts` (`support_resolution_timeline`) | Optional match escalating an interaction to an issue |

### Implemented schema vs. legacy conceptual names

- `apps/web/src/LandingPage.tsx` displays the core Relate schema pattern (`RAISED`, `SUPPORTED_BY`, `TRACKED_AS`, `INTRODUCED_IN`, `EXPERIENCED`) matching `packages/graph/src/queries.ts` and `schema.ts`. Support interactions (`HAD_INTERACTION`, `ESCALATED_TO`) are also supported in `queries.ts`, while `Finding` records are stored in `findings.jsonl` rather than graph nodes.
- Earlier conceptual relationship names (`RESPONDED_WITH`, `MENTIONS_ISSUE`, `FIXED_IN`, `CONSIDERED_FOR`, `CITES`, `FILED`, `CORRELATED_WITH`, `PRECEDED`, `EXPLAINS`) are not used in v0.1 code.

## 4. Identity, uniqueness, and deduplication

Implemented ID patterns in `packages/graph` and `apps/local-api`:

- `caseId`: explicit sanitized ID (`^[a-zA-Z0-9_-]+$`) or generated `case-<8 hex chars>`.
- `sourceFileId`: `file-demo-001` for the demo seed, or `file-<8 hex chars>` generated on `Importer.commit()`.
- `recordId`: source-scoped external ID in the demo seed (`support:msg-318`, `support:msg-325`) or `rec-<sourceFileId>-<rowIndex>` during CSV/JSON import.
- Domain IDs: `crm:acct-104`, `tracker:ISSUE-1842`, `crm:cancel-021`, `complaint-001`, `complaint-002` in demo data; `comp-<sourceFileId>-<rowIndex>` for imported complaint rows.

Duplicate imports are warned on matching SHA-256 digests in `Importer.preview()`. Automated cross-source customer entity resolution / merge review UI is not implemented in v0.1.

## 5. Synthetic demo fixture (`packages/graph/src/demo-seed.ts`)

Fictional account: **Northstar Labs** (`crm:acct-104`).

`NORTHSTAR_DEMO_DATA` seeds:
- `Case`: `case-demo-001` (or `customCaseId`, e.g., `case-alpha` in `CaseManager`), `schemaVersion: 1`
- `Customer`: `crm:acct-104` (`Northstar Labs`, `sourceSystem: 'crm'`)
- `SourceFile`: `file-demo-001` (`northstar-demo.json`)
- `SourceRecord`s:
  - `support:msg-318` (`2026-10-04T09:30:00Z`): `"Exports fail for large reports with 500 error on the analytics page."`
  - `support:msg-325` (`2026-10-18T14:15:00Z`): `"Still waiting on a fix for large report exports. Critical for quarterly board deck."`
- `Complaint`s: `complaint-001` (`Large report export failure`), `complaint-002` (`Unresolved export timeout escalations`)
- `ProductIssue`: `tracker:ISSUE-1842` (`Export job times out on large reports`, `status: 'open'`, `openedAt: '2026-10-05T12:00:00Z'`)
- `ChurnEvent`: `crm:cancel-021` (`2026-11-02T16:00:00Z`, `statedReason: 'Not provided'`)

### SHA-256 behavior across seed modes

- **Direct graph seed (`packages/graph/src/demo-seed.ts`):** Sets `sha256: null, digestStatus: 'not-computed-demo'` because no source file exists on disk at the graph-package layer.
- **Local API demo seed (`CaseManager.seedDemo` in `apps/local-api/src/case-manager.ts`):** Writes the deterministic `northstar-demo.json` payload bytes to `<caseDir>/sources/file-demo-001`, computes the real SHA-256 digest of those bytes, and updates both `manifest.json` and the `SourceFile` node (`digestStatus: 'verified'`).
- **Offline UI demo fallback (`apps/web/src/demoData.ts`):** Uses `sha256: null` when the local API is offline so the browser never fabricates a cryptographic digest.

## 6. Implemented query example (`documented_issues_before_churn`)

From `packages/graph/src/queries.ts`:

```cypher
MATCH (c:Customer {customerId: $customerId})-[:RAISED]->(complaint:Complaint)
      -[link:TRACKED_AS]->(issue:ProductIssue)
MATCH (complaint)-[:SUPPORTED_BY]->(source:SourceRecord)
OPTIONAL MATCH (c)-[:EXPERIENCED]->(churn:ChurnEvent)
RETURN c.customerId AS customerId,
       c.displayName AS customerName,
       complaint.complaintId AS complaintId,
       complaint.summary AS complaintSummary,
       source.recordId AS sourceRecordId,
       source.sourceType AS sourceType,
       source.occurredAt AS sourceOccurredAt,
       source.text AS sourceText,
       source.sourceFileId AS sourceFileId,
       issue.issueId AS issueId,
       issue.title AS issueTitle,
       issue.status AS issueStatus,
       link.reviewStatus AS linkReviewStatus,
       link.linkMethod AS linkMethod,
       churn.churnEventId AS churnEventId,
       churn.occurredAt AS churnOccurredAt,
       churn.statedReason AS churnStatedReason
ORDER BY sourceOccurredAt ASC
```

Because `NORTHSTAR_DEMO_DATA` does not seed `:Release` or `:SupportInteraction` nodes, running `release_linked_issues` returns rows with null release fields (`OPTIONAL MATCH`) and `support_resolution_timeline` returns 0 rows on the default demo until matching data is imported.

## 7. `EvidenceEnvelope` contract (`packages/contracts/src/index.ts`)

Implemented response shape returned by `POST /api/v1/cases/:caseId/questions` and stored in `findings.jsonl`:

```json
{
  "findingId": "finding-1763510400000",
  "status": "proposed",
  "question": "What documented issues preceded this account churn?",
  "intent": "documented_issues_before_churn",
  "summary": "Imported records indicate 2 complaint(s) linked to issue tracker:ISSUE-1842 (\"Export job times out on large reports\", status: open) prior to recorded churn on 2026-11-02T16:00:00Z.",
  "claims": [
    {
      "text": "Source record support:msg-318 states: \"Exports fail for large reports with 500 error on the analytics page.\"",
      "evidenceRecordIds": ["support:msg-318"]
    }
  ],
  "paths": [
    ["crm:acct-104", "complaint-001", "tracker:ISSUE-1842"]
  ],
  "records": [
    {
      "recordId": "support:msg-318",
      "sourceType": "support_message",
      "occurredAt": "2026-10-04T09:30:00Z",
      "text": "Exports fail for large reports with 500 error on the analytics page.",
      "sourceFileId": "file-demo-001",
      "customerId": "crm:acct-104"
    }
  ],
  "limitations": [
    "The graph demonstrates documented temporal association and reviewed issue links; it does not establish causality.",
    "SHA-256 digests verify source byte integrity relative to ingestion; they do not certify authenticity or legal admissibility.",
    "Analysis is strictly scoped to imported and confirmed case sources."
  ],
  "generatedAt": "2026-11-25T00:00:00.000Z",
  "reviewedAt": "2026-11-25T00:05:00.000Z",
  "userNotes": "Verified against support logs."
}
```

Valid `status` values: `'proposed' | 'accepted' | 'edited' | 'rejected'`. `reviewedAt` and `userNotes` are populated after `POST /api/v1/cases/:caseId/findings/:findingId/review`.

## 8. Schema evolution

- `CURRENT_SCHEMA_VERSION = 1` is recorded in `manifest.json` and on `:Case` nodes.
- Automated forward schema migration scripts, pre-migration auto-backup hooks, and downgrade verification remain **planned** for future schema versions.
