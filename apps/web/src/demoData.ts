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
  // ─── Case 1: Northstar Labs (crm:acct-104) ──────────────────────────────────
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
  'interaction-case-alpha-1': {
    recordId: 'interaction-case-alpha-1',
    title: 'Support Interaction — interaction-case-alpha-1',
    sourceType: 'support_interaction',
    date: 'Oct 4, 2026 · 09:30 UTC',
    content: 'Export failure reported. Status: open. Escalated to tracker:ISSUE-1842.',
    filename: 'northstar-demo.json',
    sha256: null,
  },
  'interaction-case-alpha-2': {
    recordId: 'interaction-case-alpha-2',
    title: 'Support Interaction — interaction-case-alpha-2',
    sourceType: 'support_interaction',
    date: 'Oct 18, 2026 · 14:15 UTC',
    content: 'Follow-up regarding unresolved export timeout. Status: open.',
    filename: 'northstar-demo.json',
    sha256: null,
  },
  'interaction-case-beta-1': {
    recordId: 'interaction-case-beta-1',
    title: 'Support Interaction — interaction-case-beta-1',
    sourceType: 'support_interaction',
    date: 'Sep 14, 2026 · 08:15 UTC',
    content: 'Gateway 504 timeout reported during load spikes. Status: open.',
    filename: 'helios-sla-demo.json',
    sha256: null,
  },
  'interaction-case-beta-2': {
    recordId: 'interaction-case-beta-2',
    title: 'Support Interaction — interaction-case-beta-2',
    sourceType: 'support_interaction',
    date: 'Sep 22, 2026 · 11:30 UTC',
    content: 'Webhook delivery dropped events investigation. Status: open.',
    filename: 'helios-sla-demo.json',
    sha256: null,
  },
  'interaction-case-beta-3': {
    recordId: 'interaction-case-beta-3',
    title: 'Support Interaction — interaction-case-beta-3',
    sourceType: 'support_interaction',
    date: 'Oct 2, 2026 · 16:45 UTC',
    content: 'Edge TLS handshake resets investigation. Status: open.',
    filename: 'helios-sla-demo.json',
    sha256: null,
  },
  'interaction-case-gamma-1': {
    recordId: 'interaction-case-gamma-1',
    title: 'Support Interaction — interaction-case-gamma-1',
    sourceType: 'support_interaction',
    date: 'Oct 14, 2026 · 10:00 UTC',
    content: 'Fleet route dispatch calculation regression report. Status: open.',
    filename: 'apex-postmortem-demo.json',
    sha256: null,
  },
  'interaction-case-gamma-2': {
    recordId: 'interaction-case-gamma-2',
    title: 'Support Interaction — interaction-case-gamma-2',
    sourceType: 'support_interaction',
    date: 'Oct 21, 2026 · 15:20 UTC',
    content: 'Carrier fleet telematics sync desync report. Status: open.',
    filename: 'apex-postmortem-demo.json',
    sha256: null,
  },

  // ─── Case 2: Helios Cloud (crm:acct-205) ────────────────────────────────────
  'support:msg-412': {
    recordId: 'support:msg-412',
    title: 'Support Message — support:msg-412',
    sourceType: 'support_message',
    date: 'Sep 14, 2026 · 08:15 UTC',
    content: 'Gateway 504 Timeout during morning load spikes (8am - 10am UTC).',
    filename: 'helios-sla-demo.json',
    sha256: null,
  },
  'support:msg-420': {
    recordId: 'support:msg-420',
    title: 'Support Message — support:msg-420',
    sourceType: 'support_message',
    date: 'Sep 22, 2026 · 11:30 UTC',
    content: 'Webhook delivery dropped 35% of events during billing reconciliation.',
    filename: 'helios-sla-demo.json',
    sha256: null,
  },
  'support:msg-435': {
    recordId: 'support:msg-435',
    title: 'Support Message — support:msg-435',
    sourceType: 'support_message',
    date: 'Oct 2, 2026 · 16:45 UTC',
    content: 'Edge TLS handshake resets on custom API domains causing intermittent disconnects.',
    filename: 'helios-sla-demo.json',
    sha256: null,
  },
  'tracker:ISSUE-2104': {
    recordId: 'tracker:ISSUE-2104',
    title: 'Product Issue — tracker:ISSUE-2104',
    sourceType: 'product_issue',
    date: 'Sep 15, 2026 · 09:00 UTC',
    content: 'API gateway proxy timeout threshold exceeded under load (Status: in_progress).',
    filename: 'helios-sla-demo.json',
    sha256: null,
  },
  'tracker:ISSUE-2108': {
    recordId: 'tracker:ISSUE-2108',
    title: 'Product Issue — tracker:ISSUE-2108',
    sourceType: 'product_issue',
    date: 'Sep 23, 2026 · 14:00 UTC',
    content: 'Webhook worker queue exhaustion on retry storm (Status: closed).',
    filename: 'helios-sla-demo.json',
    sha256: null,
  },
  'complaint-101': {
    recordId: 'complaint-101',
    title: 'Customer Complaint — complaint-101',
    sourceType: 'complaint',
    date: 'Sep 14, 2026 · 08:15 UTC',
    content: 'API Gateway Timeout Spikes (category: infrastructure). Supported by support:msg-412.',
    filename: 'helios-sla-demo.json',
    sha256: null,
  },
  'complaint-102': {
    recordId: 'complaint-102',
    title: 'Customer Complaint — complaint-102',
    sourceType: 'complaint',
    date: 'Sep 22, 2026 · 11:30 UTC',
    content: 'Webhook Event Delivery Loss (category: webhooks). Supported by support:msg-420.',
    filename: 'helios-sla-demo.json',
    sha256: null,
  },
  'complaint-103': {
    recordId: 'complaint-103',
    title: 'Customer Complaint — complaint-103',
    sourceType: 'complaint',
    date: 'Oct 2, 2026 · 16:45 UTC',
    content: 'Edge TLS Resets on Custom Domains (category: network). Supported by support:msg-435.',
    filename: 'helios-sla-demo.json',
    sha256: null,
  },

  // ─── Case 3: Apex Logistics (crm:acct-309) ──────────────────────────────────
  'support:msg-501': {
    recordId: 'support:msg-501',
    title: 'Support Message — support:msg-501',
    sourceType: 'support_message',
    date: 'Oct 14, 2026 · 10:00 UTC',
    content: 'Fleet route dispatch calculations throwing overflow errors immediately following v2.4 upgrade.',
    filename: 'apex-postmortem-demo.json',
    sha256: null,
  },
  'support:msg-515': {
    recordId: 'support:msg-515',
    title: 'Support Message — support:msg-515',
    sourceType: 'support_message',
    date: 'Oct 21, 2026 · 15:20 UTC',
    content: 'Carrier fleet telematics sync permanently stuck in pending state.',
    filename: 'apex-postmortem-demo.json',
    sha256: null,
  },
  'tracker:ISSUE-1950': {
    recordId: 'tracker:ISSUE-1950',
    title: 'Product Issue — tracker:ISSUE-1950',
    sourceType: 'product_issue',
    date: 'Oct 15, 2026 · 08:30 UTC',
    content: 'Routing optimizer integer overflow on fleet clusters (Status: open). Introduced in Release v2.4.0.',
    filename: 'apex-postmortem-demo.json',
    sha256: null,
  },
  'release:v2.4.0': {
    recordId: 'release:v2.4.0',
    title: 'Software Release — v2.4.0',
    sourceType: 'release',
    date: 'Oct 12, 2026 · 00:00 UTC',
    content: 'Production Release v2.4.0 deployed with cluster route recalculation engine update.',
    filename: 'apex-postmortem-demo.json',
    sha256: null,
  },
  'crm:cancel-035': {
    recordId: 'crm:cancel-035',
    title: 'Cancellation Event — crm:cancel-035',
    sourceType: 'churn_event',
    date: 'Nov 5, 2026 · 17:00 UTC',
    content: 'Account cancellation recorded in CRM. Explicit stated reason: Route dispatch regression forced migration.',
    filename: 'apex-postmortem-demo.json',
    sha256: null,
  },
  'complaint-201': {
    recordId: 'complaint-201',
    title: 'Customer Complaint — complaint-201',
    sourceType: 'complaint',
    date: 'Oct 14, 2026 · 10:00 UTC',
    content: 'Route dispatch calculation overflow regression (category: dispatch). Supported by support:msg-501.',
    filename: 'apex-postmortem-demo.json',
    sha256: null,
  },
  'complaint-202': {
    recordId: 'complaint-202',
    title: 'Customer Complaint — complaint-202',
    sourceType: 'complaint',
    date: 'Oct 21, 2026 · 15:20 UTC',
    content: 'Carrier fleet telematics sync desync (category: telematics). Supported by support:msg-515.',
    filename: 'apex-postmortem-demo.json',
    sha256: null,
  },
};

export interface DemoCustomerOption {
  customerId: string;
  label: string;
}

export const DEMO_CUSTOMERS: DemoCustomerOption[] = [
  { customerId: 'crm:acct-104', label: 'Northstar Labs (crm:acct-104)' },
  { customerId: 'crm:acct-205', label: 'Helios Cloud (crm:acct-205)' },
  { customerId: 'crm:acct-309', label: 'Apex Logistics (crm:acct-309)' },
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
    release: 'Software release',
  };
  return labels[sourceType] || sourceType.replace(/_/g, ' ');
}

/**
 * Builds an honest synthetic EvidenceEnvelope for offline demo mode.
 * Supports all 3 pre-configured demo cases:
 * - crm:acct-104: Northstar Labs (2 complaints -> ISSUE-1842 -> churn)
 * - crm:acct-205: Helios Cloud (3 complaints -> ISSUE-2104 & ISSUE-2108, no churn event)
 * - crm:acct-309: Apex Logistics (2 complaints -> ISSUE-1950 -> release:v2.4.0, churn)
 */
export function buildSyntheticEnvelope(
  question: string,
  customerId: string,
): EvidenceEnvelope | null {
  const intent = matchDemoIntent(question) || 'documented_issues_before_churn';

  // ─── Case 2: Helios Cloud (crm:acct-205) ──────────────────────────────────
  if (customerId === 'crm:acct-205') {
    const heliosRecords: SourceRecord[] = [
      {
        recordId: 'support:msg-412',
        sourceType: 'support_message',
        occurredAt: '2026-09-14T08:15:00Z',
        text: 'Gateway 504 Timeout during morning load spikes (8am - 10am UTC).',
        sourceFileId: 'file-demo-002',
        customerId,
      },
      {
        recordId: 'support:msg-420',
        sourceType: 'support_message',
        occurredAt: '2026-09-22T11:30:00Z',
        text: 'Webhook delivery dropped 35% of events during billing reconciliation.',
        sourceFileId: 'file-demo-002',
        customerId,
      },
      {
        recordId: 'support:msg-435',
        sourceType: 'support_message',
        occurredAt: '2026-10-02T16:45:00Z',
        text: 'Edge TLS handshake resets on custom API domains causing intermittent disconnects.',
        sourceFileId: 'file-demo-002',
        customerId,
      },
    ];

    const heliosPaths = [
      [customerId, 'complaint-101', 'tracker:ISSUE-2104'],
      [customerId, 'complaint-102', 'tracker:ISSUE-2108'],
      [customerId, 'complaint-103', 'tracker:ISSUE-2104'],
    ];

    return {
      findingId: `finding-offline-${Date.now()}`,
      status: 'proposed',
      question,
      intent,
      summary: `Identified 3 complaint(s) across 2 engineering issues for ${customerId} (Helios Cloud). Note: account is active (0 churn events recorded).`,
      claims: [
        {
          text: 'Source record support:msg-412 states: "Gateway 504 Timeout during morning load spikes (8am - 10am UTC)."',
          evidenceRecordIds: ['support:msg-412'],
        },
        {
          text: 'Source record support:msg-420 states: "Webhook delivery dropped 35% of events during billing reconciliation."',
          evidenceRecordIds: ['support:msg-420'],
        },
        {
          text: 'Source record support:msg-435 states: "Edge TLS handshake resets on custom API domains causing intermittent disconnects."',
          evidenceRecordIds: ['support:msg-435'],
        },
      ],
      paths: heliosPaths,
      records: heliosRecords,
      limitations: [
        'Helios Cloud is currently an active customer conducting an SLA review; no cancellation event exists in CRM.',
        'Graph demonstrates documented association across gateway timeouts and webhook failures; it does not establish root-cause priority.',
        'Offline demo fixture: SHA-256 file digest verification requires the local API service.',
      ],
      generatedAt: new Date().toISOString(),
    };
  }

  // ─── Case 3: Apex Logistics (crm:acct-309) ──────────────────────────────────
  if (customerId === 'crm:acct-309') {
    const apexRecords: SourceRecord[] = [
      {
        recordId: 'support:msg-501',
        sourceType: 'support_message',
        occurredAt: '2026-10-14T10:00:00Z',
        text: 'Fleet route dispatch calculations throwing overflow errors immediately following v2.4 upgrade.',
        sourceFileId: 'file-demo-003',
        customerId,
      },
      {
        recordId: 'support:msg-515',
        sourceType: 'support_message',
        occurredAt: '2026-10-21T15:20:00Z',
        text: 'Carrier fleet telematics sync permanently stuck in pending state.',
        sourceFileId: 'file-demo-003',
        customerId,
      },
      {
        recordId: 'crm:cancel-035',
        sourceType: 'churn_event',
        occurredAt: '2026-11-05T17:00:00Z',
        text: 'Account cancellation recorded in CRM. Explicit stated reason: Route dispatch regression forced migration.',
        sourceFileId: 'file-demo-003',
        customerId,
      },
    ];

    const apexPaths = [
      [customerId, 'complaint-201', 'tracker:ISSUE-1950', 'release:v2.4.0'],
      [customerId, 'complaint-202', 'tracker:ISSUE-1950', 'release:v2.4.0'],
    ];

    return {
      findingId: `finding-offline-${Date.now()}`,
      status: 'proposed',
      question,
      intent,
      summary: `Found 2 complaints linked to tracker:ISSUE-1950 ("Routing optimizer integer overflow") introduced in Release v2.4.0 prior to churn on Nov 5, 2026.`,
      claims: [
        {
          text: 'Source record support:msg-501 states: "Fleet route dispatch calculations throwing overflow errors immediately following v2.4 upgrade."',
          evidenceRecordIds: ['support:msg-501'],
        },
        {
          text: 'Source record support:msg-515 states: "Carrier fleet telematics sync permanently stuck in pending state."',
          evidenceRecordIds: ['support:msg-515'],
        },
      ],
      paths: apexPaths,
      records: apexRecords,
      limitations: [
        'Release v2.4.0 linkage is verified via reviewed INTRODUCED_IN edge to tracker:ISSUE-1950.',
        'CRM cancellation record explicitly lists: "Route dispatch regression forced migration".',
        'Offline demo fixture: SHA-256 file digest verification requires the local API service.',
      ],
      generatedAt: new Date().toISOString(),
    };
  }

  // ─── Case 1: Northstar Labs (crm:acct-104) ──────────────────────────────────
  const baseRecords: SourceRecord[] = [
    {
      recordId: 'support:msg-318',
      sourceType: 'support_message',
      occurredAt: '2026-10-04T09:30:00Z',
      text: 'Exports fail for large reports with 500 error on the analytics page.',
      sourceFileId: 'file-demo-001',
      customerId: 'crm:acct-104',
    },
    {
      recordId: 'support:msg-325',
      sourceType: 'support_message',
      occurredAt: '2026-10-18T14:15:00Z',
      text: 'Still waiting on a fix for large report exports. Critical for quarterly board deck.',
      sourceFileId: 'file-demo-001',
      customerId: 'crm:acct-104',
    },
  ];

  const churnRecord: SourceRecord = {
    recordId: 'crm:cancel-021',
    sourceType: 'churn_event',
    occurredAt: '2026-11-02T16:00:00Z',
    text: 'Account cancellation recorded in CRM. Explicit stated reason: Not provided in CRM export.',
    sourceFileId: 'file-demo-001',
    customerId: 'crm:acct-104',
  };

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
        intent,
        question,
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
        summary: `Found 2 complaints linked to tracker:ISSUE-1842 for ${customerId}, but no Release node is linked to this issue in Northstar data.`,
        claims: [
          {
            text: 'Complaints reference tracker:ISSUE-1842, with no INTRODUCED_IN relationship to a Release entity recorded in this case.',
            evidenceRecordIds: ['support:msg-318', 'support:msg-325'],
          },
        ],
        paths: [
          [customerId, 'complaint-001', 'tracker:ISSUE-1842'],
          [customerId, 'complaint-002', 'tracker:ISSUE-1842'],
        ],
        records: baseRecords,
        limitations: [
          'Evidence incomplete: release metadata has not been imported or linked to tracker:ISSUE-1842 in this case.',
          'Import release records or switch to Case 3 (Apex Logistics) to inspect verified release defect linkage.',
        ],
        generatedAt: new Date().toISOString(),
      };

    case 'support_resolution_timeline':
      return {
        findingId: `finding-offline-${Date.now()}`,
        status: 'proposed',
        question,
        intent,
        summary: `No standalone SupportInteraction resolution records exist in this fixture for ${customerId}; 2 support messages reference open issue tracker:ISSUE-1842 without a recorded fix.`,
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
          'Evidence incomplete: no SupportInteraction nodes or resolution timestamps are present in this fixture.',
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
