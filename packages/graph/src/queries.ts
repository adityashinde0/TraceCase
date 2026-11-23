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
    ],
    cypherTemplate: `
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
    `,
  },
  unresolved_complaint_timeline: {
    intent: 'unresolved_complaint_timeline',
    description: 'Chronological timeline of customer complaints and supporting records',
    sampleQuestions: [
      'What is the timeline of complaints?',
      'Show all complaints in chronological order',
      'When were complaints submitted?',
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
};

/**
 * Maps a natural language question to a supported allowlisted intent.
 * Strict keyword and intent classification: unsupported queries return null.
 */
export function matchQuestionIntent(questionText: string): SupportedQueryIntent | null {
  const normalized = questionText.toLowerCase().trim();

  // Keyword routing
  if (
    normalized.includes('churn') ||
    normalized.includes('cancel') ||
    normalized.includes('why') ||
    normalized.includes('preceded') ||
    normalized.includes('preceding') ||
    normalized.includes('factor')
  ) {
    return 'documented_issues_before_churn';
  }

  if (
    normalized.includes('timeline') ||
    normalized.includes('chronolog') ||
    normalized.includes('when') ||
    normalized.includes('history')
  ) {
    return 'unresolved_complaint_timeline';
  }

  if (
    normalized.includes('repeat') ||
    normalized.includes('frequent') ||
    normalized.includes('multiple') ||
    normalized.includes('linked issue')
  ) {
    return 'repeated_linked_issues';
  }

  return null;
}

export interface ExecuteQuestionOptions {
  intent?: SupportedQueryIntent;
  questionText: string;
  customerId: string;
  findingId?: string;
  findingStatus?: FindingStatus;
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
    };
  }

  // Evidence found: map rows into records, claims, paths
  const recordsMap = new Map<string, SourceRecord>();
  const paths: string[][] = [];
  const claims: Claim[] = [];

  for (const row of queryResult.rows) {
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

    if (row.complaintId && row.issueId) {
      paths.push([options.customerId, String(row.complaintId), String(row.issueId)]);
    }

    if (row.sourceText) {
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

  const summary =
    intentKey === 'documented_issues_before_churn'
      ? `Imported records indicate ${queryResult.rows.length} complaint(s) ${issueSummary}${churnDetail}.`
      : intentKey === 'unresolved_complaint_timeline'
        ? `Timeline includes ${queryResult.rows.length} documented complaint event(s) for customer ${options.customerId}.`
        : `Identified ${queryResult.rows.length} complaint-to-issue relationship(s).`;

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
  };
}
