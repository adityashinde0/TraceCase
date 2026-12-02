import {
  SupportedQueryIntent,
  EvidenceEnvelope,
  SourceRecord,
  Claim,
  FindingStatus,
} from '@tracecase/contracts';
import { RelateStore } from './relate-store.js';

export interface QueryIntentDefinition {
  intent: SupportedQueryIntent;
  description: string;
  sampleQuestions: string[];
  /** Scored keywords: more keywords matched = higher score for this intent */
  keywords: string[];
  cypherTemplate: string;
}

export const ALLOWLISTED_INTENTS: Record<SupportedQueryIntent, QueryIntentDefinition> = {
  documented_issues_before_churn: {
    intent: 'documented_issues_before_churn',
    description: 'Documented complaints and product issues preceding customer churn',
    sampleQuestions: [
      'What documented issues preceded this account churn?',
      'Why did the customer churn according to records?',
      'What complaints or bugs were reported before cancellation?',
      'Show documented factors associated with churn',
      'What went wrong with this account?',
      'Show me the full picture of what happened',
    ],
    keywords: [
      'churn', 'cancel', 'preceded', 'preceding', 'factor', 'went wrong',
      'full picture', 'happened', 'left', 'terminated', 'lost account', 'why',
    ],
    cypherTemplate: `
      MATCH (c:Customer {customerId: $customerId})-[:RAISED]->(complaint:Complaint)
            -[link:TRACKED_AS]->(issue:ProductIssue)
      MATCH (complaint)-[:SUPPORTED_BY]->(source:SourceRecord)
      OPTIONAL MATCH (c)-[:EXPERIENCED]->(churn:ChurnEvent)
      WITH c, complaint, link, issue, source, churn
      WHERE churn.occurredAt IS NULL OR complaint.observedAt IS NULL OR complaint.observedAt <= churn.occurredAt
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
    `,
  },
  unresolved_complaint_timeline: {
    intent: 'unresolved_complaint_timeline',
    description: 'Chronological timeline of customer complaints and supporting records',
    sampleQuestions: [
      'What is the timeline of complaints?',
      'Show all complaints in chronological order',
      'When were complaints submitted?',
      'Show me the complaint history',
      'List all support issues over time',
    ],
    keywords: [
      'timeline', 'chronolog', 'when', 'history', 'over time', 'submitted',
      'complaints in order', 'list all', 'show all',
    ],
    cypherTemplate: `
      MATCH (c:Customer {customerId: $customerId})-[:RAISED]->(complaint:Complaint)
      MATCH (complaint)-[:SUPPORTED_BY]->(source:SourceRecord)
      OPTIONAL MATCH (complaint)-[link:TRACKED_AS]->(issue:ProductIssue)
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
             issue.status AS issueStatus
      ORDER BY sourceOccurredAt ASC
    `,
  },
  repeated_linked_issues: {
    intent: 'repeated_linked_issues',
    description: 'Product issues linked to multiple complaints',
    sampleQuestions: [
      'Which product issues were reported repeatedly?',
      'What are the most frequent linked issues?',
      'Which bugs caused multiple complaints?',
      'Show recurring problems',
      'What patterns appear in the complaints?',
    ],
    keywords: [
      'repeat', 'frequent', 'multiple', 'linked issue', 'recurring', 'pattern',
      'again', 'bugs', 'most common', 'appear multiple',
    ],
    cypherTemplate: `
      MATCH (c:Customer {customerId: $customerId})-[:RAISED]->(complaint:Complaint)
            -[link:TRACKED_AS]->(issue:ProductIssue)
      MATCH (complaint)-[:SUPPORTED_BY]->(source:SourceRecord)
      RETURN issue.issueId AS issueId,
             issue.title AS issueTitle,
             issue.status AS issueStatus,
             complaint.complaintId AS complaintId,
             complaint.summary AS complaintSummary,
             source.recordId AS sourceRecordId,
             source.sourceType AS sourceType,
             source.occurredAt AS sourceOccurredAt,
             source.text AS sourceText,
             source.sourceFileId AS sourceFileId
      ORDER BY issue.issueId ASC, sourceOccurredAt ASC
    `,
  },
  release_linked_issues: {
    intent: 'release_linked_issues',
    description: 'Product issues and complaints linked to specific software releases',
    sampleQuestions: [
      'Which release introduced this issue?',
      'What issues are linked to recent releases?',
      'Show release-related complaints',
      'Which version caused these problems?',
      'What was released around the time of complaints?',
    ],
    keywords: [
      'release', 'version', 'deploy', 'rollout', 'introduced', 'shipped',
      'upgrade', 'update', 'build',
    ],
    cypherTemplate: `
      MATCH (c:Customer {customerId: $customerId})-[:RAISED]->(complaint:Complaint)
            -[:TRACKED_AS]->(issue:ProductIssue)
      MATCH (complaint)-[:SUPPORTED_BY]->(source:SourceRecord)
      OPTIONAL MATCH (issue)-[:INTRODUCED_IN]->(release:Release)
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
             release.releaseId AS releaseId,
             release.version AS releaseVersion,
             release.releasedAt AS releasedAt
      ORDER BY sourceOccurredAt ASC
    `,
  },
  support_resolution_timeline: {
    intent: 'support_resolution_timeline',
    description: 'Support interactions and their resolution status over time',
    sampleQuestions: [
      'How were support issues handled?',
      'What is the resolution status of open tickets?',
      'Show support interactions for this account',
      'How long did it take to resolve tickets?',
      'Which support cases are still open?',
    ],
    keywords: [
      'support', 'resolution', 'resolved', 'ticket', 'open', 'handled',
      'how long', 'escalat', 'interaction', 'case',
    ],
    cypherTemplate: `
      MATCH (c:Customer {customerId: $customerId})-[:HAD_INTERACTION]->(si:SupportInteraction)
      OPTIONAL MATCH (si)-[:SUPPORTED_BY]->(source:SourceRecord)
      OPTIONAL MATCH (si)-[:ESCALATED_TO]->(issue:ProductIssue)
      RETURN c.customerId AS customerId,
             c.displayName AS customerName,
             si.interactionId AS interactionId,
             coalesce(si.channel, source.sourceType) AS channel,
             si.status AS issueStatus,
             coalesce(si.occurredAt, si.openedAt) AS sourceOccurredAt,
             coalesce(si.summary, source.text) AS complaintSummary,
             source.recordId AS sourceRecordId,
             source.sourceType AS sourceType,
             source.text AS sourceText,
             source.sourceFileId AS sourceFileId,
             issue.issueId AS issueId,
             issue.title AS issueTitle
      ORDER BY sourceOccurredAt ASC
    `,
  },
};

/** Minimum score for an intent to be matched */
const INTENT_SCORE_THRESHOLD = 1;

/**
 * Maps a natural-language question to a supported allowlisted intent using
 * scored keyword matching. Returns the highest-scoring intent above the
 * threshold, or null if no intent qualifies.
 *
 * User text is NEVER interpolated into Cypher — this function is classification only.
 */
export function matchQuestionIntent(questionText: string): SupportedQueryIntent | null {
  // Normalize: lowercase, collapse whitespace, strip unicode control chars
  // Strip control characters without using a control-character regex range
  // (avoids no-control-regex lint rule while preserving injection-resistant normalization)
  const stripped = Array.from(questionText)
    .filter((ch) => {
      const cp = ch.codePointAt(0) ?? 0;
      return cp >= 0x20 && cp !== 0x7f && (cp < 0x80 || cp > 0x9f);
    })
    .join('');
  const normalized = stripped.toLowerCase().replace(/\s+/g, ' ').trim();

  if (!normalized) return null;

  let bestIntent: SupportedQueryIntent | null = null;
  let bestScore = 0;

  for (const [intentKey, def] of Object.entries(ALLOWLISTED_INTENTS) as [SupportedQueryIntent, QueryIntentDefinition][]) {
    let score = 0;
    for (const keyword of def.keywords) {
      if (normalized.includes(keyword)) {
        score++;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestIntent = intentKey;
    }
  }

  return bestScore >= INTENT_SCORE_THRESHOLD ? bestIntent : null;
}

export interface ExecuteQuestionOptions {
  intent?: SupportedQueryIntent;
  questionText: string;
  customerId: string;
  findingId?: string;
  findingStatus?: FindingStatus;
  limit?: number;
  offset?: number;
}

/**
 * Execute an allowlisted query intent against Relate and construct a grounded EvidenceEnvelope.
 * Strictly parameter-bound: questionText is NEVER interpolated into Cypher syntax.
 */
export function executeQuestionQuery(
  store: RelateStore,
  options: ExecuteQuestionOptions,
): EvidenceEnvelope {
  const intentKey = options.intent || matchQuestionIntent(options.questionText);
  if (!intentKey || !ALLOWLISTED_INTENTS[intentKey]) {
    throw new Error(`Unsupported query intent for question: "${options.questionText}"`);
  }

  const intentDef = ALLOWLISTED_INTENTS[intentKey];
  const queryResult = store.query(intentDef.cypherTemplate, {
    customerId: options.customerId,
  });

  const now = new Date().toISOString();
  const findingId = options.findingId || `finding-${Date.now()}`;
  const status = options.findingStatus || 'proposed';

  // Pagination
  const limit = options.limit ?? 50;
  const offset = options.offset ?? 0;
  const pagedRows = queryResult.rows.slice(offset, offset + limit);

  // No evidence found scenario
  if (queryResult.rows.length === 0) {
    return {
      findingId,
      status,
      question: options.questionText,
      intent: intentKey,
      summary: `No documented records or complaints were found for customer "${options.customerId}".`,
      claims: [],
      paths: [],
      records: [],
      limitations: [
        'No matching source records exist in the active case for this customer.',
        'Absence of evidence in the graph does not prove that issues did not occur outside imported sources.',
      ],
      generatedAt: now,
      queryTelemetry: {
        elapsedMs: queryResult.summary.elapsedMs,
        parseMs: queryResult.summary.parseMs,
        planMs: queryResult.summary.planMs,
        executeMs: queryResult.summary.executeMs,
      },
    };
  }

  // Evidence found: map paged rows into records, claims, paths
  const recordsMap = new Map<string, SourceRecord>();
  const paths: string[][] = [];
  const claims: Claim[] = [];

  for (const row of pagedRows) {
    const recordId = String(row.sourceRecordId || '');
    if (recordId && !recordsMap.has(recordId)) {
      recordsMap.set(recordId, {
        recordId,
        sourceType: String(row.sourceType || 'support_record'),
        occurredAt: row.sourceOccurredAt ? String(row.sourceOccurredAt) : undefined,
        text: String(row.sourceText || ''),
        sourceFileId: String(row.sourceFileId || ''),
        customerId: options.customerId,
      });
    }

    const hopId = row.complaintId || row.interactionId;
    if (row.releaseId && hopId && row.issueId) {
      paths.push([
        options.customerId,
        String(hopId),
        String(row.issueId),
        String(row.releaseId),
      ]);
    } else if (hopId && row.issueId) {
      paths.push([options.customerId, String(hopId), String(row.issueId)]);
    } else if (hopId) {
      paths.push([options.customerId, String(hopId)]);
    }

    if (row.sourceText && recordId) {
      claims.push({
        text: `Source record ${recordId} states: "${String(row.sourceText).slice(0, 150)}"`,
        evidenceRecordIds: [recordId],
      });
    }
  }

  const firstRow = queryResult.rows[0];
  const issueSummary = firstRow.issueTitle
    ? `linked to issue ${firstRow.issueId} ("${firstRow.issueTitle}", status: ${firstRow.issueStatus})`
    : 'without a linked defect';

  const churnDetail = firstRow.churnOccurredAt
    ? ` prior to recorded churn on ${firstRow.churnOccurredAt}`
    : '';

  const totalRows = queryResult.rows.length;
  const summary =
    intentKey === 'documented_issues_before_churn'
      ? `Imported records indicate ${totalRows} complaint(s) ${issueSummary}${churnDetail}.`
      : intentKey === 'unresolved_complaint_timeline'
        ? `Timeline includes ${totalRows} documented complaint event(s) for customer ${options.customerId}.`
        : intentKey === 'release_linked_issues'
          ? `Found ${totalRows} record(s) linking complaints to product releases for customer ${options.customerId}.`
          : intentKey === 'support_resolution_timeline'
            ? `Found ${totalRows} support interaction(s) for customer ${options.customerId}.`
            : `Identified ${totalRows} complaint-to-issue relationship(s).`;

  return {
    findingId,
    status,
    question: options.questionText,
    intent: intentKey,
    summary,
    claims,
    paths,
    records: Array.from(recordsMap.values()),
    limitations: [
      'The graph demonstrates documented temporal association and reviewed issue links; it does not establish causality.',
      'SHA-256 digests verify source byte integrity relative to ingestion; they do not certify authenticity or legal admissibility.',
      'Analysis is strictly scoped to imported and confirmed case sources.',
    ],
    generatedAt: now,
    queryTelemetry: {
      elapsedMs: queryResult.summary.elapsedMs,
      parseMs: queryResult.summary.parseMs,
      planMs: queryResult.summary.planMs,
      executeMs: queryResult.summary.executeMs,
    },
  };
}
