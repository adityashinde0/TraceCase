import Fastify, { FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import fs from 'node:fs';
import {
  HealthResponse,
  CreateCaseRequest,
  AskQuestionRequest,
  ReviewFindingRequest,
  EvidenceEnvelope,
  CaseExportEnvelope,
  SourceFile,
} from '@tracecase/contracts';
import { executeQuestionQuery, matchQuestionIntent } from '@tracecase/graph';
import { CaseManager } from './case-manager.js';
import { Importer } from './importer.js';

export interface ServerOptions {
  host?: string;
  port?: number;
  dataDir?: string;
}

const startTime = Date.now();

export function createServer(options: ServerOptions = {}): FastifyInstance {
  const caseManager = new CaseManager(options.dataDir);
  const importer = new Importer(caseManager);

  // In-memory findings cache per case for review workflow
  const caseFindings = new Map<string, Map<string, EvidenceEnvelope>>();

  const app = Fastify({
    logger: {
      level: process.env.NODE_ENV === 'test' ? 'silent' : 'info',
      serializers: {
        req(req) {
          return {
            method: req.method,
            url: req.url,
            remoteAddress: req.socket.remoteAddress,
          };
        },
      },
    },
    bodyLimit: 10 * 1024 * 1024,
  });

  // Strict local origin controls (loopback only)
  app.register(cors, {
    origin: (origin, cb) => {
      if (!origin) {
        cb(null, true);
        return;
      }
      try {
        const url = new URL(origin);
        if (
          (url.hostname === 'localhost' || url.hostname === '127.0.0.1') &&
          (url.port === '5173' || url.port === '4000' || url.port === '3000')
        ) {
          cb(null, true);
          return;
        }
      } catch {
        // Invalid URL
      }
      cb(new Error('Cross-origin request blocked by TraceCase security policy'), false);
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  });

  // Health endpoint
  app.get<{ Reply: HealthResponse }>('/api/v1/health', async () => {
    return {
      status: 'ok',
      version: '0.1.0',
      uptimeSeconds: Math.floor((Date.now() - startTime) / 1000),
      activeCaseId: null,
      relateVersion: '1.2.0',
      timestamp: new Date().toISOString(),
    };
  });

  // --- Case Lifecycle Endpoints ---

  // List all cases
  app.get('/api/v1/cases', async () => {
    const cases = await caseManager.listCases();
    return { cases, total: cases.length };
  });

  // Create new case
  app.post<{ Body: CreateCaseRequest }>('/api/v1/cases', async (request, reply) => {
    const { name, caseId } = request.body || {};
    try {
      const created = await caseManager.createCase({ name, caseId });
      return reply.code(201).send(created);
    } catch (err: unknown) {
      return reply.code(400).send({
        error: 'CASE_CREATION_FAILED',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // Get case details
  app.get<{ Params: { caseId: string } }>('/api/v1/cases/:caseId', async (request, reply) => {
    const { caseId } = request.params;
    try {
      const caseDetail = await caseManager.getCase(caseId);
      if (!caseDetail) {
        return reply.code(404).send({ error: 'NOT_FOUND', message: `Case "${caseId}" not found.` });
      }
      return caseDetail;
    } catch (err: unknown) {
      const code = (err as unknown as { code?: string }).code;
      if (code === 'STORE_LOCKED') {
        return reply.code(423).send({ error: 'STORE_LOCKED', message: (err as Error).message });
      }
      return reply.code(500).send({ error: 'INTERNAL_ERROR', message: (err as Error).message });
    }
  });

  // Delete case (requires explicit confirmation body)
  app.delete<{
    Params: { caseId: string };
    Body: { confirmation: string };
  }>('/api/v1/cases/:caseId', async (request, reply) => {
    const { caseId } = request.params;
    const { confirmation } = request.body || {};
    try {
      const result = await caseManager.deleteCase(caseId, confirmation);
      return result;
    } catch (err: unknown) {
      return reply.code(400).send({
        error: 'DELETION_FAILED',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // Seed synthetic demo case
  app.post<{ Params: { caseId: string } }>(
    '/api/v1/cases/:caseId/demo-seed',
    async (request, reply) => {
      const { caseId } = request.params;
      try {
        const seeded = await caseManager.seedDemo(caseId);
        return seeded;
      } catch (err: unknown) {
        return reply.code(500).send({
          error: 'SEED_FAILED',
          message: err instanceof Error ? err.message : String(err),
        });
      }
    },
  );

  // Get audit log entries
  app.get<{ Params: { caseId: string } }>('/api/v1/cases/:caseId/audit', async (request, reply) => {
    const { caseId } = request.params;
    try {
      const logs = await caseManager.getAuditLogs(caseId);
      return { caseId, logs };
    } catch (err: unknown) {
      return reply.code(500).send({
        error: 'AUDIT_FETCH_FAILED',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // --- Import Endpoints ---

  // Preview import
  app.post<{
    Params: { caseId: string };
    Body: { filename: string; format: 'json' | 'csv'; contentBase64: string };
  }>('/api/v1/cases/:caseId/imports/preview', async (request, reply) => {
    const { caseId } = request.params;
    try {
      const preview = await importer.preview(caseId, request.body);
      return preview;
    } catch (err: unknown) {
      return reply.code(400).send({
        error: 'IMPORT_PREVIEW_FAILED',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // Commit import
  app.post<{
    Params: { caseId: string };
    Body: { fileToken: string; customerId?: string };
  }>('/api/v1/cases/:caseId/imports/commit', async (request, reply) => {
    const { caseId } = request.params;
    try {
      const result = await importer.commit(caseId, request.body);
      return result;
    } catch (err: unknown) {
      return reply.code(400).send({
        error: 'IMPORT_COMMIT_FAILED',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // Verify SHA-256 digest
  app.post<{
    Params: { caseId: string; sourceFileId: string };
  }>('/api/v1/cases/:caseId/imports/:sourceFileId/verify-digest', async (request, reply) => {
    const { caseId, sourceFileId } = request.params;
    try {
      const verified = await importer.verifyDigest(caseId, sourceFileId);
      return verified;
    } catch (err: unknown) {
      return reply.code(400).send({
        error: 'DIGEST_VERIFICATION_FAILED',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // --- Questions, Evidence Envelopes & Findings ---

  // Ask question / execute intent
  app.post<{
    Params: { caseId: string };
    Body: AskQuestionRequest;
  }>('/api/v1/cases/:caseId/questions', async (request, reply) => {
    const { caseId } = request.params;
    const { questionText, intent, customerId } = request.body || {};

    if (!questionText) {
      return reply.code(400).send({ error: 'MISSING_QUESTION', message: 'questionText is required.' });
    }

    const matchedIntent = intent || matchQuestionIntent(questionText);
    if (!matchedIntent) {
      return {
        supported: false,
        message:
          'Question is not currently supported by allowlisted intent catalog. Supported topics include documented complaints, unresolved issue timelines, and repeated bug associations.',
      };
    }

    try {
      const store = caseManager.openCaseStore(caseId);

      // Default customer from graph if not specified
      let targetCustId = customerId;
      if (!targetCustId) {
        const custRes = store.query('MATCH (c:Customer) RETURN c.customerId AS id LIMIT 1');
        targetCustId = custRes.rows[0]?.id ? String(custRes.rows[0].id) : 'crm:acct-104';
      }

      const envelope = executeQuestionQuery(store, {
        intent: matchedIntent,
        questionText,
        customerId: targetCustId,
      });

      // Cache finding in case findings map
      if (!caseFindings.has(caseId)) {
        caseFindings.set(caseId, new Map());
      }
      caseFindings.get(caseId)!.set(envelope.findingId, envelope);

      await caseManager.logAudit(caseId, 'ask_question', {
        findingId: envelope.findingId,
        intent: matchedIntent,
        recordCount: envelope.records.length,
      });

      return {
        supported: true,
        intent: matchedIntent,
        evidenceEnvelope: envelope,
      };
    } catch (err: unknown) {
      return reply.code(500).send({
        error: 'QUERY_EXECUTION_FAILED',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // Get raw source record details for citation drawer
  app.get<{
    Params: { caseId: string; recordId: string };
  }>('/api/v1/cases/:caseId/records/:recordId', async (request, reply) => {
    const { caseId, recordId } = request.params;
    try {
      const store = caseManager.openCaseStore(caseId);
      const res = store.query(
        `MATCH (r:SourceRecord {recordId: $recordId})
         OPTIONAL MATCH (f:SourceFile)-[:CONTAINS_RECORD]->(r)
         RETURN r.recordId AS recordId, r.sourceType AS sourceType, r.externalId AS externalId,
                r.occurredAt AS occurredAt, r.text AS text, f.sourceFileId AS sourceFileId,
                f.filename AS filename, f.sha256 AS sha256`,
        { recordId },
      );

      if (res.rows.length === 0) {
        return reply.code(404).send({ error: 'RECORD_NOT_FOUND', message: `Record "${recordId}" not found.` });
      }

      return res.rows[0];
    } catch (err: unknown) {
      return reply.code(500).send({
        error: 'RECORD_FETCH_FAILED',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // Review finding (accept, edit, reject)
  app.post<{
    Params: { caseId: string; findingId: string };
    Body: ReviewFindingRequest;
  }>('/api/v1/cases/:caseId/findings/:findingId/review', async (request, reply) => {
    const { caseId, findingId } = request.params;
    const { status, userNotes } = request.body || {};

    const findingsMap = caseFindings.get(caseId);
    const finding = findingsMap?.get(findingId);

    if (!finding) {
      return reply.code(404).send({ error: 'FINDING_NOT_FOUND', message: `Finding "${findingId}" not found.` });
    }

    finding.status = status;
    finding.reviewedAt = new Date().toISOString();
    finding.userNotes = userNotes;

    await caseManager.logAudit(caseId, 'review_finding', {
      findingId,
      status,
      userNotes,
    });

    return finding;
  });

  // List reviewed findings for case
  app.get<{ Params: { caseId: string } }>('/api/v1/cases/:caseId/findings', async (request) => {
    const { caseId } = request.params;
    const findingsMap = caseFindings.get(caseId);
    const findings = findingsMap ? Array.from(findingsMap.values()) : [];
    return { caseId, findings };
  });

  // --- Export and Backup Endpoints ---

  // Evidence Report Export
  app.get<{ Params: { caseId: string } }>('/api/v1/cases/:caseId/export', async (request, reply) => {
    const { caseId } = request.params;
    try {
      const caseDetail = await caseManager.getCase(caseId);
      if (!caseDetail) {
        return reply.code(404).send({ error: 'CASE_NOT_FOUND', message: `Case "${caseId}" not found.` });
      }

      const manifestPath = caseManager.getManifestPath(caseId);
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
      const sources: SourceFile[] = Object.values(manifest.sources || {}).map((val: unknown) => {
        const s = val as Record<string, unknown>;
        return {
          sourceFileId: String(s.sourceFileId || ''),
          filename: String(s.filename || ''),
          sha256: s.sha256 ? String(s.sha256) : null,
          digestStatus: s.sha256 ? 'verified' : 'not-computed-demo',
          importedAt: String(s.importedAt || ''),
          mediaType: String(s.mediaType || 'application/json'),
          sizeBytes: Number(s.sizeBytes || 0),
        };
      });

      const findings = caseFindings.get(caseId) ? Array.from(caseFindings.get(caseId)!.values()) : [];
      const auditLogs = await caseManager.getAuditLogs(caseId);

      const exportEnvelope: CaseExportEnvelope = {
        exportId: `export-${Date.now()}`,
        caseId,
        caseName: caseDetail.name,
        schemaVersion: caseDetail.schemaVersion,
        exportedAt: new Date().toISOString(),
        findings,
        sources,
        auditCount: auditLogs.length,
        disclaimer:
          'This TraceCase export organizes retrievable factual records and reviewed findings. SHA-256 digests verify source byte integrity relative to ingestion. The graph demonstrates documented temporal association and reviewed relationships; it does not establish causality or legal admissibility.',
      };

      await caseManager.logAudit(caseId, 'export_report', { exportId: exportEnvelope.exportId });
      return exportEnvelope;
    } catch (err: unknown) {
      return reply.code(500).send({
        error: 'EXPORT_FAILED',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // Create verified backup
  app.post<{ Params: { caseId: string } }>('/api/v1/cases/:caseId/backup', async (request, reply) => {
    const { caseId } = request.params;
    try {
      const backup = await caseManager.createBackup(caseId);
      return backup;
    } catch (err: unknown) {
      return reply.code(500).send({
        error: 'BACKUP_FAILED',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // Restore backup
  app.post<{
    Params: { caseId: string };
    Body: { backupId: string };
  }>('/api/v1/cases/:caseId/restore', async (request, reply) => {
    const { caseId } = request.params;
    const { backupId } = request.body || {};
    try {
      const res = await caseManager.restoreBackup(caseId, backupId);
      return res;
    } catch (err: unknown) {
      return reply.code(500).send({
        error: 'RESTORE_FAILED',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // Hook to cleanly close all stores on server shutdown
  app.addHook('onClose', async () => {
    caseManager.closeAll();
  });

  return app;
}
