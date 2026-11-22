/**
 * TraceCase shared contracts and type definitions
 */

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
}

export interface CreateCaseRequest {
  name: string;
  caseId?: string;
}

export interface CaseDetail extends CaseSummary {
  dataPath: string;
  isLocked: boolean;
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
export type FindingStatus = 'proposed' | 'accepted' | 'edited' | 'rejected';

export interface Claim {
  text: string;
  evidenceRecordIds: string[];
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
}

// Questions and Intents
export type SupportedQueryIntent =
  | 'documented_issues_before_churn'
  | 'unresolved_complaint_timeline'
  | 'repeated_linked_issues';

export interface AskQuestionRequest {
  intent?: SupportedQueryIntent;
  questionText: string;
  customerId?: string;
}

export interface QuestionResponse {
  supported: boolean;
  intent?: SupportedQueryIntent;
  evidenceEnvelope?: EvidenceEnvelope;
  message?: string;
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

export interface ImportCommitRequest {
  fileToken: string;
  customerId?: string;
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
