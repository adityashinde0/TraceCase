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
    sha256: string | null;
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
    recordId?: string;
    issueId?: string;
  }>;
  issues: Array<{
    issueId: string;
    title: string;
    status: string;
    openedAt: string;
    closedAt?: string;
    releaseId?: string;
  }>;
  release?: {
    releaseId: string;
    version: string;
    releasedAt: string;
  } | null;
  churnEvent?: {
    churnEventId: string;
    occurredAt: string;
    statedReason: string;
  } | null;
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
    importedAt: '2026-10-04T09:30:00Z',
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
      recordId: 'support:msg-318',
      issueId: 'tracker:ISSUE-1842',
    },
    {
      complaintId: 'complaint-002',
      summary: 'Unresolved export timeout escalations',
      category: 'export',
      observedAt: '2026-10-18T14:15:00Z',
      recordId: 'support:msg-325',
      issueId: 'tracker:ISSUE-1842',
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

export const HELIOS_DEMO_DATA: SyntheticDemoData = {
  caseId: 'case-beta',
  caseName: 'Helios Cloud — SLA & API Outages',
  customer: {
    customerId: 'crm:acct-205',
    displayName: 'Helios Cloud',
    sourceSystem: 'crm',
  },
  sourceFile: {
    sourceFileId: 'file-demo-002',
    filename: 'helios-sla-demo.json',
    sha256: null,
    digestStatus: 'not-computed-demo',
    importedAt: '2026-09-14T08:15:00Z',
    mediaType: 'application/json',
    sizeBytes: 1536,
  },
  records: [
    {
      recordId: 'support:msg-412',
      sourceType: 'support_message',
      externalId: 'msg-412',
      occurredAt: '2026-09-14T08:15:00Z',
      text: 'Gateway 504 Timeout during morning load spikes (8am - 10am UTC).',
    },
    {
      recordId: 'support:msg-420',
      sourceType: 'support_message',
      externalId: 'msg-420',
      occurredAt: '2026-09-22T11:30:00Z',
      text: 'Webhook delivery dropped 35% of events during billing reconciliation.',
    },
    {
      recordId: 'support:msg-435',
      sourceType: 'support_message',
      externalId: 'msg-435',
      occurredAt: '2026-10-02T16:45:00Z',
      text: 'Edge TLS handshake resets on custom API domains causing intermittent disconnects.',
    },
  ],
  complaints: [
    {
      complaintId: 'complaint-101',
      summary: 'API Gateway Timeout Spikes',
      category: 'infrastructure',
      observedAt: '2026-09-14T08:15:00Z',
      recordId: 'support:msg-412',
      issueId: 'tracker:ISSUE-2104',
    },
    {
      complaintId: 'complaint-102',
      summary: 'Webhook Event Delivery Loss',
      category: 'webhooks',
      observedAt: '2026-09-22T11:30:00Z',
      recordId: 'support:msg-420',
      issueId: 'tracker:ISSUE-2108',
    },
    {
      complaintId: 'complaint-103',
      summary: 'Edge TLS Resets on Custom Domains',
      category: 'network',
      observedAt: '2026-10-02T16:45:00Z',
      recordId: 'support:msg-435',
      issueId: 'tracker:ISSUE-2104',
    },
  ],
  issues: [
    {
      issueId: 'tracker:ISSUE-2104',
      title: 'API gateway proxy timeout threshold exceeded under load',
      status: 'in_progress',
      openedAt: '2026-09-15T09:00:00Z',
    },
    {
      issueId: 'tracker:ISSUE-2108',
      title: 'Webhook worker queue exhaustion on retry storm',
      status: 'closed',
      openedAt: '2026-09-23T14:00:00Z',
      closedAt: '2026-09-28T18:00:00Z',
    },
  ],
  churnEvent: null, // Active customer undergoing SLA review; 0 churn events
};

export const APEX_DEMO_DATA: SyntheticDemoData = {
  caseId: 'case-gamma',
  caseName: 'Apex Logistics — Release Defect Post-Mortem',
  customer: {
    customerId: 'crm:acct-309',
    displayName: 'Apex Logistics',
    sourceSystem: 'crm',
  },
  sourceFile: {
    sourceFileId: 'file-demo-003',
    filename: 'apex-postmortem-demo.json',
    sha256: null,
    digestStatus: 'not-computed-demo',
    importedAt: '2026-10-14T10:00:00Z',
    mediaType: 'application/json',
    sizeBytes: 1280,
  },
  records: [
    {
      recordId: 'support:msg-501',
      sourceType: 'support_message',
      externalId: 'msg-501',
      occurredAt: '2026-10-14T10:00:00Z',
      text: 'Fleet route dispatch calculations throwing overflow errors immediately following v2.4 upgrade.',
    },
    {
      recordId: 'support:msg-515',
      sourceType: 'support_message',
      externalId: 'msg-515',
      occurredAt: '2026-10-21T15:20:00Z',
      text: 'Carrier fleet telematics sync permanently stuck in pending state.',
    },
  ],
  complaints: [
    {
      complaintId: 'complaint-201',
      summary: 'Route dispatch calculation overflow regression',
      category: 'dispatch',
      observedAt: '2026-10-14T10:00:00Z',
      recordId: 'support:msg-501',
      issueId: 'tracker:ISSUE-1950',
    },
    {
      complaintId: 'complaint-202',
      summary: 'Carrier fleet telematics sync desync',
      category: 'telematics',
      observedAt: '2026-10-21T15:20:00Z',
      recordId: 'support:msg-515',
      issueId: 'tracker:ISSUE-1950',
    },
  ],
  issues: [
    {
      issueId: 'tracker:ISSUE-1950',
      title: 'Routing optimizer integer overflow on fleet clusters',
      status: 'open',
      openedAt: '2026-10-15T08:30:00Z',
      releaseId: 'release:v2.4.0',
    },
  ],
  release: {
    releaseId: 'release:v2.4.0',
    version: 'v2.4.0',
    releasedAt: '2026-10-12T00:00:00Z',
  },
  churnEvent: {
    churnEventId: 'crm:cancel-035',
    occurredAt: '2026-11-05T17:00:00Z',
    statedReason: 'Route dispatch regression forced migration',
  },
};

export const DEMO_DATASETS: Record<string, SyntheticDemoData> = {
  'case-alpha': NORTHSTAR_DEMO_DATA,
  'case-beta': HELIOS_DEMO_DATA,
  'case-gamma': APEX_DEMO_DATA,
};

export function getDemoDataForCase(caseId: string): SyntheticDemoData {
  if (caseId === 'case-beta' || caseId.toLowerCase().includes('helios')) {
    return HELIOS_DEMO_DATA;
  }
  if (caseId === 'case-gamma' || caseId.toLowerCase().includes('apex')) {
    return APEX_DEMO_DATA;
  }
  return NORTHSTAR_DEMO_DATA;
}

/**
 * Seeds a deterministic synthetic demo case into a RelateStore.
 * Safe and idempotent: uses MERGE statements so duplicate runs do not create duplicate nodes.
 */
export function seedDemoCase(
  store: RelateStore,
  customCaseId?: string,
  customData?: SyntheticDemoData,
): { caseId: string; customerId: string } {
  initializeSchema(store);

  const data = customData || (customCaseId ? getDemoDataForCase(customCaseId) : NORTHSTAR_DEMO_DATA);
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

  // 5. Release (if present)
  if (data.release) {
    store.query(
      `MERGE (rel:Release {releaseId: $releaseId})
       ON CREATE SET rel.version = $version, rel.releasedAt = $releasedAt`,
      {
        releaseId: data.release.releaseId,
        version: data.release.version,
        releasedAt: data.release.releasedAt,
      },
    );
  }

  // 6. Product Issues & optional release linkage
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

    if (issue.releaseId) {
      store.query(
        `MATCH (i:ProductIssue {issueId: $issueId}), (rel:Release {releaseId: $releaseId})
         MERGE (i)-[:INTRODUCED_IN]->(rel)`,
        {
          issueId: issue.issueId,
          releaseId: issue.releaseId,
        },
      );
    }
  }

  // 7. Complaints & links
  for (let idx = 0; idx < data.complaints.length; idx++) {
    const comp = data.complaints[idx];
    const linkedRecordId =
      comp.recordId || (data.records[idx] ? data.records[idx].recordId : data.records[0].recordId);
    const linkedIssueId =
      comp.issueId || (data.issues[idx] ? data.issues[idx].issueId : data.issues[0].issueId);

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
        recordId: linkedRecordId,
        issueId: linkedIssueId,
      },
    );
  }

  // 8. Churn Event (if present)
  if (data.churnEvent) {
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
  }

  // 9. Support Interactions (for support message/ticket records)
  for (let idx = 0; idx < data.records.length; idx++) {
    const rec = data.records[idx];
    if (rec.sourceType === 'support_message' || rec.sourceType === 'support_ticket') {
      const interactionId = `interaction-${targetCaseId}-${idx + 1}`;
      const linkedComp = data.complaints[idx] || data.complaints[0];
      const linkedIssueId =
        linkedComp?.issueId || (data.issues[idx] ? data.issues[idx].issueId : data.issues[0]?.issueId);

      store.query(
        `MERGE (si:SupportInteraction {interactionId: $interactionId})
         ON CREATE SET si.interactionId = $interactionId, si.channel = 'support', si.status = 'open',
                       si.occurredAt = $occurredAt, si.summary = $summary
         WITH si
         MATCH (cust:Customer {customerId: $customerId}), (sr:SourceRecord {recordId: $recordId})
         MERGE (cust)-[:HAD_INTERACTION]->(si)
         MERGE (si)-[:SUPPORTED_BY]->(sr)`,
        {
          interactionId,
          occurredAt: rec.occurredAt,
          summary: rec.text.slice(0, 100),
          customerId: data.customer.customerId,
          recordId: rec.recordId,
        },
      );

      if (linkedIssueId) {
        store.query(
          `MATCH (si:SupportInteraction {interactionId: $interactionId}), (iss:ProductIssue {issueId: $issueId})
           MERGE (si)-[:ESCALATED_TO]->(iss)`,
          {
            interactionId,
            issueId: linkedIssueId,
          },
        );
      }
    }
  }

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
     OPTIONAL MATCH (cust)-[:HAD_INTERACTION]->(si:SupportInteraction)
     OPTIONAL MATCH (cp)-[:TRACKED_AS]->(pi:ProductIssue)
     OPTIONAL MATCH (pi)-[:INTRODUCED_IN]->(rel:Release)
     OPTIONAL MATCH (cust)-[:EXPERIENCED]->(ce:ChurnEvent)
     DETACH DELETE ce, rel, si, pi, cp, sr, sf, cust, c`,
    { caseId },
  );
}
