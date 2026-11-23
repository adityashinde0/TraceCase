import { RelateStore } from './relate-store.js';
import { initializeSchema, CURRENT_SCHEMA_VERSION } from './schema.js';

export interface SyntheticDemoData {
  caseId: string;
  caseName: string;
  customer: {
    customerId: string;
    displayName: string;
    sourceSystem: string;
  };
  sourceFile: {
    sourceFileId: string;
    filename: string;
    sha256: null;
    digestStatus: 'not-computed-demo';
    importedAt: string;
    mediaType: string;
    sizeBytes: number;
  };
  records: Array<{
    recordId: string;
    sourceType: string;
    externalId: string;
    occurredAt: string;
    text: string;
  }>;
  complaints: Array<{
    complaintId: string;
    summary: string;
    category: string;
    observedAt: string;
  }>;
  issues: Array<{
    issueId: string;
    title: string;
    status: string;
    openedAt: string;
    closedAt?: string;
  }>;
  churnEvent: {
    churnEventId: string;
    occurredAt: string;
    statedReason: string;
  };
}

export const NORTHSTAR_DEMO_DATA: SyntheticDemoData = {
  caseId: 'case-demo-001',
  caseName: 'Northstar demo',
  customer: {
    customerId: 'crm:acct-104',
    displayName: 'Northstar Labs',
    sourceSystem: 'crm',
  },
  sourceFile: {
    sourceFileId: 'file-demo-001',
    filename: 'northstar-demo.json',
    sha256: null,
    digestStatus: 'not-computed-demo',
    importedAt: '2026-11-19T00:00:00Z',
    mediaType: 'application/json',
    sizeBytes: 1024,
  },
  records: [
    {
      recordId: 'support:msg-318',
      sourceType: 'support_message',
      externalId: 'msg-318',
      occurredAt: '2026-10-04T09:30:00Z',
      text: 'Exports fail for large reports with 500 error on the analytics page.',
    },
    {
      recordId: 'support:msg-325',
      sourceType: 'support_message',
      externalId: 'msg-325',
      occurredAt: '2026-10-18T14:15:00Z',
      text: 'Still waiting on a fix for large report exports. Critical for quarterly board deck.',
    },
  ],
  complaints: [
    {
      complaintId: 'complaint-001',
      summary: 'Large report export failure',
      category: 'export',
      observedAt: '2026-10-04T09:30:00Z',
    },
    {
      complaintId: 'complaint-002',
      summary: 'Unresolved export timeout escalations',
      category: 'export',
      observedAt: '2026-10-18T14:15:00Z',
    },
  ],
  issues: [
    {
      issueId: 'tracker:ISSUE-1842',
      title: 'Export job times out on large reports',
      status: 'open',
      openedAt: '2026-10-05T12:00:00Z',
    },
  ],
  churnEvent: {
    churnEventId: 'crm:cancel-021',
    occurredAt: '2026-11-02T16:00:00Z',
    statedReason: 'Not provided',
  },
};

/**
 * Seeds a deterministic synthetic demo case into a RelateStore.
 * Safe and idempotent: uses MERGE statements so duplicate runs do not create duplicate nodes.
 */
export function seedDemoCase(store: RelateStore, customCaseId?: string): { caseId: string; customerId: string } {
  initializeSchema(store);

  const data = NORTHSTAR_DEMO_DATA;
  const targetCaseId = customCaseId || data.caseId;

  // 1. Case node
  store.query(
    `MERGE (c:Case {caseId: $caseId})
     ON CREATE SET c.name = $name, c.schemaVersion = $schemaVersion, c.createdAt = $now
     RETURN c.caseId AS id`,
    {
      caseId: targetCaseId,
      name: data.caseName,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      now: new Date().toISOString(),
    },
  );

  // 2. Customer
  store.query(
    `MERGE (cust:Customer {customerId: $customerId})
     ON CREATE SET cust.displayName = $displayName, cust.sourceSystem = $sourceSystem
     WITH cust
     MATCH (c:Case {caseId: $caseId})
     MERGE (c)-[:HAS_CUSTOMER]->(cust)`,
    {
      caseId: targetCaseId,
      customerId: data.customer.customerId,
      displayName: data.customer.displayName,
      sourceSystem: data.customer.sourceSystem,
    },
  );

  // 3. SourceFile
  store.query(
    `MERGE (f:SourceFile {sourceFileId: $sourceFileId})
     ON CREATE SET f.filename = $filename, f.sha256 = $sha256, f.digestStatus = $digestStatus,
                   f.importedAt = $importedAt, f.mediaType = $mediaType, f.sizeBytes = $sizeBytes
     WITH f
     MATCH (c:Case {caseId: $caseId})
     MERGE (c)-[:HAS_SOURCE_FILE]->(f)`,
    {
      caseId: targetCaseId,
      sourceFileId: data.sourceFile.sourceFileId,
      filename: data.sourceFile.filename,
      sha256: null,
      digestStatus: data.sourceFile.digestStatus,
      importedAt: data.sourceFile.importedAt,
      mediaType: data.sourceFile.mediaType,
      sizeBytes: data.sourceFile.sizeBytes,
    },
  );

  // 4. Source Records & link to file and customer
  for (const record of data.records) {
    store.query(
      `MERGE (r:SourceRecord {recordId: $recordId})
       ON CREATE SET r.sourceType = $sourceType, r.externalId = $externalId,
                     r.occurredAt = $occurredAt, r.text = $text, r.sourceFileId = $sourceFileId
       WITH r
       MATCH (f:SourceFile {sourceFileId: $sourceFileId}), (cust:Customer {customerId: $customerId})
       MERGE (f)-[:CONTAINS_RECORD]->(r)
       MERGE (r)-[:ABOUT_CUSTOMER]->(cust)`,
      {
        recordId: record.recordId,
        sourceType: record.sourceType,
        externalId: record.externalId,
        occurredAt: record.occurredAt,
        text: record.text,
        sourceFileId: data.sourceFile.sourceFileId,
        customerId: data.customer.customerId,
      },
    );
  }

  // 5. Product Issue
  for (const issue of data.issues) {
    store.query(
      `MERGE (i:ProductIssue {issueId: $issueId})
       ON CREATE SET i.title = $title, i.status = $status, i.openedAt = $openedAt`,
      {
        issueId: issue.issueId,
        title: issue.title,
        status: issue.status,
        openedAt: issue.openedAt,
      },
    );
  }

  // 6. Complaints & links
  for (let idx = 0; idx < data.complaints.length; idx++) {
    const comp = data.complaints[idx];
    const linkedRecord = data.records[idx] || data.records[0];
    const linkedIssue = data.issues[0];

    store.query(
      `MERGE (cp:Complaint {complaintId: $complaintId})
       ON CREATE SET cp.summary = $summary, cp.category = $category, cp.observedAt = $observedAt
       WITH cp
       MATCH (cust:Customer {customerId: $customerId}),
             (rec:SourceRecord {recordId: $recordId}),
             (iss:ProductIssue {issueId: $issueId})
       MERGE (cust)-[:RAISED]->(cp)
       MERGE (cp)-[:SUPPORTED_BY]->(rec)
       MERGE (cp)-[:TRACKED_AS {linkMethod: 'reviewed', reviewStatus: 'confirmed'}]->(iss)`,
      {
        complaintId: comp.complaintId,
        summary: comp.summary,
        category: comp.category,
        observedAt: comp.observedAt,
        customerId: data.customer.customerId,
        recordId: linkedRecord.recordId,
        issueId: linkedIssue.issueId,
      },
    );
  }

  // 7. Churn Event
  store.query(
    `MERGE (ch:ChurnEvent {churnEventId: $churnEventId})
     ON CREATE SET ch.occurredAt = $occurredAt, ch.statedReason = $statedReason
     WITH ch
     MATCH (cust:Customer {customerId: $customerId})
     MERGE (cust)-[:EXPERIENCED]->(ch)`,
    {
      churnEventId: data.churnEvent.churnEventId,
      occurredAt: data.churnEvent.occurredAt,
      statedReason: data.churnEvent.statedReason,
      customerId: data.customer.customerId,
    },
  );

  return {
    caseId: targetCaseId,
    customerId: data.customer.customerId,
  };
}

/**
 * Cleanly reset all data for a caseId in the store.
 */
export function resetCaseData(store: RelateStore, caseId: string): void {
  store.query(
    `MATCH (c:Case {caseId: $caseId})
     OPTIONAL MATCH (c)-[:HAS_CUSTOMER]->(cust:Customer)
     OPTIONAL MATCH (c)-[:HAS_SOURCE_FILE]->(sf:SourceFile)
     OPTIONAL MATCH (sf)-[:CONTAINS_RECORD]->(sr:SourceRecord)
     OPTIONAL MATCH (cust)-[:RAISED]->(cp:Complaint)
     OPTIONAL MATCH (cp)-[:TRACKED_AS]->(pi:ProductIssue)
     OPTIONAL MATCH (cust)-[:EXPERIENCED]->(ce:ChurnEvent)
     DETACH DELETE ce, pi, cp, sr, sf, cust, c`,
    { caseId },
  );
}
