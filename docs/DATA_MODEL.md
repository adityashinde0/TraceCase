# Data Model: TraceCase Graph

**Status:** Proposed v1 model  
**Last reviewed:** 2026-11-20

## 1. Modeling rules

- Model business entities and source records separately. A source record is the provenance anchor; a complaint or issue is a normalized interpretation.
- Every normalized assertion must be traceable to one or more `SourceRecord` nodes.
- Keep source-scoped IDs and import IDs stable; do not rely on Relate internal element IDs as business identifiers.
- Store timestamps as normalized ISO 8601 strings in v1 unless the chosen Relate client/date handling has been implemented and validated. Preserve the original timestamp text and timezone interpretation in source metadata.
- Distinguish observations from interpretations. `SourceRecord` contains what was imported; `Finding` contains a reviewed interpretation.
- Do not store unnecessary personal data. Prefer business account identifiers and redact contact details in the UI where possible.

## 2. Core labels

| Label | Purpose | Example properties |
|---|---|---|
| `Case` | Investigation workspace | `caseId`, `name`, `createdAt`, `schemaVersion` |
| `Customer` | Business account in scope | `customerId`, `displayName`, `sourceSystem` |
| `SourceFile` | Imported original file | `sourceFileId`, `filename`, `sha256`, `importedAt`, `mediaType`, `sizeBytes` |
| `SourceRecord` | One message, ticket, event, or row from a source | `recordId`, `sourceType`, `externalId`, `occurredAt`, `text`, `sourceFileId` |
| `Complaint` | Normalized product/service complaint | `complaintId`, `summary`, `category`, `observedAt` |
| `SupportInteraction` | Support action or response | `interactionId`, `channel`, `summary`, `occurredAt` |
| `ProductIssue` | Issue or defect record | `issueId`, `title`, `status`, `openedAt`, `closedAt` |
| `Release` | Product release or remediation event | `releaseId`, `version`, `releasedAt`, `summary` |
| `ChurnEvent` | Account cancellation/non-renewal event | `churnEventId`, `occurredAt`, `statedReason` |
| `Finding` | Proposed or reviewed answer | `findingId`, `question`, `summary`, `status`, `createdAt`, `reviewedAt` |

## 3. Relationships

| Relationship | Direction | Meaning |
|---|---|---|
| `HAS_CUSTOMER` | `(Case)-[:HAS_CUSTOMER]->(Customer)` | Account is in this case |
| `HAS_SOURCE_FILE` | `(Case)-[:HAS_SOURCE_FILE]->(SourceFile)` | Original file was imported into the case |
| `CONTAINS_RECORD` | `(SourceFile)-[:CONTAINS_RECORD]->(SourceRecord)` | Record came from this file |
| `ABOUT_CUSTOMER` | `(SourceRecord)-[:ABOUT_CUSTOMER]->(Customer)` | Source record concerns this account |
| `SUPPORTED_BY` | `(Complaint|SupportInteraction|ProductIssue|ChurnEvent|Finding)-[:SUPPORTED_BY]->(SourceRecord)` | Assertion is grounded in source record |
| `RAISED` | `(Customer)-[:RAISED]->(Complaint)` | Customer raised a complaint |
| `TRACKED_AS` | `(Complaint)-[:TRACKED_AS]->(ProductIssue)` | Complaint is linked to an issue, with link provenance if known |
| `RESPONDED_WITH` | `(Complaint)-[:RESPONDED_WITH]->(SupportInteraction)` | Support response addresses a complaint |
| `MENTIONS_ISSUE` | `(SourceRecord)-[:MENTIONS_ISSUE]->(ProductIssue)` | Source record references an issue |
| `FIXED_IN` | `(ProductIssue)-[:FIXED_IN]->(Release)` | Issue was reported as fixed in release |
| `EXPERIENCED` | `(Customer)-[:EXPERIENCED]->(ChurnEvent)` | Customer churn event occurred |
| `CONSIDERED_FOR` | `(Finding)-[:CONSIDERED_FOR]->(Customer)` | Finding concerns the customer |
| `CITES` | `(Finding)-[:CITES]->(SourceRecord)` | Finding cites exact source records |

`TRACKED_AS` and similar semantic links must carry evidence metadata or point to a `SourceRecord` through `SUPPORTED_BY`. An inferred link must be marked `linkMethod: "inferred"`, carry an explanation and review status, and must not appear as a confirmed fact by default.

## 4. Identity, uniqueness, and deduplication

Use application-created stable IDs:

- `caseId`: random UUID.
- `sourceFileId`: random UUID for each imported file instance.
- `recordId`: source-system namespace plus stable external record identifier where available; otherwise a deterministic hash of the normalized record key plus source file ID.
- Domain IDs (`customerId`, `issueId`): source namespace plus external key.

Never merge two customers only because display names match. Candidate identity matches require a review step. Enforce uniqueness using application checks and Relate constraints only after confirming the selected Relate version and constraint behavior in an integration spike.

## 5. Example synthetic case

Fictional account: **Northstar Labs**.

1. A source email says report exports fail for large datasets.
2. The email is linked to a support complaint record.
3. The complaint is linked to issue `ISSUE-1842`; the issue remains open during the renewal window.
4. A cancellation event is recorded later and cites a stated reason only if the imported source explicitly contains it.
5. A finding may state that the records show a complaint linked to an unresolved issue before cancellation. It must not overstate that the issue caused churn unless source evidence explicitly establishes that causal claim.

This fictional example is a demo fixture, not a claim about a real customer.

## 6. Example seed query

Cypher below is an illustrative Relate-compatible pattern using common `CREATE`/`MATCH` constructs. Validate every query against the pinned Relate release during implementation; Relate's Cypher dialect is not identical to every Neo4j server version.

```cypher
CREATE
  (case:Case {caseId: 'case-demo-001', name: 'Northstar demo', schemaVersion: 1}),
  (customer:Customer {customerId: 'crm:acct-104', displayName: 'Northstar Labs'}),
  (file:SourceFile {sourceFileId: 'file-demo-001', filename: 'northstar-demo.json', sha256: null, digestStatus: 'not-computed-demo', importedAt: '2026-11-19T00:00:00Z'}),
  (record:SourceRecord {recordId: 'support:msg-318', sourceType: 'support_message', externalId: 'msg-318', occurredAt: '2026-10-04T09:30:00Z', text: 'Exports fail for large reports.'}),
  (complaint:Complaint {complaintId: 'complaint-001', summary: 'Large report export failure', category: 'export'}),
  (issue:ProductIssue {issueId: 'tracker:ISSUE-1842', title: 'Export job times out on large reports', status: 'open', openedAt: '2026-10-05T12:00:00Z'}),
  (churn:ChurnEvent {churnEventId: 'crm:cancel-021', occurredAt: '2026-11-02T16:00:00Z', statedReason: 'Not provided'}),
  (case)-[:HAS_CUSTOMER]->(customer),
  (case)-[:HAS_SOURCE_FILE]->(file),
  (file)-[:CONTAINS_RECORD]->(record),
  (record)-[:ABOUT_CUSTOMER]->(customer),
  (complaint)-[:SUPPORTED_BY]->(record),
  (customer)-[:RAISED]->(complaint),
  (complaint)-[:TRACKED_AS {linkMethod: 'reviewed', reviewStatus: 'confirmed'}]->(issue),
  (customer)-[:EXPERIENCED]->(churn)
```

The synthetic fixture has no original source bytes, so it deliberately has no digest. Production import code must calculate a digest from the exact bytes of an actual retained source file. A fixture must not masquerade as a hashed original.

## 7. Example evidence query

```cypher
MATCH (c:Customer {customerId: $customerId})-[:RAISED]->(complaint:Complaint)
      -[link:TRACKED_AS]->(issue:ProductIssue)
MATCH (complaint)-[:SUPPORTED_BY]->(source:SourceRecord)
RETURN c.customerId AS customerId,
       c.displayName AS customerName,
       complaint.complaintId AS complaintId,
       complaint.summary AS complaint,
       source.recordId AS sourceRecordId,
       source.occurredAt AS sourceOccurredAt,
       source.text AS sourceText,
       issue.issueId AS issueId,
       issue.title AS issueTitle,
       issue.status AS issueStatus,
       link.reviewStatus AS linkReviewStatus
ORDER BY sourceOccurredAt
```

The application should map returned fields to typed response DTOs and include source record IDs. Do not build the graph view from a separate hard-coded dataset when a Relate query can provide the actual result graph.

## 8. Finding and evidence envelope

Proposed response contract:

```json
{
  "findingId": "finding-uuid",
  "status": "proposed",
  "question": "What documented issues preceded this account's churn?",
  "summary": "The imported records show a complaint about large report exports linked to issue ISSUE-1842, which was marked open before the recorded cancellation.",
  "claims": [
    {
      "text": "A support message reported export failures for large reports.",
      "evidenceRecordIds": ["support:msg-318"]
    }
  ],
  "paths": [
    ["crm:acct-104", "complaint-001", "tracker:ISSUE-1842"]
  ],
  "limitations": [
    "The records show timing and a reviewed issue link; they do not establish that the issue caused churn."
  ],
  "generatedAt": "2026-11-19T00:00:00Z"
}
```

## 9. Schema evolution

- Keep a `schemaVersion` in case metadata.
- Use explicit, idempotent migrations that run before the application accepts writes.
- Back up before migration and show a recoverable error if migration fails.
- Do not silently rename labels, relationships, or properties.
- Test migrations against copied stores and verify downgrade/restore strategy before release.
