import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  CaseSummary,
  CaseDetail,
  CreateCaseRequest,
  AuditLogEntry,
  BackupSummary,
  RestoreResponse,
  EvidenceEnvelope,
} from '@tracecase/contracts';
import {
  RelateStore,
  initializeSchema,
  seedDemoCase,
  CURRENT_SCHEMA_VERSION,
} from '@tracecase/graph';

export interface CaseManifest {
  caseId: string;
  name: string;
  schemaVersion: number;
  relateVersion: string;
  createdAt: string;
  updatedAt: string;
  sources: Record<
    string,
    {
      sourceFileId: string;
      filename: string;
      sha256: string | null;
      sizeBytes: number;
      importedAt: string;
      mediaType: string;
    }
  >;
  findings: Record<string, unknown>;
}

/** Maximum size of a single audit.jsonl before it is rotated (5 MB) */
const AUDIT_MAX_BYTES = 5 * 1024 * 1024;

export class CaseManager {
  readonly dataDir: string;
  private openStores = new Map<string, RelateStore>();

  constructor(dataDir?: string) {
    this.dataDir = dataDir || path.join(process.cwd(), 'data');
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }
  }

  sanitizeCaseId(caseId: string): string {
    if (!/^[a-zA-Z0-9_-]+$/.test(caseId)) {
      throw new Error(
        `Invalid caseId format: "${caseId}". Only alphanumeric, hyphen, and underscore allowed.`,
      );
    }
    return caseId;
  }

  getCaseDir(caseId: string): string {
    const safeId = this.sanitizeCaseId(caseId);
    return path.join(this.dataDir, 'cases', safeId);
  }

  getGraphDir(caseId: string): string {
    return path.join(this.getCaseDir(caseId), 'graph');
  }

  getSourcesDir(caseId: string): string {
    return path.join(this.getCaseDir(caseId), 'sources');
  }

  getExportsDir(caseId: string): string {
    return path.join(this.getCaseDir(caseId), 'exports');
  }

  getManifestPath(caseId: string): string {
    return path.join(this.getCaseDir(caseId), 'manifest.json');
  }

  getAuditPath(caseId: string): string {
    return path.join(this.getCaseDir(caseId), 'audit.jsonl');
  }

  getFindingsPath(caseId: string): string {
    return path.join(this.getCaseDir(caseId), 'findings.jsonl');
  }

  // ─── Findings Persistence ────────────────────────────────────────────────

  /**
   * Load all persisted findings for a case from disk.
   * Returns a Map keyed by findingId so lookups are O(1).
   */
  loadFindings(caseId: string): Map<string, EvidenceEnvelope> {
    const safeId = this.sanitizeCaseId(caseId);
    const findingsPath = this.getFindingsPath(safeId);
    const map = new Map<string, EvidenceEnvelope>();
    if (!fs.existsSync(findingsPath)) return map;

    const lines = fs.readFileSync(findingsPath, 'utf-8').split('\n').filter(Boolean);
    for (const line of lines) {
      try {
        const envelope: EvidenceEnvelope = JSON.parse(line);
        // Last write wins (most recent review state)
        map.set(envelope.findingId, envelope);
      } catch {
        // Ignore malformed lines
      }
    }
    return map;
  }

  /**
   * Persist a finding (new or reviewed) by appending to findings.jsonl.
   * The last entry for a given findingId takes precedence on load.
   */
  persistFinding(caseId: string, envelope: EvidenceEnvelope): void {
    const safeId = this.sanitizeCaseId(caseId);
    const findingsPath = this.getFindingsPath(safeId);
    fs.appendFileSync(findingsPath, JSON.stringify(envelope) + '\n', 'utf-8');
  }

  // ─── Cases ───────────────────────────────────────────────────────────────

  async listCases(): Promise<CaseSummary[]> {
    const casesRoot = path.join(this.dataDir, 'cases');
    if (!fs.existsSync(casesRoot)) {
      return [];
    }

    const entries = fs.readdirSync(casesRoot, { withFileTypes: true });
    const summaries: CaseSummary[] = [];

    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const manifestPath = path.join(casesRoot, entry.name, 'manifest.json');
      if (!fs.existsSync(manifestPath)) continue;

      try {
        const manifest: CaseManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));

        // Live customer and record count from graph (best-effort; falls back to 0)
        let customerCount = 0;
        let recordCount = 0;
        const graphDir = path.join(casesRoot, entry.name, 'graph');
        if (fs.existsSync(graphDir)) {
          if (this.openStores.has(manifest.caseId)) {
            try {
              const store = this.openStores.get(manifest.caseId)!;
              const r = store.query('MATCH (c:Customer) RETURN count(c) AS cnt');
              customerCount = Number(r.rows[0]?.cnt || 0);
              const rr = store.query('MATCH (r:SourceRecord) RETURN count(r) AS cnt');
              recordCount = Number(rr.rows[0]?.cnt || 0);
            } catch {
              /* non-fatal */
            }
          } else {
            try {
              const store = RelateStore.open(graphDir, { readOnly: true });
              const r = store.query('MATCH (c:Customer) RETURN count(c) AS cnt');
              customerCount = Number(r.rows[0]?.cnt || 0);
              const rr = store.query('MATCH (r:SourceRecord) RETURN count(r) AS cnt');
              recordCount = Number(rr.rows[0]?.cnt || 0);
              store.close();
            } catch {
              /* non-fatal */
            }
          }
        }

        summaries.push({
          caseId: manifest.caseId,
          name: manifest.name,
          schemaVersion: manifest.schemaVersion,
          createdAt: manifest.createdAt,
          updatedAt: manifest.updatedAt,
          customerCount,
          sourceFileCount: Object.keys(manifest.sources || {}).length,
          recordCount,
          status: 'active',
        });
      } catch {
        // Corrupted manifest — surface as degraded entry instead of silently dropping
        summaries.push({
          caseId: entry.name,
          name: entry.name,
          schemaVersion: 0,
          createdAt: '',
          updatedAt: '',
          customerCount: 0,
          sourceFileCount: 0,
          recordCount: 0,
          status: 'error',
        });
      }
    }

    return summaries.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async getCase(caseId: string): Promise<CaseDetail | null> {
    const safeId = this.sanitizeCaseId(caseId);
    const manifestPath = this.getManifestPath(safeId);
    if (!fs.existsSync(manifestPath)) {
      return null;
    }

    const manifest: CaseManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
    const isLocked = this.openStores.has(safeId);

    let customerCount = 0;
    let recordCount = 0;

    if (fs.existsSync(this.getGraphDir(safeId))) {
      try {
        const store = this.openCaseStore(safeId);
        const custRes = store.query('MATCH (c:Customer) RETURN count(c) AS cnt');
        customerCount = Number(custRes.rows[0]?.cnt || 0);

        const recRes = store.query('MATCH (r:SourceRecord) RETURN count(r) AS cnt');
        recordCount = Number(recRes.rows[0]?.cnt || 0);
      } catch {
        // If cannot read counts, fallback to manifest info
      }
    }

    const sourcesList = Object.values(manifest.sources || {}).map((s) => ({
      sourceFileId: s.sourceFileId,
      filename: s.filename,
      sha256: s.sha256,
      sizeBytes: s.sizeBytes,
      importedAt: s.importedAt,
      mediaType: s.mediaType,
    }));

    return {
      caseId: manifest.caseId,
      name: manifest.name,
      schemaVersion: manifest.schemaVersion,
      createdAt: manifest.createdAt,
      updatedAt: manifest.updatedAt,
      customerCount,
      sourceFileCount: Object.keys(manifest.sources || {}).length,
      recordCount,
      // dataPath intentionally omitted — exposes host filesystem layout (SEC-7)
      isLocked,
      status: 'active',
      sources: sourcesList,
    };
  }

  async createCase(req: CreateCaseRequest): Promise<CaseDetail> {
    const caseId = req.caseId
      ? this.sanitizeCaseId(req.caseId)
      : `case-${crypto.randomUUID().slice(0, 8)}`;
    const caseDir = this.getCaseDir(caseId);

    if (fs.existsSync(caseDir)) {
      throw new Error(`Case with ID "${caseId}" already exists.`);
    }

    // Create directory layout
    fs.mkdirSync(caseDir, { recursive: true });
    fs.mkdirSync(this.getGraphDir(caseId), { recursive: true });
    fs.mkdirSync(this.getSourcesDir(caseId), { recursive: true });
    fs.mkdirSync(this.getExportsDir(caseId), { recursive: true });

    const now = new Date().toISOString();
    const manifest: CaseManifest = {
      caseId,
      name: req.name || 'Untitled Case',
      schemaVersion: CURRENT_SCHEMA_VERSION,
      relateVersion: '1.2.0',
      createdAt: now,
      updatedAt: now,
      sources: {},
      findings: {},
    };

    fs.writeFileSync(this.getManifestPath(caseId), JSON.stringify(manifest, null, 2), 'utf-8');

    // Initialize Relate graph schema constraints
    const store = this.openCaseStore(caseId);
    initializeSchema(store);

    await this.logAudit(caseId, 'create_case', { name: req.name });

    return {
      caseId,
      name: manifest.name,
      schemaVersion: manifest.schemaVersion,
      createdAt: manifest.createdAt,
      updatedAt: manifest.updatedAt,
      customerCount: 0,
      sourceFileCount: 0,
      recordCount: 0,
      isLocked: true,
      status: 'active',
    };
  }

  openCaseStore(caseId: string): RelateStore {
    const safeId = this.sanitizeCaseId(caseId);
    if (this.openStores.has(safeId)) {
      return this.openStores.get(safeId)!;
    }

    const graphDir = this.getGraphDir(safeId);
    if (!fs.existsSync(this.getCaseDir(safeId))) {
      throw new Error(`Case "${safeId}" does not exist.`);
    }

    try {
      const store = RelateStore.open(graphDir);
      this.openStores.set(safeId, store);
      return store;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('locked') || msg.includes('RelateStoreError') || msg.includes('already open')) {
        const error = new Error(`Case database for "${safeId}" is locked by another process.`);
        (error as unknown as { code: string }).code = 'STORE_LOCKED';
        throw error;
      }
      throw err;
    }
  }

  closeCaseStore(caseId: string): void {
    const safeId = this.sanitizeCaseId(caseId);
    const store = this.openStores.get(safeId);
    if (store) {
      try {
        store.checkpoint();
        store.close();
      } finally {
        this.openStores.delete(safeId);
      }
    }
  }

  async deleteCase(
    caseId: string,
    confirmationText: string,
  ): Promise<{ success: boolean; deletedCaseId: string }> {
    const safeId = this.sanitizeCaseId(caseId);
    const expected = `DELETE ${safeId}`;
    if (confirmationText !== expected) {
      throw new Error(
        `Deletion confirmation mismatch. Expected "${expected}", received "${confirmationText}".`,
      );
    }

    const caseDir = this.getCaseDir(safeId);
    if (!fs.existsSync(caseDir)) {
      throw new Error(`Case "${safeId}" does not exist.`);
    }

    this.closeCaseStore(safeId);
    fs.rmSync(caseDir, { recursive: true, force: true });

    return { success: true, deletedCaseId: safeId };
  }

  async seedDemo(caseId: string): Promise<{ detail: CaseDetail; alreadySeeded: boolean }> {
    const safeId = this.sanitizeCaseId(caseId);

    // Auto-create case if it does not exist yet (e.g. clean start or direct demo launch)
    if (!fs.existsSync(this.getCaseDir(safeId))) {
      await this.createCase({
        caseId: safeId,
        name: safeId === 'case-alpha' ? 'Northstar Labs — Churn Review' : `Case ${safeId}`,
      });
    }

    const store = this.openCaseStore(safeId);

    // Guard: check if demo source is already in manifest
    const manifestPath = this.getManifestPath(safeId);
    const manifest: CaseManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));

    // Write real deterministic demo source bytes to disk for SHA-256 byte provenance
    const demoPayload = JSON.stringify(
      [
        {
          recordId: 'support:msg-318',
          sourceType: 'support_message',
          occurredAt: '2026-10-04T09:30:00Z',
          text: 'Exports fail for large reports with 500 error on the analytics page.',
          externalId: 'msg-318',
          customerId: 'crm:acct-104',
        },
        {
          recordId: 'support:msg-325',
          sourceType: 'support_message',
          occurredAt: '2026-10-18T14:15:00Z',
          text: 'Still waiting on a fix for large report exports. Critical for quarterly board deck.',
          externalId: 'msg-325',
          customerId: 'crm:acct-104',
        },
      ],
      null,
      2,
    );
    const demoBuffer = Buffer.from(demoPayload, 'utf-8');
    const demoSha256 = crypto.createHash('sha256').update(demoBuffer).digest('hex');
    const demoSourcePath = path.join(this.getSourcesDir(safeId), 'file-demo-001');
    if (!fs.existsSync(demoSourcePath)) {
      fs.writeFileSync(demoSourcePath, demoBuffer);
    }

    if (manifest.sources['file-demo-001'] && manifest.sources['file-demo-001'].sha256) {
      return { detail: (await this.getCase(safeId))!, alreadySeeded: true };
    }

    seedDemoCase(store, safeId);

    // Update manifest with exact-byte hash
    manifest.sources['file-demo-001'] = {
      sourceFileId: 'file-demo-001',
      filename: 'northstar-demo.json',
      sha256: demoSha256,
      sizeBytes: demoBuffer.length,
      importedAt: '2026-10-04T09:30:00Z',
      mediaType: 'application/json',
    };
    manifest.updatedAt = new Date().toISOString();
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf-8');

    // Also update graph SourceFile node with SHA-256
    try {
      store.query(
        `MATCH (f:SourceFile {sourceFileId: 'file-demo-001'})
         SET f.sha256 = $sha256, f.sizeBytes = $sizeBytes, f.digestStatus = 'verified'`,
        { sha256: demoSha256, sizeBytes: demoBuffer.length },
      );
    } catch {
      // Non-fatal if store query cannot set
    }

    await this.logAudit(safeId, 'seed_demo', { customer: 'crm:acct-104' });
    return { detail: (await this.getCase(safeId))!, alreadySeeded: false };
  }

  // ─── Audit Log ───────────────────────────────────────────────────────────

  async logAudit(
    caseId: string,
    action: AuditLogEntry['action'],
    details: Record<string, unknown>,
  ): Promise<void> {
    const safeId = this.sanitizeCaseId(caseId);
    const auditPath = this.getAuditPath(safeId);

    // Size-cap: rotate if audit.jsonl exceeds AUDIT_MAX_BYTES
    if (fs.existsSync(auditPath)) {
      const stat = fs.statSync(auditPath);
      if (stat.size >= AUDIT_MAX_BYTES) {
        const archivePath = auditPath.replace('.jsonl', `-${Date.now()}.jsonl`);
        fs.renameSync(auditPath, archivePath);
      }
    }

    const entry: AuditLogEntry = {
      eventId: `audit-${crypto.randomUUID()}`,
      caseId: safeId,
      timestamp: new Date().toISOString(),
      action,
      details,
    };

    fs.appendFileSync(auditPath, JSON.stringify(entry) + '\n', 'utf-8');
  }

  async getAuditLogs(caseId: string): Promise<AuditLogEntry[]> {
    const safeId = this.sanitizeCaseId(caseId);
    const auditPath = this.getAuditPath(safeId);
    if (!fs.existsSync(auditPath)) {
      return [];
    }

    const lines = fs.readFileSync(auditPath, 'utf-8').split('\n').filter(Boolean);
    return lines.map((l) => JSON.parse(l));
  }

  // ─── Backup & Restore ────────────────────────────────────────────────────

  async createBackup(caseId: string): Promise<BackupSummary> {
    const safeId = this.sanitizeCaseId(caseId);
    const caseDir = this.getCaseDir(safeId);
    if (!fs.existsSync(caseDir)) {
      throw new Error(`Case "${safeId}" not found.`);
    }

    const backupsRoot = path.join(this.dataDir, 'backups', safeId);
    fs.mkdirSync(backupsRoot, { recursive: true });

    const backupId = `backup-${Date.now()}`;
    const backupDir = path.join(backupsRoot, backupId);
    fs.mkdirSync(backupDir, { recursive: true });

    // Ensure checkpoint before copy
    const store = this.openCaseStore(safeId);
    store.checkpoint();

    // Copy graph store, manifest, sources, findings, and audit into backup
    fs.cpSync(this.getGraphDir(safeId), path.join(backupDir, 'graph'), { recursive: true });
    fs.copyFileSync(this.getManifestPath(safeId), path.join(backupDir, 'manifest.json'));

    const sourcesDir = this.getSourcesDir(safeId);
    if (fs.existsSync(sourcesDir)) {
      fs.cpSync(sourcesDir, path.join(backupDir, 'sources'), { recursive: true });
    }
    const findingsPath = this.getFindingsPath(safeId);
    if (fs.existsSync(findingsPath)) {
      fs.copyFileSync(findingsPath, path.join(backupDir, 'findings.jsonl'));
    }
    const auditPath = this.getAuditPath(safeId);
    if (fs.existsSync(auditPath)) {
      fs.copyFileSync(auditPath, path.join(backupDir, 'audit.jsonl'));
    }

    // REL-5: Verify by opening the BACKUP copy (not the live store) read-only
    let nodeCount = 0;
    let relationshipCount = 0;
    let verified = false;
    try {
      const backupStore = RelateStore.open(path.join(backupDir, 'graph'), { readOnly: true });
      nodeCount = Number(
        backupStore.query('MATCH (n) RETURN count(n) AS cnt').rows[0]?.cnt || 0,
      );
      relationshipCount = Number(
        backupStore.query('MATCH ()-[r]->() RETURN count(r) AS cnt').rows[0]?.cnt || 0,
      );
      backupStore.close();
      verified = true;
    } catch {
      // Verification failed — still report the backup but mark unverified
      verified = false;
    }

    await this.logAudit(safeId, 'backup_case', { backupId, nodeCount, relationshipCount, verified });

    const summary: BackupSummary = {
      backupId,
      caseId: safeId,
      createdAt: new Date().toISOString(),
      relateVersion: '1.2.0',
      schemaVersion: CURRENT_SCHEMA_VERSION,
      // backupPath intentionally omitted from public summary to avoid leaking host paths
      verified,
      nodeCount,
      relationshipCount,
    };

    fs.writeFileSync(path.join(backupDir, 'backup-meta.json'), JSON.stringify(summary, null, 2), 'utf-8');

    return summary;
  }

  async listBackups(caseId: string): Promise<BackupSummary[]> {
    const safeId = this.sanitizeCaseId(caseId);
    const backupsRoot = path.join(this.dataDir, 'backups', safeId);
    if (!fs.existsSync(backupsRoot)) {
      return [];
    }

    const entries = fs.readdirSync(backupsRoot, { withFileTypes: true });
    const summaries: BackupSummary[] = [];

    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const metaPath = path.join(backupsRoot, entry.name, 'backup-meta.json');
      if (fs.existsSync(metaPath)) {
        try {
          const meta: BackupSummary = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
          summaries.push(meta);
          continue;
        } catch {
          /* fallback to directory inspection */
        }
      }

      // Fallback if backup-meta.json not present
      summaries.push({
        backupId: entry.name,
        caseId: safeId,
        createdAt: new Date(fs.statSync(path.join(backupsRoot, entry.name)).mtime).toISOString(),
        relateVersion: '1.2.0',
        schemaVersion: CURRENT_SCHEMA_VERSION,
        verified: fs.existsSync(path.join(backupsRoot, entry.name, 'graph')),
        nodeCount: 0,
        relationshipCount: 0,
      });
    }

    return summaries.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async restoreBackup(caseId: string, backupId: string): Promise<RestoreResponse> {
    const safeId = this.sanitizeCaseId(caseId);

    // Sanitize backupId — only allow safe filenames
    if (!/^backup-\d+$/.test(backupId)) {
      throw new Error(`Invalid backupId format: "${backupId}".`);
    }

    const backupDir = path.join(this.dataDir, 'backups', safeId, backupId);
    if (!fs.existsSync(backupDir)) {
      throw new Error(`Backup "${backupId}" not found for case "${safeId}".`);
    }

    // REL-4: Close active store and wait briefly before overwriting
    this.closeCaseStore(safeId);

    // Preserve current case directory to recovery location
    const recoveryDir = path.join(this.dataDir, 'recovery', `${safeId}-${Date.now()}`);
    fs.mkdirSync(path.dirname(recoveryDir), { recursive: true });
    if (fs.existsSync(this.getCaseDir(safeId))) {
      fs.cpSync(this.getCaseDir(safeId), recoveryDir, { recursive: true });
    }

    // Restore graph and manifest
    fs.cpSync(path.join(backupDir, 'graph'), this.getGraphDir(safeId), { recursive: true });
    fs.copyFileSync(path.join(backupDir, 'manifest.json'), this.getManifestPath(safeId));

    // Restore sources, findings, and audit if present in backup
    const backupSourcesDir = path.join(backupDir, 'sources');
    if (fs.existsSync(backupSourcesDir)) {
      fs.cpSync(backupSourcesDir, this.getSourcesDir(safeId), { recursive: true });
    }
    const backupFindingsPath = path.join(backupDir, 'findings.jsonl');
    if (fs.existsSync(backupFindingsPath)) {
      fs.copyFileSync(backupFindingsPath, this.getFindingsPath(safeId));
    }
    const backupAuditPath = path.join(backupDir, 'audit.jsonl');
    if (fs.existsSync(backupAuditPath)) {
      fs.copyFileSync(backupAuditPath, this.getAuditPath(safeId));
    }

    // Verify restored store
    const store = this.openCaseStore(safeId);
    const nodeCount = Number(store.query('MATCH (n) RETURN count(n) AS cnt').rows[0]?.cnt || 0);
    const relCount = Number(
      store.query('MATCH ()-[r]->() RETURN count(r) AS cnt').rows[0]?.cnt || 0,
    );

    await this.logAudit(safeId, 'restore_case', { backupId, nodeCount, relCount });

    return {
      success: true,
      caseId: safeId,
      restoredAt: new Date().toISOString(),
      nodeCount,
      relationshipCount: relCount,
      message: `Case ${safeId} restored from backup ${backupId}. Previous state preserved in recovery directory.`,
    };
  }

  closeAll(): void {
    for (const [, store] of this.openStores) {
      try {
        store.checkpoint();
        store.close();
      } catch {
        // ignore on shutdown
      }
    }
    this.openStores.clear();
  }
}
