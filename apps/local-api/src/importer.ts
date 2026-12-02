import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  ImportPreviewRequest,
  ImportPreviewResponse,
  ImportCommitRequest,
  ImportCommitResponse,
} from '@tracecase/contracts';
import { CaseManager, CaseManifest } from './case-manager.js';

export interface StagedFile {
  fileToken: string;
  caseId: string;
  filename: string;
  format: 'json' | 'csv';
  rawBuffer: Buffer;
  sha256: string;
  parsedRecords: Array<Record<string, unknown>>;
  createdAt: number;
}

/** Staged file tokens expire after this many milliseconds (10 minutes) */
const STAGED_TOKEN_TTL_MS = 10 * 60 * 1000;

/** Allowed sourceFileId format for path-safe lookups */
const SOURCE_FILE_ID_RE = /^file-[a-f0-9]{8}$|^file-demo-\d{3}$/;

/** Safe RFC 4180 CSV parser — handles multiline quoted fields, escaped quotes, BOM, and uniform column counts */
function parseCSV(text: string): Array<Record<string, unknown>> {
  // Strip BOM if present
  const cleaned = text.startsWith('\ufeff') ? text.slice(1) : text;
  if (!cleaned.trim()) return [];

  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentVal = '';
  let inQuotes = false;
  let i = 0;

  while (i < cleaned.length) {
    const ch = cleaned[i];
    if (ch === '"') {
      if (inQuotes && cleaned[i + 1] === '"') {
        currentVal += '"';
        i += 2;
        continue;
      }
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      currentRow.push(currentVal);
      currentVal = '';
    } else if ((ch === '\r' || ch === '\n') && !inQuotes) {
      if (ch === '\r' && cleaned[i + 1] === '\n') {
        i++;
      }
      currentRow.push(currentVal);
      currentVal = '';
      if (currentRow.length > 1 || (currentRow.length === 1 && currentRow[0].trim() !== '')) {
        rows.push(currentRow);
      }
      currentRow = [];
    } else {
      currentVal += ch;
    }
    i++;
  }

  if (currentVal !== '' || currentRow.length > 0) {
    currentRow.push(currentVal);
    if (currentRow.length > 1 || (currentRow.length === 1 && currentRow[0].trim() !== '')) {
      rows.push(currentRow);
    }
  }

  if (rows.length < 2) return [];

  const headers = rows[0].map((h) => h.trim());
  const records: Array<Record<string, unknown>> = [];

  for (let r = 1; r < rows.length; r++) {
    const values = rows[r];
    const record: Record<string, unknown> = {};
    for (let j = 0; j < headers.length; j++) {
      record[headers[j]] = values[j] !== undefined ? values[j].trim() : '';
    }
    records.push(record);
  }

  return records;
}

/** Safely read an own, non-nullish property from a record by mapped column name */
function getMappedValue(item: Record<string, unknown>, mappedCol?: string): unknown {
  if (!mappedCol || !Object.hasOwn(item, mappedCol)) return undefined;
  const val = item[mappedCol];
  return val !== undefined && val !== null ? val : undefined;
}

/** Safely read the first own, non-nullish property among candidate keys */
function getOwnDefined(item: Record<string, unknown>, keys: string[]): unknown {
  for (const key of keys) {
    if (Object.hasOwn(item, key)) {
      const val = item[key];
      if (val !== undefined && val !== null) return val;
    }
  }
  return undefined;
}

export class Importer {
  private staged = new Map<string, StagedFile>();
  private caseManager: CaseManager;

  constructor(caseManager: CaseManager) {
    this.caseManager = caseManager;
  }

  /** Evict staged entries older than STAGED_TOKEN_TTL_MS */
  private evictExpiredStagedFiles(): void {
    const now = Date.now();
    for (const [token, staged] of this.staged) {
      if (now - staged.createdAt > STAGED_TOKEN_TTL_MS) {
        this.staged.delete(token);
      }
    }
  }

  /**
   * Preview an import file without committing it to the database.
   */
  async preview(caseId: string, req: ImportPreviewRequest): Promise<ImportPreviewResponse> {
    // Evict expired staged files on each preview call (SEC-3)
    this.evictExpiredStagedFiles();

    const buffer = Buffer.from(req.contentBase64, 'base64');

    // 10MB limit enforcement
    if (buffer.length > 10 * 1024 * 1024) {
      throw new Error('Import file exceeds maximum allowed size of 10MB.');
    }

    const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');
    const text = buffer.toString('utf-8');

    let parsedRecords: Array<Record<string, unknown>> = [];
    const warnings: string[] = [];

    if (req.format === 'json') {
      try {
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed)) {
          parsedRecords = parsed;
        } else if (
          parsed &&
          typeof parsed === 'object' &&
          Array.isArray((parsed as { records?: unknown[] }).records)
        ) {
          parsedRecords = (parsed as { records: Array<Record<string, unknown>> }).records;
        } else {
          parsedRecords = [parsed];
        }
      } catch (err: unknown) {
        throw new Error(`Failed to parse JSON file: ${err instanceof Error ? err.message : String(err)}`);
      }
    } else if (req.format === 'csv') {
      parsedRecords = parseCSV(text);
    } else {
      throw new Error(`Unsupported format: "${req.format}". Only "json" and "csv" are supported.`);
    }

    // Check for duplicate file by sha256 in manifest
    const manifestPath = this.caseManager.getManifestPath(caseId);
    if (fs.existsSync(manifestPath)) {
      const manifest: CaseManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
      const existing = Object.values(manifest.sources || {}).find((s) => s.sha256 === sha256);
      if (existing) {
        warnings.push(
          `File matches exact SHA-256 digest of previously imported file "${existing.filename}".`,
        );
      }
    }

    const fieldSet = new Set<string>();
    for (const rec of parsedRecords) {
      if (rec && typeof rec === 'object' && !Array.isArray(rec)) {
        for (const key of Object.keys(rec)) {
          fieldSet.add(key);
        }
      }
    }
    const detectedFields = Array.from(fieldSet);
    const fileToken = `staged-${crypto.randomUUID()}`;

    this.staged.set(fileToken, {
      fileToken,
      caseId,
      filename: req.filename,
      format: req.format,
      rawBuffer: buffer,
      sha256,
      parsedRecords,
      createdAt: Date.now(),
    });

    return {
      detectedFormat: req.format,
      recordCount: parsedRecords.length,
      sampleRecords: parsedRecords.slice(0, 3),
      detectedFields,
      warnings,
      fileToken,
    };
  }

  /**
   * Commit a staged import file into the Relate case graph and retain raw source bytes.
   * Manifest is updated ONLY after the Relate transaction commits successfully (REL-2).
   */
  async commit(caseId: string, req: ImportCommitRequest): Promise<ImportCommitResponse> {
    // Evict expired staged files
    this.evictExpiredStagedFiles();

    const stagedFile = this.staged.get(req.fileToken);
    if (!stagedFile || stagedFile.caseId !== caseId) {
      throw new Error('Invalid or expired staged file token. Please preview the file again.');
    }

    const sourceFileId = `file-${crypto.randomUUID().slice(0, 8)}`;
    const store = this.caseManager.openCaseStore(caseId);

    // Save exact bytes to retained sources folder
    const safeFilename = stagedFile.filename.replace(/[^a-zA-Z0-9_.-]/g, '_');
    const sourceFilePath = path.join(
      this.caseManager.getSourcesDir(caseId),
      `${sourceFileId}_${safeFilename}`,
    );
    fs.writeFileSync(sourceFilePath, stagedFile.rawBuffer);

    let recordsImported = 0;
    let entitiesCreated = 0;
    let relationshipsCreated = 0;

    const customerId = req.customerId || 'crm:imported-acct';

    // Begin Relate transaction
    store.beginTransaction();
    try {
      // 1. Create SourceFile node
      const fileRes = store.query(
        `MERGE (sf:SourceFile {sourceFileId: $sourceFileId})
         ON CREATE SET sf.filename = $filename, sf.sha256 = $sha256, sf.digestStatus = 'verified',
                       sf.importedAt = $importedAt, sf.mediaType = $mediaType, sf.sizeBytes = $sizeBytes
         WITH sf
         MATCH (c:Case {caseId: $caseId})
         MERGE (c)-[:HAS_SOURCE_FILE]->(sf)
         RETURN sf.sourceFileId AS id`,
        {
          caseId,
          sourceFileId,
          filename: stagedFile.filename,
          sha256: stagedFile.sha256,
          importedAt: new Date().toISOString(),
          mediaType: stagedFile.format === 'json' ? 'application/json' : 'text/csv',
          sizeBytes: stagedFile.rawBuffer.length,
        },
      );
      entitiesCreated += fileRes.summary.nodesCreated;
      relationshipsCreated += fileRes.summary.relationshipsCreated;

      // 2. Ensure Customer node exists
      const custRes = store.query(
        `MERGE (cust:Customer {customerId: $customerId})
         ON CREATE SET cust.displayName = $displayName, cust.sourceSystem = 'import'
         WITH cust
         MATCH (c:Case {caseId: $caseId})
         MERGE (c)-[:HAS_CUSTOMER]->(cust)`,
        { caseId, customerId, displayName: customerId },
      );
      entitiesCreated += custRes.summary.nodesCreated;
      relationshipsCreated += custRes.summary.relationshipsCreated;

      // 3. Ingest each row/record
      const colMap = req.columnMapping || {};
      for (let idx = 0; idx < stagedFile.parsedRecords.length; idx++) {
        const rawItem = stagedFile.parsedRecords[idx];
        const item: Record<string, unknown> =
          rawItem && typeof rawItem === 'object' && !Array.isArray(rawItem)
            ? rawItem
            : { text: String(rawItem) };
        const recordId = `rec-${sourceFileId}-${idx + 1}`;

        const mappedText = getMappedValue(item, colMap.textColumn);
        const fallbackText = getOwnDefined(item, ['text', 'message', 'summary', 'description']);
        const text =
          mappedText !== undefined
            ? String(mappedText)
            : fallbackText !== undefined
              ? String(fallbackText)
              : JSON.stringify(item);

        const mappedOccurredAt = getMappedValue(item, colMap.occurredAtColumn);
        const fallbackOccurredAt = getOwnDefined(item, ['timestamp', 'occurredAt', 'date']);
        const occurredAt =
          mappedOccurredAt !== undefined
            ? String(mappedOccurredAt)
            : fallbackOccurredAt !== undefined
              ? String(fallbackOccurredAt)
              : new Date().toISOString();

        const mappedSourceType = getMappedValue(item, colMap.sourceTypeColumn);
        const fallbackSourceType = getOwnDefined(item, ['type', 'sourceType']);
        const sourceType =
          mappedSourceType !== undefined
            ? String(mappedSourceType)
            : fallbackSourceType !== undefined
              ? String(fallbackSourceType)
              : 'imported_record';

        const recRes = store.query(
          `MERGE (sr:SourceRecord {recordId: $recordId})
           ON CREATE SET sr.sourceType = $sourceType, sr.occurredAt = $occurredAt,
                         sr.text = $text, sr.sourceFileId = $sourceFileId
           WITH sr
           MATCH (sf:SourceFile {sourceFileId: $sourceFileId}), (cust:Customer {customerId: $customerId})
           MERGE (sf)-[:CONTAINS_RECORD]->(sr)
           MERGE (sr)-[:ABOUT_CUSTOMER]->(cust)`,
          { recordId, sourceType, occurredAt, text, sourceFileId, customerId },
        );
        recordsImported++;
        entitiesCreated += recRes.summary.nodesCreated;
        relationshipsCreated += recRes.summary.relationshipsCreated;

        // If the record represents a complaint or issue, create normalized entity
        let compId: string | null = null;
        const mappedComplaint = getMappedValue(item, colMap.complaintColumn);
        const fallbackComplaint = colMap.complaintColumn
          ? undefined
          : getOwnDefined(item, ['complaint', 'category', 'summary', 'text']);
        const complaintVal = mappedComplaint !== undefined ? mappedComplaint : fallbackComplaint;
        if (complaintVal !== undefined && String(complaintVal).trim() !== '') {
          compId = `comp-${sourceFileId}-${idx + 1}`;
          const summary = String(complaintVal);
          const compRes = store.query(
            `MERGE (cp:Complaint {complaintId: $compId})
             ON CREATE SET cp.summary = $summary, cp.observedAt = $occurredAt
             WITH cp
             MATCH (cust:Customer {customerId: $customerId}), (sr:SourceRecord {recordId: $recordId})
             MERGE (cust)-[:RAISED]->(cp)
             MERGE (cp)-[:SUPPORTED_BY]->(sr)`,
            { compId, summary, occurredAt, customerId, recordId },
          );
          entitiesCreated += compRes.summary.nodesCreated;
          relationshipsCreated += compRes.summary.relationshipsCreated;
        }

        // Schema-constrained entity extraction: ProductIssue
        let createdIssueId: string | null = null;
        const mappedIssueId = getMappedValue(item, colMap.issueIdColumn);
        const mappedIssueTitle = getMappedValue(item, colMap.issueTitleColumn);
        const hasUnmappedIssue =
          !colMap.issueIdColumn &&
          !colMap.issueTitleColumn &&
          getOwnDefined(item, ['issueId', 'issueTitle', 'issue']) !== undefined;
        if (
          (mappedIssueId !== undefined && String(mappedIssueId).trim() !== '') ||
          (mappedIssueTitle !== undefined && String(mappedIssueTitle).trim() !== '') ||
          hasUnmappedIssue
        ) {
          const fallbackIssueId = colMap.issueIdColumn
            ? undefined
            : getOwnDefined(item, ['issueId', 'issue']);
          const rawIssueIdVal = mappedIssueId !== undefined ? mappedIssueId : fallbackIssueId;
          const parsedIssueId =
            rawIssueIdVal !== undefined && String(rawIssueIdVal).trim() !== ''
              ? String(rawIssueIdVal)
              : `tracker:ISSUE-${sourceFileId}-${idx + 1}`;
          const issueId = parsedIssueId.startsWith('tracker:') ? parsedIssueId : `tracker:${parsedIssueId}`;
          createdIssueId = issueId;

          const fallbackIssueTitle = colMap.issueTitleColumn
            ? undefined
            : getOwnDefined(item, ['issueTitle', 'issueSummary', 'issue']);
          const rawIssueTitleVal =
            mappedIssueTitle !== undefined ? mappedIssueTitle : fallbackIssueTitle;
          const issueTitle =
            rawIssueTitleVal !== undefined && String(rawIssueTitleVal).trim() !== ''
              ? String(rawIssueTitleVal)
              : `Issue ${issueId}`;
          const rawIssueStatus = getOwnDefined(item, ['issueStatus', 'status']);
          const issueStatus = rawIssueStatus !== undefined ? String(rawIssueStatus) : 'open';

          const issueRes = store.query(
            `MERGE (iss:ProductIssue {issueId: $issueId})
             ON CREATE SET iss.title = $issueTitle, iss.status = $issueStatus
             WITH iss
             MATCH (sr:SourceRecord {recordId: $recordId})
             MERGE (iss)-[:DOCUMENTED_IN]->(sr)`,
            { issueId, issueTitle, issueStatus, recordId },
          );
          entitiesCreated += issueRes.summary.nodesCreated;
          relationshipsCreated += issueRes.summary.relationshipsCreated;

          if (compId) {
            const trackRes = store.query(
              `MATCH (cp:Complaint {complaintId: $compId}), (iss:ProductIssue {issueId: $issueId})
               MERGE (cp)-[:TRACKED_AS {linkMethod: 'imported', reviewStatus: 'proposed'}]->(iss)`,
              { compId, issueId },
            );
            relationshipsCreated += trackRes.summary.relationshipsCreated;
          }

          // Schema-constrained entity extraction: Release
          const mappedReleaseVersion = getMappedValue(item, colMap.releaseVersionColumn);
          const fallbackReleaseVersion = colMap.releaseVersionColumn
            ? undefined
            : getOwnDefined(item, ['releaseVersion', 'version', 'release']);
          const releaseVersionVal =
            mappedReleaseVersion !== undefined ? mappedReleaseVersion : fallbackReleaseVersion;
          if (releaseVersionVal !== undefined && String(releaseVersionVal).trim() !== '') {
            const releaseVersion = String(releaseVersionVal);
            const rawReleasedAt = getOwnDefined(item, ['releasedAt']);
            const releasedAt = rawReleasedAt !== undefined ? String(rawReleasedAt) : occurredAt;
            const relRes = store.query(
              `MERGE (rel:Release {version: $releaseVersion})
               ON CREATE SET rel.releaseVersion = $releaseVersion, rel.releasedAt = $releasedAt
               WITH rel
               MATCH (iss:ProductIssue {issueId: $issueId})
               MERGE (iss)-[:INTRODUCED_IN]->(rel)`,
              { releaseVersion, releasedAt, issueId },
            );
            entitiesCreated += relRes.summary.nodesCreated;
            relationshipsCreated += relRes.summary.relationshipsCreated;
          }
        }

        // Schema-constrained entity extraction: SupportInteraction
        const ownInteractionId = getOwnDefined(item, ['interactionId']);
        if (
          ownInteractionId !== undefined ||
          sourceType === 'support_message' ||
          sourceType === 'support_ticket'
        ) {
          const interactionId =
            ownInteractionId !== undefined
              ? String(ownInteractionId)
              : `interaction-${sourceFileId}-${idx + 1}`;
          const ownStatus = getOwnDefined(item, ['status']);
          const interStatus = ownStatus !== undefined ? String(ownStatus) : 'open';
          const ownChannel = getOwnDefined(item, ['channel']);
          const channel = ownChannel !== undefined ? String(ownChannel) : sourceType;
          const ownSummary = getOwnDefined(item, ['summary']);
          const interSummary = ownSummary !== undefined ? String(ownSummary) : text.slice(0, 120);
          const interRes = store.query(
            `MERGE (si:SupportInteraction {interactionId: $interactionId})
             ON CREATE SET si.interactionId = $interactionId, si.channel = $channel,
                           si.status = $interStatus, si.occurredAt = $occurredAt, si.summary = $interSummary
             WITH si
             MATCH (cust:Customer {customerId: $customerId}), (sr:SourceRecord {recordId: $recordId})
             MERGE (cust)-[:HAD_INTERACTION]->(si)
             MERGE (si)-[:SUPPORTED_BY]->(sr)`,
            { interactionId, channel, interStatus, occurredAt, interSummary, customerId, recordId },
          );
          entitiesCreated += interRes.summary.nodesCreated;
          relationshipsCreated += interRes.summary.relationshipsCreated;

          if (createdIssueId) {
            const escRes = store.query(
              `MATCH (si:SupportInteraction {interactionId: $interactionId}), (iss:ProductIssue {issueId: $issueId})
               MERGE (si)-[:ESCALATED_TO]->(iss)`,
              { interactionId, issueId: createdIssueId },
            );
            relationshipsCreated += escRes.summary.relationshipsCreated;
          }
        }

        // Schema-constrained entity extraction: ChurnEvent
        if (item.churnEventId || item.churnOccurredAt || sourceType === 'churn_event') {
          const churnEventId = String(item.churnEventId || `churn-${sourceFileId}-${idx + 1}`);
          const churnOccurredAt = String(item.churnOccurredAt || occurredAt);
          const statedReason = String(item.statedReason || item.reason || text.slice(0, 100));
          const churnRes = store.query(
            `MERGE (ch:ChurnEvent {churnEventId: $churnEventId})
             ON CREATE SET ch.occurredAt = $churnOccurredAt, ch.statedReason = $statedReason
             WITH ch
             MATCH (cust:Customer {customerId: $customerId})
             MERGE (cust)-[:EXPERIENCED]->(ch)`,
            { churnEventId, churnOccurredAt, statedReason, customerId },
          );
          entitiesCreated += churnRes.summary.nodesCreated;
          relationshipsCreated += churnRes.summary.relationshipsCreated;
        }
      }

      // REL-2: Commit BEFORE updating the manifest so they stay in sync
      store.commitTransaction();
      store.checkpoint();
    } catch (err: unknown) {
      store.rollbackTransaction();
      // Clean up retained file if graph transaction failed
      if (fs.existsSync(sourceFilePath)) {
        fs.unlinkSync(sourceFilePath);
      }
      throw new Error(
        `Failed to commit import into Relate: ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    // Clean up staged memory
    this.staged.delete(req.fileToken);

    // REL-2: Update manifest only AFTER successful commit
    const manifestPath = this.caseManager.getManifestPath(caseId);
    const manifest: CaseManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
    manifest.sources[sourceFileId] = {
      sourceFileId,
      filename: stagedFile.filename,
      sha256: stagedFile.sha256,
      sizeBytes: stagedFile.rawBuffer.length,
      importedAt: new Date().toISOString(),
      mediaType: stagedFile.format === 'json' ? 'application/json' : 'text/csv',
    };
    manifest.updatedAt = new Date().toISOString();
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf-8');

    await this.caseManager.logAudit(caseId, 'import_file', {
      sourceFileId,
      filename: stagedFile.filename,
      sha256: stagedFile.sha256,
      recordsImported,
    });

    return {
      success: true,
      sourceFileId,
      sha256: stagedFile.sha256,
      recordsImported,
      entitiesCreated,
      relationshipsCreated,
    };
  }

  /**
   * Verify whether the retained raw file bytes match the recorded SHA-256 digest.
   * sourceFileId is validated against an allowlist pattern before filesystem use (SEC-4).
   */
  async verifyDigest(
    caseId: string,
    sourceFileId: string,
  ): Promise<{
    sourceFileId: string;
    status: 'verified' | 'mismatch';
    manifestSha256: string;
    computedSha256: string;
  }> {
    // SEC-4: Strict allowlist validation on sourceFileId before any filesystem operation
    if (!SOURCE_FILE_ID_RE.test(sourceFileId)) {
      throw new Error(
        `Invalid sourceFileId format: "${sourceFileId}". Expected file-<8 hex chars>.`,
      );
    }

    const manifestPath = this.caseManager.getManifestPath(caseId);
    if (!fs.existsSync(manifestPath)) {
      throw new Error(`Case "${caseId}" manifest not found.`);
    }

    const manifest: CaseManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
    const sourceMeta = manifest.sources[sourceFileId];
    if (!sourceMeta || !sourceMeta.sha256) {
      throw new Error(`SourceFile "${sourceFileId}" has no recorded SHA-256 digest in manifest.`);
    }

    const sourcesDir = this.caseManager.getSourcesDir(caseId);
    const files = fs.readdirSync(sourcesDir);
    const targetFile = files.find((f) => f === sourceFileId || f.startsWith(`${sourceFileId}_`));

    if (!targetFile) {
      throw new Error(`Retained source file for "${sourceFileId}" not found on disk.`);
    }

    const rawBuffer = fs.readFileSync(path.join(sourcesDir, targetFile));
    const computedSha256 = crypto.createHash('sha256').update(rawBuffer).digest('hex');
    const status = computedSha256 === sourceMeta.sha256 ? 'verified' : 'mismatch';

    return { sourceFileId, status, manifestSha256: sourceMeta.sha256, computedSha256 };
  }
}
