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

export class Importer {
  private staged = new Map<string, StagedFile>();
  private caseManager: CaseManager;

  constructor(caseManager: CaseManager) {
    this.caseManager = caseManager;
  }

  /**
   * Safe parser for simple CSV content
   */
  private parseCSV(text: string): Array<Record<string, unknown>> {
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) {
      return [];
    }

    const headers = lines[0].split(',').map((h) => h.trim().replace(/^["']|["']$/g, ''));
    const records: Array<Record<string, unknown>> = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      // Regex to split on comma outside quotes
      const values = line.match(/(?:[^\s",]+|"[^"]*")+/g) || line.split(',');
      const record: Record<string, unknown> = {};

      for (let j = 0; j < headers.length; j++) {
        const val = values[j] ? values[j].trim().replace(/^["']|["']$/g, '') : '';
        record[headers[j]] = val;
      }
      records.push(record);
    }

    return records;
  }

  /**
   * Preview an import file without committing it to the database
   */
  async preview(caseId: string, req: ImportPreviewRequest): Promise<ImportPreviewResponse> {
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
        } else if (parsed && typeof parsed === 'object' && Array.isArray((parsed as { records?: unknown[] }).records)) {
          parsedRecords = (parsed as { records: Array<Record<string, unknown>> }).records;
        } else {
          parsedRecords = [parsed];
        }
      } catch (err: unknown) {
        throw new Error(`Failed to parse JSON file: ${err instanceof Error ? err.message : String(err)}`);
      }
    } else if (req.format === 'csv') {
      parsedRecords = this.parseCSV(text);
    } else {
      throw new Error(`Unsupported format: "${req.format}". Only "json" and "csv" are supported.`);
    }

    // Check for duplicate file by sha256 in manifest
    const manifestPath = this.caseManager.getManifestPath(caseId);
    if (fs.existsSync(manifestPath)) {
      const manifest: CaseManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
      const existing = Object.values(manifest.sources || {}).find((s) => s.sha256 === sha256);
      if (existing) {
        warnings.push(`File matches exact SHA-256 digest of previously imported file "${existing.filename}".`);
      }
    }

    const detectedFields = parsedRecords.length > 0 ? Object.keys(parsedRecords[0]) : [];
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
   * Commit a staged import file into the Relate case graph and retain raw source bytes
   */
  async commit(caseId: string, req: ImportCommitRequest): Promise<ImportCommitResponse> {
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
        {
          caseId,
          customerId,
          displayName: customerId,
        },
      );
      entitiesCreated += custRes.summary.nodesCreated;
      relationshipsCreated += custRes.summary.relationshipsCreated;

      // 3. Ingest each row/record
      for (let idx = 0; idx < stagedFile.parsedRecords.length; idx++) {
        const item = stagedFile.parsedRecords[idx];
        const recordId = `rec-${sourceFileId}-${idx + 1}`;
        const text = String(item.text || item.message || item.summary || item.description || JSON.stringify(item));
        const occurredAt = String(item.timestamp || item.occurredAt || item.date || new Date().toISOString());
        const sourceType = String(item.type || item.sourceType || 'imported_record');

        const recRes = store.query(
          `MERGE (sr:SourceRecord {recordId: $recordId})
           ON CREATE SET sr.sourceType = $sourceType, sr.occurredAt = $occurredAt,
                         sr.text = $text, sr.sourceFileId = $sourceFileId
           WITH sr
           MATCH (sf:SourceFile {sourceFileId: $sourceFileId}), (cust:Customer {customerId: $customerId})
           MERGE (sf)-[:CONTAINS_RECORD]->(sr)
           MERGE (sr)-[:ABOUT_CUSTOMER]->(cust)`,
          {
            recordId,
            sourceType,
            occurredAt,
            text,
            sourceFileId,
            customerId,
          },
        );
        recordsImported++;
        entitiesCreated += recRes.summary.nodesCreated;
        relationshipsCreated += recRes.summary.relationshipsCreated;

        // If the record represents a complaint or issue, create normalized entity
        if (item.complaint || item.category || item.summary) {
          const compId = `comp-${sourceFileId}-${idx + 1}`;
          const summary = String(item.complaint || item.summary || text.slice(0, 100));
          const compRes = store.query(
            `MERGE (cp:Complaint {complaintId: $compId})
             ON CREATE SET cp.summary = $summary, cp.observedAt = $occurredAt
             WITH cp
             MATCH (cust:Customer {customerId: $customerId}), (sr:SourceRecord {recordId: $recordId})
             MERGE (cust)-[:RAISED]->(cp)
             MERGE (cp)-[:SUPPORTED_BY]->(sr)`,
            {
              compId,
              summary,
              occurredAt,
              customerId,
              recordId,
            },
          );
          entitiesCreated += compRes.summary.nodesCreated;
          relationshipsCreated += compRes.summary.relationshipsCreated;
        }
      }

      store.commitTransaction();
      store.checkpoint();
    } catch (err: unknown) {
      store.rollbackTransaction();
      // Clean up retained file if graph transaction failed
      if (fs.existsSync(sourceFilePath)) {
        fs.unlinkSync(sourceFilePath);
      }
      throw new Error(`Failed to commit import into Relate: ${err instanceof Error ? err.message : String(err)}`);
    }

    // Clean up staged memory
    this.staged.delete(req.fileToken);

    // Update manifest with exact SHA-256 digest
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
   * Verify whether the retained raw file bytes match the recorded SHA-256 digest
   */
  async verifyDigest(caseId: string, sourceFileId: string): Promise<{
    sourceFileId: string;
    status: 'verified' | 'mismatch';
    manifestSha256: string;
    computedSha256: string;
  }> {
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
    const targetFile = files.find((f) => f.startsWith(`${sourceFileId}_`));

    if (!targetFile) {
      throw new Error(`Retained source file for "${sourceFileId}" not found on disk.`);
    }

    const rawBuffer = fs.readFileSync(path.join(sourcesDir, targetFile));
    const computedSha256 = crypto.createHash('sha256').update(rawBuffer).digest('hex');

    const status = computedSha256 === sourceMeta.sha256 ? 'verified' : 'mismatch';

    return {
      sourceFileId,
      status,
      manifestSha256: sourceMeta.sha256,
      computedSha256,
    };
  }
}
