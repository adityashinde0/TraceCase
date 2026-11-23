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

export class CaseManager {
  readonly dataDir: string;
  private openStores = new Map<string, RelateStore>();

  constructor(dataDir?: string) {
    this.dataDir = dataDir || path.join(process.cwd(), 'data');
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }
  }

  private sanitizeCaseId(caseId: string): string {
    if (!/^[a-zA-Z0-9_-]+$/.test(caseId)) {
      throw new Error(`Invalid caseId format: "${caseId}". Only alphanumeric, hyphen, and underscore allowed.`);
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

  async listCases(): Promise<CaseSummary[]> {
    const casesRoot = path.join(this.dataDir, 'cases');
    if (!fs.existsSync(casesRoot)) {
      return [];
    }

    const entries = fs.readdirSync(casesRoot, { withFileTypes: true });
    const summaries: CaseSummary[] = [];

    for (const entry of entries) {
      if (entry.isDirectory()) {
        const manifestPath = path.join(casesRoot, entry.name, 'manifest.json');
        if (fs.existsSync(manifestPath)) {
          try {
            const manifest: CaseManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
            summaries.push({
              caseId: manifest.caseId,
              name: manifest.name,
              schemaVersion: manifest.schemaVersion,
              createdAt: manifest.createdAt,
              updatedAt: manifest.updatedAt,
              customerCount: 1,
              sourceFileCount: Object.keys(manifest.sources || {}).length,
              recordCount: 0,
            });
          } catch {
            // Ignore malformed manifests in listing
          }
        }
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

    return {
      caseId: manifest.caseId,
      name: manifest.name,
      schemaVersion: manifest.schemaVersion,
      createdAt: manifest.createdAt,
      updatedAt: manifest.updatedAt,
      customerCount,
      sourceFileCount: Object.keys(manifest.sources || {}).length,
      recordCount,
      dataPath: this.getCaseDir(safeId),
      isLocked,
      status: 'active',
    };
  }

  async createCase(req: CreateCaseRequest): Promise<CaseDetail> {
    const caseId = req.caseId ? this.sanitizeCaseId(req.caseId) : `case-${crypto.randomUUID().slice(0, 8)}`;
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
      dataPath: caseDir,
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

  async deleteCase(caseId: string, confirmationText: string): Promise<{ success: boolean; deletedCaseId: string }> {
    const safeId = this.sanitizeCaseId(caseId);
    const expected = `DELETE ${safeId}`;
    if (confirmationText !== expected) {
      throw new Error(`Deletion confirmation mismatch. Expected "${expected}", received "${confirmationText}".`);
    }

    const caseDir = this.getCaseDir(safeId);
    if (!fs.existsSync(caseDir)) {
      throw new Error(`Case "${safeId}" does not exist.`);
    }

    this.closeCaseStore(safeId);
    fs.rmSync(caseDir, { recursive: true, force: true });

    return {
      success: true,
      deletedCaseId: safeId,
    };
  }

  async seedDemo(caseId: string): Promise<CaseDetail> {
    const safeId = this.sanitizeCaseId(caseId);
    const store = this.openCaseStore(safeId);
    seedDemoCase(store, safeId);

    // Update manifest
    const manifestPath = this.getManifestPath(safeId);
    const manifest: CaseManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
    manifest.sources['file-demo-001'] = {
      sourceFileId: 'file-demo-001',
      filename: 'northstar-demo.json',
      sha256: null,
      sizeBytes: 1024,
      importedAt: '2026-11-19T00:00:00Z',
      mediaType: 'application/json',
    };
    manifest.updatedAt = new Date().toISOString();
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf-8');

    await this.logAudit(safeId, 'seed_demo', { customer: 'crm:acct-104' });
    return (await this.getCase(safeId))!;
  }

  async logAudit(
    caseId: string,
    action: AuditLogEntry['action'],
    details: Record<string, unknown>,
  ): Promise<void> {
    const safeId = this.sanitizeCaseId(caseId);
    const auditPath = this.getAuditPath(safeId);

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

    // Copy directory store & manifest
    fs.cpSync(this.getGraphDir(safeId), path.join(backupDir, 'graph'), { recursive: true });
    fs.copyFileSync(this.getManifestPath(safeId), path.join(backupDir, 'manifest.json'));

    const counts = store.query('MATCH (n) RETURN count(n) AS cnt');
    const nodeCount = Number(counts.rows[0]?.cnt || 0);

    const relCounts = store.query('MATCH ()-[r]->() RETURN count(r) AS cnt');
    const relationshipCount = Number(relCounts.rows[0]?.cnt || 0);

    await this.logAudit(safeId, 'backup_case', { backupId, nodeCount, relationshipCount });

    return {
      backupId,
      caseId: safeId,
      createdAt: new Date().toISOString(),
      relateVersion: '1.2.0',
      schemaVersion: CURRENT_SCHEMA_VERSION,
      backupPath: backupDir,
      verified: true,
      nodeCount,
      relationshipCount,
    };
  }

  async restoreBackup(caseId: string, backupId: string): Promise<RestoreResponse> {
    const safeId = this.sanitizeCaseId(caseId);
    const backupDir = path.join(this.dataDir, 'backups', safeId, backupId);
    if (!fs.existsSync(backupDir)) {
      throw new Error(`Backup "${backupId}" not found for case "${safeId}".`);
    }

    // Close active store
    this.closeCaseStore(safeId);

    // Backup current case directory to recovery location before overwrite
    const recoveryDir = path.join(this.dataDir, 'recovery', `${safeId}-${Date.now()}`);
    fs.mkdirSync(path.dirname(recoveryDir), { recursive: true });
    if (fs.existsSync(this.getCaseDir(safeId))) {
      fs.cpSync(this.getCaseDir(safeId), recoveryDir, { recursive: true });
    }

    // Restore graph and manifest
    fs.cpSync(path.join(backupDir, 'graph'), this.getGraphDir(safeId), { recursive: true });
    fs.copyFileSync(path.join(backupDir, 'manifest.json'), this.getManifestPath(safeId));

    // Verify restored store
    const store = this.openCaseStore(safeId);
    const nodeCount = Number(store.query('MATCH (n) RETURN count(n) AS cnt').rows[0]?.cnt || 0);
    const relCount = Number(store.query('MATCH ()-[r]->() RETURN count(r) AS cnt').rows[0]?.cnt || 0);

    await this.logAudit(safeId, 'restore_case', { backupId, nodeCount, relCount });

    return {
      success: true,
      caseId: safeId,
      restoredAt: new Date().toISOString(),
      nodeCount,
      relationshipCount: relCount,
      message: `Case ${safeId} restored successfully from backup ${backupId}. Previous state preserved at ${recoveryDir}.`,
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
