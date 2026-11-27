import {
  EvidenceEnvelope,
  SourceRecord,
  SupportedQueryIntent,
} from '@tracecase/contracts';

export interface DemoRecordDetail {
  recordId: string;
  title: string;
  sourceType: string;
  date: string;
  content: string;
  filename: string;
  sha256: string | null;
}

/**
 * Deterministic synthetic demo records matching packages/graph/src/demo-seed.ts.
 * Offline demo fixtures intentionally have sha256: null (no byte digest computed offline).
 */
export const DEMO_RECORDS_MAP: Record<string, DemoRecordDetail> = {
  'support:msg-318': {
    recordId: 'support:msg-318',
    title: 'Support Message — support:msg-318',
    sourceType: 'support_message',
    date: 'Oct 4, 2026 · 09:30 UTC',
    content: 'Exports fail for large reports with 500 error on the analytics page.',
    filename: 'northstar-demo.json',
    sha256: null,
  },
  'support:msg-325': {
    recordId: 'support:msg-325',
    title: 'Support Message — support:msg-325',
    sourceType: 'support_message',
    date: 'Oct 18, 2026 · 14:15 UTC',
    content: 'Still waiting on a fix for large report exports. Critical for quarterly board deck.',
    filename: 'northstar-demo.json',
    sha256: null,
  },
  'tracker:ISSUE-1842': {
    recordId: 'tracker:ISSUE-1842',
    title: 'Product Issue — tracker:ISSUE-1842',
    sourceType: 'product_issue',
    date: 'Oct 5, 2026 · 12:00 UTC',
    content: 'Export job times out on large reports (Status: open). Linked across multiple customer complaints.',
    filename: 'northstar-demo.json',
    sha256: null,
  },
  'crm:cancel-021': {
    recordId: 'crm:cancel-021',
    title: 'Cancellation Event — crm:cancel-021',
    sourceType: 'churn_event',
    date: 'Nov 2, 2026 · 16:00 UTC',
    content: 'Account cancellation recorded in CRM. Explicit stated reason: Not provided in CRM export.',
    filename: 'northstar-demo.json',
    sha256: null,
  },
  'complaint-001': {
    recordId: 'complaint-001',
    title: 'Customer Complaint — complaint-001',
    sourceType: 'complaint',
    date: 'Oct 4, 2026 · 09:30 UTC',
    content: 'Large report export failure (category: export). Supported by support:msg-318.',
    filename: 'northstar-demo.json',
    sha256: null,
  },
  'complaint-002': {
    recordId: 'complaint-002',
    title: 'Customer Complaint — complaint-002',
    sourceType: 'complaint',
    date: 'Oct 18, 2026 · 14:15 UTC',
    content: 'Unresolved export timeout escalations (category: export). Supported by support:msg-325.',
    filename: 'northstar-demo.json',
    sha256: null,
  },
};

export interface DemoCustomerOption {
  customerId: string;
  label: string;
}

export const DEMO_CUSTOMERS: DemoCustomerOption[] = [
  { customerId: 'crm:acct-104', label: 'Northstar Labs (crm:acct-104)' },
];

const INTENT_KEYWORDS: Record<SupportedQueryIntent, string[]> = {
  documented_issues_before_churn: [
    'churn', 'cancel', 'preceded', 'preceding', 'factor', 'went wrong',
    'full picture', 'happened', 'left', 'terminated', 'lost account', 'why',
  ],
  unresolved_complaint_timeline: [
    'timeline', 'chronolog', 'when', 'history', 'over time', 'submitted',
    'complaints in order', 'list all', 'show all',
  ],
  repeated_linked_issues: [
    'repeat', 'frequent', 'multiple', 'linked issue', 'recurring', 'pattern',
    'again', 'bugs', 'most common', 'appear multiple',
  ],
  release_linked_issues: [
    'release', 'version', 'deploy', 'rollout', 'introduced', 'shipped',
    'upgrade', 'update', 'build',
  ],
  support_resolution_timeline: [
    'support', 'resolution', 'resolved', 'ticket', 'open', 'handled',
    'how long', 'escalat', 'interaction', 'case',
  ],
};

/**
 * Mirrors packages/graph/src/queries.ts matchQuestionIntent for offline demo use.
 */
export function matchDemoIntent(questionText: string): SupportedQueryIntent | null {
  const normalized = questionText.toLowerCase().replace(/\s+/g, ' ').trim();
  if (!normalized) return null;

  let bestIntent: SupportedQueryIntent | null = null;
  let bestScore = 0;

  for (const [intentKey, keywords] of Object.entries(INTENT_KEYWORDS) as [
    SupportedQueryIntent,
    string[],
  ][]) {
    let score = 0;
    for (const kw of keywords) {
      if (normalized.includes(kw)) score++;
    }
    if (score > bestScore) {
      bestScore = score;
      bestIntent = intentKey;
    }
  }

  return bestScore >= 1 ? bestIntent : null;
}

/**
 * Formats ISO-8601 timestamps inside generated prose into readable UTC dates.
 */
export function formatTextDates(text: string): string {
  return text.replace(
    /\b(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::\d{2})?(?:\.\d+)?Z\b/g,
    (_match, year: string, month: string, day: string, hour: string, min: string) => {
      const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day), Number(hour), Number(min)));
      if (Number.isNaN(date.getTime())) return _match;
      const formatted = new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(date);
      return `${formatted} (${hour}:${min} UTC)`;
    },
  );
}

export function formatShortDate(iso?: string): string {
  if (!iso) return 'Date unknown';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(d);
}

export function formatSourceTypeLabel(sourceType: string): string {
  const labels: Record<string, string> = {
    support_message: 'Support message',
    support_record: 'Support record',
    support_ticket: 'Support ticket',
    product_issue: 'Product issue',
    churn_event: 'Churn event',
    complaint: 'Complaint',
  };
  return labels[sourceType] || sourceType.replace(/_/g, ' ');
}

/**
 * Builds an honest synthetic EvidenceEnvelope for offline demo mode.
 * Returns null if the question is outside the 5 allowlisted intents.
 */
export function buildSyntheticEnvelope(
  question: string,
  customerId: string,
): EvidenceEnvelope | null {
  const intent = matchDemoIntent(question);
  if (!intent) return null;

  const baseRecords: SourceRecord[] = [
    {
      recordId: 'support:msg-318',
      sourceType: 'support_message',
      occurredAt: '2026-10-04T09:30:00Z',
      text: 'Exports fail for large reports with 500 error on the analytics page.',
      sourceFileId: 'file-demo-001',
      customerId,
    },
    {
      recordId: 'support:msg-325',
      sourceType: 'support_message',
      occurredAt: '2026-10-18T14:15:00Z',
      text: 'Still waiting on a fix for large report exports. Critical for quarterly board deck.',
      sourceFileId: 'file-demo-001',
      customerId,
    },
  ];

  const churnRecord: SourceRecord = {
    recordId: 'crm:cancel-021',
    sourceType: 'churn_event',
    occurredAt: '2026-11-02T16:00:00Z',
    text: 'Account cancellation recorded in CRM. Explicit stated reason: Not provided in CRM export.',
    sourceFileId: 'file-demo-001',
    customerId,
  };

  if (customerId !== 'crm:acct-104') {
    return {
      findingId: `finding-offline-${Date.now()}`,
      status: 'proposed',
      question,
      intent,
      summary: `No documented records were found for customer "${customerId}" in the offline demo fixture.`,
      claims: [],
      paths: [],
      records: [],
      limitations: [
        'Offline demo fixture contains synthetic records only for customer crm:acct-104 (Northstar Labs).',
        'Absence of evidence in the graph does not prove that issues did not occur outside imported sources.',
      ],
      generatedAt: new Date().toISOString(),
    };
  }

  switch (intent) {
    case 'unresolved_complaint_timeline':
      return {
        findingId: `finding-offline-${Date.now()}`,
        status: 'proposed',
        question,
        intent,
        summary: `Timeline includes 2 documented complaint events for ${customerId} prior to cancellation on Nov 2, 2026.`,
        claims: [
          {
            text: 'Source record support:msg-318 states: "Exports fail for large reports with 500 error on the analytics page."',
            evidenceRecordIds: ['support:msg-318'],
          },
          {
            text: 'Source record support:msg-325 states: "Still waiting on a fix for large report exports. Critical for quarterly board deck."',
            evidenceRecordIds: ['support:msg-325'],
          },
        ],
        paths: [
          [customerId, 'complaint-001', 'tracker:ISSUE-1842'],
          [customerId, 'complaint-002', 'tracker:ISSUE-1842'],
        ],
        records: [...baseRecords, churnRecord],
        limitations: [
          'The graph demonstrates documented temporal association and reviewed issue links; it does not establish causality.',
          'Offline demo fixture: SHA-256 file digest verification requires the local API service.',
        ],
        generatedAt: new Date().toISOString(),
      };

    case 'repeated_linked_issues':
      return {
        findingId: `finding-offline-${Date.now()}`,
        status: 'proposed',
        question,
        intent,
        summary: `Identified tracker:ISSUE-1842 ("Export job times out on large reports", status: open) linked across 2 complaint records for ${customerId}.`,
        claims: [
          {
            text: 'Both complaint-001 (support:msg-318) and complaint-002 (support:msg-325) are linked via reviewed TRACKED_AS edges to tracker:ISSUE-1842.',
            evidenceRecordIds: ['support:msg-318', 'support:msg-325'],
          },
        ],
        paths: [
          [customerId, 'complaint-001', 'tracker:ISSUE-1842'],
          [customerId, 'complaint-002', 'tracker:ISSUE-1842'],
        ],
        records: baseRecords,
        limitations: [
          'Recurring issue linkage shows multiple complaints referencing one open engineering issue; it does not establish root-cause weight.',
          'Offline demo fixture: SHA-256 file digest verification requires the local API service.',
        ],
        generatedAt: new Date().toISOString(),
      };

    case 'release_linked_issues':
      return {
        findingId: `finding-offline-${Date.now()}`,
        status: 'proposed',
        question,
        intent,
        summary: `Found 2 complaints linked to tracker:ISSUE-1842 for ${customerId}, but no Release node is linked to this issue in the current case data.`,
        claims: [
          {
            text: 'Complaints reference tracker:ISSUE-1842, with no INTRODUCED_IN relationship to a Release entity recorded in the synthetic demo fixture.',
            evidenceRecordIds: ['support:msg-318', 'support:msg-325'],
          },
        ],
        paths: [
          [customerId, 'complaint-001', 'tracker:ISSUE-1842'],
          [customerId, 'complaint-002', 'tracker:ISSUE-1842'],
        ],
        records: baseRecords,
        limitations: [
          'Evidence incomplete: release metadata has not been imported or linked to tracker:ISSUE-1842 in this demo fixture.',
          'Import release records via Ingest & Provenance with the local API running to trace release associations.',
        ],
        generatedAt: new Date().toISOString(),
      };

    case 'support_resolution_timeline':
      return {
        findingId: `finding-offline-${Date.now()}`,
        status: 'proposed',
        question,
        intent,
        summary: `No standalone SupportInteraction resolution records exist in the demo fixture for ${customerId}; 2 support messages reference open issue tracker:ISSUE-1842 without a recorded fix.`,
        claims: [
          {
            text: 'support:msg-325 (Oct 18, 2026) documents the customer still waiting on a fix 14 days after support:msg-318.',
            evidenceRecordIds: ['support:msg-318', 'support:msg-325'],
          },
        ],
        paths: [
          [customerId, 'complaint-001', 'tracker:ISSUE-1842'],
          [customerId, 'complaint-002', 'tracker:ISSUE-1842'],
        ],
        records: baseRecords,
        limitations: [
          'Evidence incomplete: no SupportInteraction nodes or resolution timestamps are present in the synthetic demo fixture.',
          'Offline demo fixture: start the local API and import support interaction logs for full resolution tracking.',
        ],
        generatedAt: new Date().toISOString(),
      };

    case 'documented_issues_before_churn':
    default:
      return {
        findingId: `finding-offline-${Date.now()}`,
        status: 'proposed',
        question,
        intent: 'documented_issues_before_churn',
        summary: `Imported records indicate 2 complaint(s) linked to issue tracker:ISSUE-1842 ("Export job times out on large reports", status: open) prior to recorded churn on 2026-11-02T16:00:00Z.`,
        claims: [
          {
            text: 'Source record support:msg-318 states: "Exports fail for large reports with 500 error on the analytics page."',
            evidenceRecordIds: ['support:msg-318'],
          },
          {
            text: 'Source record support:msg-325 states: "Still waiting on a fix for large report exports. Critical for quarterly board deck."',
            evidenceRecordIds: ['support:msg-325'],
          },
        ],
        paths: [
          [customerId, 'complaint-001', 'tracker:ISSUE-1842'],
          [customerId, 'complaint-002', 'tracker:ISSUE-1842'],
        ],
        records: [...baseRecords, churnRecord],
        limitations: [
          'The graph demonstrates documented temporal association and reviewed issue links; it does not establish causality.',
          'CRM cancellation record crm:cancel-021 lists stated reason as "Not provided"; temporal association precedes cancellation.',
          'Offline demo fixture: SHA-256 file digest verification requires the local API service.',
        ],
        generatedAt: new Date().toISOString(),
      };
  }
}

export const DEMO_CYPHER_TEMPLATES: Record<string, string> = {
  documented_issues_before_churn: `MATCH (c:Customer {customerId: $customerId})-[:RAISED]->(complaint:Complaint)
      -[link:TRACKED_AS]->(issue:ProductIssue)
MATCH (complaint)-[:SUPPORTED_BY]->(source:SourceRecord)
OPTIONAL MATCH (c)-[:EXPERIENCED]->(churn:ChurnEvent)
WITH c, complaint, link, issue, source, churn
WHERE churn.occurredAt IS NULL OR complaint.observedAt IS NULL OR complaint.observedAt <= churn.occurredAt
RETURN c.customerId, complaint.summary, source.recordId, issue.issueId, churn.occurredAt
ORDER BY source.occurredAt ASC`,
  unresolved_complaint_timeline: `MATCH (c:Customer {customerId: $customerId})-[:RAISED]->(complaint:Complaint)
MATCH (complaint)-[:SUPPORTED_BY]->(source:SourceRecord)
OPTIONAL MATCH (complaint)-[link:TRACKED_AS]->(issue:ProductIssue)
RETURN c.customerId, complaint.summary, source.recordId, issue.title
ORDER BY source.occurredAt ASC`,
  repeated_linked_issues: `MATCH (c:Customer {customerId: $customerId})-[:RAISED]->(complaint:Complaint)
MATCH (complaint)-[:TRACKED_AS]->(issue:ProductIssue)
MATCH (complaint)-[:SUPPORTED_BY]->(source:SourceRecord)
RETURN issue.issueId, issue.title, count(complaint) AS complaintCount
ORDER BY complaintCount DESC`,
  release_linked_issues: `MATCH (c:Customer {customerId: $customerId})-[:RAISED]->(complaint:Complaint)
MATCH (complaint)-[:TRACKED_AS]->(issue:ProductIssue)
MATCH (issue)-[:INTRODUCED_IN]->(release:Release)
MATCH (complaint)-[:SUPPORTED_BY]->(source:SourceRecord)
RETURN release.version, issue.title, source.text
ORDER BY release.releasedAt ASC`,
  support_resolution_timeline: `MATCH (c:Customer {customerId: $customerId})-[:HAD_INTERACTION]->(interaction:SupportInteraction)
MATCH (interaction)-[:SUPPORTED_BY]->(source:SourceRecord)
OPTIONAL MATCH (interaction)-[:ESCALATED_TO]->(issue:ProductIssue)
RETURN interaction.interactionId, interaction.status, source.text, issue.title
ORDER BY interaction.openedAt ASC`,
};
