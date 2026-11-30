/**
 * TraceCase shared contracts and type definitions
 */

// User Role & Session Context
export type UserRole = 'operator' | 'analyst' | 'administrator' | 'auditor';

export interface UserSessionContext {
  userId: string;
  role: UserRole;
  permissions: string[];
}

// Service Health
export interface HealthResponse {
  status: 'ok' | 'degraded';
  version: string;
  uptimeSeconds: number;
  activeCaseId: string | null;
  relateVersion?: string;
  timestamp: string;
}

// Case Management
export interface CaseSummary {
  caseId: string;
  name: string;
  schemaVersion: number;
  createdAt: string;
  updatedAt: string;
  customerCount: number;
  sourceFileCount: number;
  recordCount: number;
  /** 'error' means the manifest is corrupted; the case directory still exists */
  status: 'active' | 'archived' | 'error';
}

export interface CreateCaseRequest {
  name: string;
  caseId?: string;
}

export interface SourceFileSummary {
  sourceFileId: string;
  filename: string;
  sha256: string | null;
  sizeBytes: number;
  importedAt: string;
  mediaType: string;
}

export interface CaseDetail extends CaseSummary {
  /** dataPath intentionally omitted from API responses to avoid leaking host paths */
  isLocked: boolean;
  sources?: SourceFileSummary[];
}

// Domain Entities from Data Model
export interface Customer {
  customerId: string;
  displayName: string;
  sourceSystem?: string;
}

export interface SourceFile {
  sourceFileId: string;
  filename: string;
  sha256: string | null;
  digestStatus: 'verified' | 'mismatch' | 'not-computed-demo';
  importedAt: string;
  mediaType: string;
  sizeBytes: number;
}

export interface SourceRecord {
  recordId: string;
  sourceType: string;
  externalId?: string;
  occurredAt?: string;
  text: string;
  sourceFileId: string;
  customerId?: string;
}

export interface Complaint {
  complaintId: string;
  summary: string;
  category?: string;
  observedAt?: string;
}

export interface ProductIssue {
  issueId: string;
  title: string;
  status: 'open' | 'in_progress' | 'closed' | string;
  openedAt?: string;
  closedAt?: string;
}

export interface ChurnEvent {
  churnEventId: string;
  occurredAt: string;
  statedReason?: string;
}

// Findings & Evidence Envelope
// 'edited' means the user modified the generated summary text before accepting
export type FindingStatus = 'proposed' | 'accepted' | 'edited' | 'rejected';
export const VALID_FINDING_STATUSES: FindingStatus[] = ['proposed', 'accepted', 'edited', 'rejected'];

export interface Claim {
  text: string;
  evidenceRecordIds: string[];
}

export interface QueryTelemetry {
  elapsedMs: number;
  parseMs?: number;
  planMs?: number;
  executeMs?: number;
}

export interface EvidenceEnvelope {
  findingId: string;
  status: FindingStatus;
  question: string;
  intent: string;
  summary: string;
  claims: Claim[];
  paths: string[][];
  records: SourceRecord[];
  limitations: string[];
  generatedAt: string;
  reviewedAt?: string;
  userNotes?: string;
  queryTelemetry?: QueryTelemetry;
}

// Questions and Intents
export type SupportedQueryIntent =
  | 'documented_issues_before_churn'
  | 'unresolved_complaint_timeline'
  | 'repeated_linked_issues'
  | 'release_linked_issues'
  | 'support_resolution_timeline';

export interface AskQuestionRequest {
  intent?: SupportedQueryIntent;
  questionText: string;
  customerId?: string;
  /** Max number of evidence records to return (default: 50) */
  limit?: number;
  /** Offset for paginated results (default: 0) */
  offset?: number;
}

export interface QuestionResponse {
  supported: boolean;
  intent?: SupportedQueryIntent;
  evidenceEnvelope?: EvidenceEnvelope;
  message?: string;
  total?: number;
  cypher?: string;
  params?: Record<string, unknown>;
  executionMs?: number;
  queryTelemetry?: QueryTelemetry;
}

// Import Preview & Commit
export interface ImportPreviewRequest {
  filename: string;
  format: 'json' | 'csv';
  contentBase64: string;
}

export interface ImportPreviewResponse {
  detectedFormat: string;
  recordCount: number;
  sampleRecords: Record<string, unknown>[];
  detectedFields: string[];
  warnings: string[];
  fileToken: string;
}

export interface ColumnMappingConfig {
  textColumn?: string;
  occurredAtColumn?: string;
  sourceTypeColumn?: string;
  complaintColumn?: string;
  issueIdColumn?: string;
  issueTitleColumn?: string;
  releaseVersionColumn?: string;
}

export interface ImportCommitRequest {
  fileToken: string;
  customerId?: string;
  columnMapping?: ColumnMappingConfig;
}

export interface ImportCommitResponse {
  success: boolean;
  sourceFileId: string;
  sha256: string;
  recordsImported: number;
  entitiesCreated: number;
  relationshipsCreated: number;
}

// Finding Review
export interface ReviewFindingRequest {
  status: FindingStatus;
  userNotes?: string;
}

// Audit Logs
export interface AuditLogEntry {
  eventId: string;
  caseId: string;
  timestamp: string;
  action:
    | 'create_case'
    | 'seed_demo'
    | 'import_file'
    | 'ask_question'
    | 'ai_synthesis'
    | 'review_finding'
    | 'export_report'
    | 'backup_case'
    | 'restore_case'
    | 'delete_case';
  details: Record<string, unknown>;
}

// Case Export & Backup
export interface CaseExportEnvelope {
  exportId: string;
  caseId: string;
  caseName: string;
  schemaVersion: number;
  exportedAt: string;
  exportedAtTimezone: string;
  annualRecurringRevenue?: number | null;
  currency?: string;
  findings: EvidenceEnvelope[];
  sources: SourceFile[];
  auditCount: number;
  disclaimer: string;
}

export interface BackupSummary {
  backupId: string;
  caseId: string;
  createdAt: string;
  relateVersion: string;
  schemaVersion: number;
  verified: boolean;
  nodeCount: number;
  relationshipCount: number;
}

export interface RestoreResponse {
  success: boolean;
  caseId: string;
  restoredAt: string;
  nodeCount: number;
  relationshipCount: number;
  message: string;
}

// AI Grounded Synthesis
export interface ThreatScanReport {
  status: 'clean' | 'threat_detected';
  scannedCount: number;
  threatsDetected: number;
  threatType?: string;
}

export interface AiSynthesisRequest {
  findingId?: string;
  envelope?: EvidenceEnvelope;
  userOptIn: boolean;
}

export interface AiSynthesisResponse {
  explanation: string;
  groundedClaimCount: number;
  isGrounded: boolean;
  warnings: string[];
  threatScan?: ThreatScanReport;
  verifiedPaths?: string[][];
  temporalOrdering?: 'precedes_churn' | 'unverified';
}
