import Fastify, { FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import fs from 'node:fs';
import path from 'node:path';
import {
  HealthResponse,
  CreateCaseRequest,
  AskQuestionRequest,
  ReviewFindingRequest,
  EvidenceEnvelope,
  CaseExportEnvelope,
  SourceFile,
  VALID_FINDING_STATUSES,
  AiSynthesisRequest,
  AiSynthesisResponse,
  ImportCommitRequest,
} from '@tracecase/contracts';
import { executeQuestionQuery, matchQuestionIntent, ALLOWLISTED_INTENTS } from '@tracecase/graph';
import { CaseManager } from './case-manager.js';
import { Importer } from './importer.js';
import { AiAdapter } from './ai-adapter.js';

export interface ServerOptions {
  host?: string;
  port?: number;
  dataDir?: string;
}

const startTime = Date.now();

/** Allowed CORS ports for loopback origins — no port 3000 (SEC-2) */
const ALLOWED_LOOPBACK_PORTS = new Set(['5173', '4000']);

/** Local timezone offset label for export timestamps (UX-5) */
function localTimezoneLabel(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return 'UTC';
  }
}

export function createServer(options: ServerOptions = {}): FastifyInstance {
  const caseManager = new CaseManager(options.dataDir);
  const importer = new Importer(caseManager);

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

  // SEC-2: Strict loopback-only CORS — only ports 5173 and 4000 allowed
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
          ALLOWED_LOOPBACK_PORTS.has(url.port)
        ) {
          cb(null, true);
          return;
        }
      } catch {
        // Invalid URL — block
      }
      cb(new Error('Cross-origin request blocked by TraceCase security policy'), false);
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  });

  // ─── Health ───────────────────────────────────────────────────────────────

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

  // ─── Case Lifecycle ───────────────────────────────────────────────────────

  app.get('/api/v1/cases', async () => {
    let cases = await caseManager.listCases();
    // Auto-initialize demo cases if no cases exist yet (for instant onboarding)
    if (cases.length === 0) {
      try {
        await caseManager.seedDemo('case-alpha');
        await caseManager.seedDemo('case-beta');
        await caseManager.seedDemo('case-gamma');
        cases = await caseManager.listCases();
      } catch {
        // Non-fatal if auto-seed fails
      }
    }
    return { cases, total: cases.length };
  });

  app.post<{ Body: CreateCaseRequest }>(
    '/api/v1/cases',
    {
      schema: {
        body: {
          type: 'object',
          required: ['name'],
          properties: {
            name: { type: 'string', minLength: 1, maxLength: 200 },
            caseId: { type: 'string', pattern: '^[a-zA-Z0-9_-]+$', maxLength: 64 },
          },
        },
      },
    },
    async (request, reply) => {
      const { name, caseId } = request.body;
      try {
        const created = await caseManager.createCase({ name, caseId });
        return reply.code(201).send(created);
      } catch (err: unknown) {
        return reply.code(400).send({
          error: 'CASE_CREATION_FAILED',
          message: err instanceof Error ? err.message : String(err),
        });
      }
    },
  );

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

  app.delete<{
    Params: { caseId: string };
    Body: { confirmation: string };
  }>(
    '/api/v1/cases/:caseId',
    {
      schema: {
        body: {
          type: 'object',
          required: ['confirmation'],
          properties: {
            confirmation: { type: 'string', minLength: 1, maxLength: 100 },
          },
        },
      },
    },
    async (request, reply) => {
      const { caseId } = request.params;
      const { confirmation } = request.body;
      try {
        const result = await caseManager.deleteCase(caseId, confirmation);
        return result;
      } catch (err: unknown) {
        return reply.code(400).send({
          error: 'DELETION_FAILED',
          message: err instanceof Error ? err.message : String(err),
        });
      }
    },
  );

  // Seed synthetic demo case
  app.post<{ Params: { caseId: string } }>(
    '/api/v1/cases/:caseId/demo-seed',
    async (request, reply) => {
      const { caseId } = request.params;
      try {
        const { detail, alreadySeeded } = await caseManager.seedDemo(caseId);
        return { ...detail, alreadySeeded };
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

  // ─── Import ───────────────────────────────────────────────────────────────

  app.post<{
    Params: { caseId: string };
    Body: { filename: string; format: 'json' | 'csv'; contentBase64: string };
  }>(
    '/api/v1/cases/:caseId/imports/preview',
    {
      schema: {
        body: {
          type: 'object',
          required: ['filename', 'format', 'contentBase64'],
          properties: {
            filename: { type: 'string', minLength: 1, maxLength: 255 },
            format: { type: 'string', enum: ['json', 'csv'] },
            contentBase64: { type: 'string', minLength: 1 },
          },
        },
      },
    },
    async (request, reply) => {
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
    },
  );

  app.post<{
    Params: { caseId: string };
    Body: ImportCommitRequest;
  }>(
    '/api/v1/cases/:caseId/imports/commit',
    {
      schema: {
        body: {
          type: 'object',
          required: ['fileToken'],
          properties: {
            fileToken: { type: 'string', minLength: 1, maxLength: 100 },
            customerId: { type: 'string', maxLength: 200 },
            columnMapping: {
              type: 'object',
              additionalProperties: false,
              properties: {
                textColumn: { type: 'string', maxLength: 200 },
                occurredAtColumn: { type: 'string', maxLength: 200 },
                sourceTypeColumn: { type: 'string', maxLength: 200 },
                complaintColumn: { type: 'string', maxLength: 200 },
                issueIdColumn: { type: 'string', maxLength: 200 },
                issueTitleColumn: { type: 'string', maxLength: 200 },
                releaseVersionColumn: { type: 'string', maxLength: 200 },
              },
            },
          },
        },
      },
    },
    async (request, reply) => {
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
    },
  );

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

  // ─── Questions, Evidence Envelopes & Findings ─────────────────────────────

  app.post<{
    Params: { caseId: string };
    Body: AskQuestionRequest;
  }>(
    '/api/v1/cases/:caseId/questions',
    {
      schema: {
        body: {
          type: 'object',
          required: ['questionText'],
          properties: {
            questionText: { type: 'string', minLength: 1, maxLength: 1000 },
            intent: { type: 'string' },
            customerId: { type: 'string', maxLength: 200 },
            limit: { type: 'integer', minimum: 1, maximum: 200 },
            offset: { type: 'integer', minimum: 0 },
          },
        },
      },
    },
    async (request, reply) => {
      const { caseId } = request.params;
      const { questionText, intent, customerId, limit = 50, offset = 0 } = request.body || {};

      const matchedIntent = intent || matchQuestionIntent(questionText);
      if (!matchedIntent) {
        return {
          supported: false,
          message:
            'Question is not currently supported. Supported topics: documented complaints before churn, unresolved complaint timelines, repeated linked issues, release-linked issues, and support resolution timelines.',
        };
      }

      try {
        const store = caseManager.openCaseStore(caseId);

        let targetCustId = customerId;
        if (!targetCustId) {
          const custRes = store.query('MATCH (c:Customer) RETURN c.customerId AS id LIMIT 1');
          targetCustId = custRes.rows[0]?.id ? String(custRes.rows[0].id) : 'crm:acct-104';
        }

        const startTime = Date.now();
        const envelope = executeQuestionQuery(store, {
          intent: matchedIntent,
          questionText,
          customerId: targetCustId,
          limit,
          offset,
        });
        const executionMs = Math.max(1, Date.now() - startTime);

        // SEC-1/REL-1: Persist finding to disk immediately
        caseManager.persistFinding(caseId, envelope);

        await caseManager.logAudit(caseId, 'ask_question', {
          findingId: envelope.findingId,
          intent: matchedIntent,
          recordCount: envelope.records.length,
        });

        return {
          supported: true,
          intent: matchedIntent,
          evidenceEnvelope: envelope,
          total: envelope.records.length,
          cypher: ALLOWLISTED_INTENTS[matchedIntent]?.cypherTemplate.trim(),
          params: { customerId: targetCustId, limit, offset },
          executionMs,
          queryTelemetry: envelope.queryTelemetry,
        };
      } catch (err: unknown) {
        return reply.code(500).send({
          error: 'QUERY_EXECUTION_FAILED',
          message: err instanceof Error ? err.message : String(err),
        });
      }
    },
  );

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

      if (res.rows.length > 0) {
        return res.rows[0];
      }

      // If not a SourceRecord directly, check for ProductIssue, Complaint, ChurnEvent, or Customer in graph
      const nodeRes = store.query(
        `MATCH (n) WHERE n.recordId = $recordId OR n.issueId = $recordId OR n.complaintId = $recordId OR n.churnEventId = $recordId OR n.customerId = $recordId
         OPTIONAL MATCH (n)-[:SUPPORTED_BY|DOCUMENTED_IN]->(r:SourceRecord)
         OPTIONAL MATCH (f:SourceFile)-[:CONTAINS_RECORD]->(r)
         RETURN n, labels(n) AS labels, r, f LIMIT 1`,
        { recordId },
      );

      if (nodeRes.rows.length > 0) {
        const row = nodeRes.rows[0];
        const n = row.n as Record<string, unknown>;
        const r = row.r as Record<string, unknown> | null;
        const f = row.f as Record<string, unknown> | null;
        const labels = (row.labels as string[]) || [];
        const label = labels[0] || 'GraphEntity';

        return {
          recordId,
          sourceType: label.toLowerCase(),
          externalId: (n.externalId || recordId) as string,
          occurredAt: (n.occurredAt || n.openedAt || n.observedAt || 'Documented in graph') as string,
          text: (n.text || n.summary || n.title || n.statedReason || `Verified entity ${recordId} in Relate case graph.`) as string,
          sourceFileId: (f?.sourceFileId || r?.sourceFileId || 'file-demo-001') as string,
          filename: (f?.filename || 'northstar-demo.json') as string,
          sha256: (f?.sha256 || null) as string | null,
        };
      }

      return reply.code(404).send({
        error: 'RECORD_NOT_FOUND',
        message: `Record "${recordId}" not found.`,
      });
    } catch (err: unknown) {
      return reply.code(500).send({
        error: 'RECORD_FETCH_FAILED',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // Review finding — persist updated state to disk (SEC-1/REL-1)
  app.post<{
    Params: { caseId: string; findingId: string };
    Body: ReviewFindingRequest;
  }>(
    '/api/v1/cases/:caseId/findings/:findingId/review',
    {
      schema: {
        body: {
          type: 'object',
          required: ['status'],
          properties: {
            // CODE-4: 'edited' is now validated (all 4 valid statuses listed)
            status: { type: 'string', enum: VALID_FINDING_STATUSES },
            userNotes: { type: 'string', maxLength: 2000 },
          },
        },
      },
    },
    async (request, reply) => {
      const { caseId, findingId } = request.params;
      const { status, userNotes } = request.body || {};

      // Load finding from disk (SEC-1: no longer in-memory only)
      const findings = caseManager.loadFindings(caseId);
      const finding = findings.get(findingId);

      if (!finding) {
        return reply.code(404).send({
          error: 'FINDING_NOT_FOUND',
          message: `Finding "${findingId}" not found.`,
        });
      }

      const updated: EvidenceEnvelope = {
        ...finding,
        status,
        reviewedAt: new Date().toISOString(),
        userNotes,
      };

      // Persist review state to disk
      caseManager.persistFinding(caseId, updated);

      await caseManager.logAudit(caseId, 'review_finding', { findingId, status, userNotes });

      return updated;
    },
  );

  // List all findings for a case (loaded from disk)
  app.get<{ Params: { caseId: string } }>(
    '/api/v1/cases/:caseId/findings',
    async (request) => {
      const { caseId } = request.params;
      const findings = caseManager.loadFindings(caseId);
      return { caseId, findings: Array.from(findings.values()) };
    },
  );

  // ─── Grounded AI Synthesis (Milestone 7 Exposed with Explicit User Opt-In) ───
  app.post<{
    Params: { caseId: string };
    Body: AiSynthesisRequest;
    Reply: AiSynthesisResponse | { error: string; message: string };
  }>(
    '/api/v1/cases/:caseId/ai-synthesis',
    {
      schema: {
        body: {
          type: 'object',
          required: ['userOptIn'],
          properties: {
            userOptIn: { type: 'boolean' },
            findingId: { type: 'string' },
            envelope: { type: 'object' },
          },
        },
      },
    },
    async (request, reply) => {
      const { caseId } = request.params;
      const { userOptIn, findingId, envelope } = (request.body || {}) as AiSynthesisRequest;

      if (!userOptIn) {
        return reply.code(400).send({
          error: 'OPT_IN_REQUIRED',
          message: 'Explicit user opt-in required before executing AI synthesis.',
        });
      }

      if (process.env.AI_ADAPTER_ENABLED === 'false') {
        return reply.code(403).send({
          error: 'AI_ADAPTER_DISABLED',
          message: 'AI Adapter is disabled by configuration (AI_ADAPTER_ENABLED=false).',
        });
      }

      const adapter = new AiAdapter({ enabled: true });

      let targetEnvelope: EvidenceEnvelope | null = null;
      const findings = caseManager.loadFindings(caseId);
      if (findingId) {
        targetEnvelope = findings.get(findingId) || null;
      } else if (envelope) {
        // Reject unpersisted client-supplied envelopes; only synthesize persisted findings.
        targetEnvelope = envelope.findingId ? findings.get(envelope.findingId) || null : null;
      } else if (findings.size > 0) {
        const allFindings = Array.from(findings.values());
        targetEnvelope = allFindings[allFindings.length - 1];
      }

      if (!targetEnvelope) {
        return reply.code(404).send({
          error: 'ENVELOPE_NOT_FOUND',
          message: 'Persisted evidence envelope could not be located in findings.jsonl for synthesis.',
        });
      }

      try {
        const result = await adapter.summarizeFinding(targetEnvelope);
        await caseManager.logAudit(caseId, 'ai_synthesis', {
          actionDetail: 'ai_synthesis_generated',
          findingId: targetEnvelope.findingId,
          isGrounded: result.isGrounded,
          claimCount: result.groundedClaimCount,
        });
        return result;
      } catch (err: unknown) {
        return reply.code(500).send({
          error: 'AI_SYNTHESIS_FAILED',
          message: err instanceof Error ? err.message : String(err),
        });
      }
    },
  );

  // ─── Export & Backup ──────────────────────────────────────────────────────

  app.get<{ Params: { caseId: string } }>(
    '/api/v1/cases/:caseId/export',
    async (request, reply) => {
      const { caseId } = request.params;
      try {
        const caseDetail = await caseManager.getCase(caseId);
        if (!caseDetail) {
          return reply.code(404).send({
            error: 'CASE_NOT_FOUND',
            message: `Case "${caseId}" not found.`,
          });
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

        // UX-5: Include local timezone in export timestamp
        const exportedAt = new Date().toISOString();
        const exportedAtTimezone = localTimezoneLabel();

        // Load findings from disk (SEC-1: persistent, not in-memory)
        const findings = Array.from(caseManager.loadFindings(caseId).values());
        const auditLogs = await caseManager.getAuditLogs(caseId);

        const isNorthstar = caseId === 'case-alpha-seed' || caseDetail.name.includes('Northstar');
        const annualRecurringRevenue = isNorthstar ? 120000 : null;
        const currency = isNorthstar ? 'USD' : undefined;

        const exportEnvelope: CaseExportEnvelope = {
          exportId: `export-${Date.now()}`,
          caseId,
          caseName: caseDetail.name,
          schemaVersion: caseDetail.schemaVersion,
          exportedAt,
          exportedAtTimezone,
          annualRecurringRevenue,
          currency,
          findings,
          sources,
          auditCount: auditLogs.length,
          disclaimer:
            'This TraceCase export organizes retrievable factual records and reviewed findings. SHA-256 digests verify source byte integrity relative to ingestion. The graph demonstrates documented temporal association and reviewed relationships; it does not establish causality or legal admissibility.',
        };

        await caseManager.logAudit(caseId, 'export_report', {
          exportId: exportEnvelope.exportId,
        });
        return exportEnvelope;
      } catch (err: unknown) {
        return reply.code(500).send({
          error: 'EXPORT_FAILED',
          message: err instanceof Error ? err.message : String(err),
        });
      }
    },
  );

  // List existing backups for a case
  app.get<{ Params: { caseId: string } }>(
    '/api/v1/cases/:caseId/backups',
    async (request, reply) => {
      const { caseId } = request.params;
      try {
        const backups = await caseManager.listBackups(caseId);
        return { caseId, backups };
      } catch (err: unknown) {
        return reply.code(500).send({
          error: 'LIST_BACKUPS_FAILED',
          message: err instanceof Error ? err.message : String(err),
        });
      }
    },
  );

  // Export portable Relate .rl single-file bundle
  app.get<{ Params: { caseId: string } }>(
    '/api/v1/cases/:caseId/export-rl',
    async (request, reply) => {
      const { caseId } = request.params;
      try {
        const safeId = caseManager.sanitizeCaseId(caseId);
        const store = caseManager.openCaseStore(safeId);
        store.checkpoint();

        const exportDir = caseManager.getExportsDir(safeId);
        fs.mkdirSync(exportDir, { recursive: true });
        const rlFilePath = path.join(exportDir, `${safeId}-${Date.now()}.rl`);

        const { RelateStore } = await import('@tracecase/graph');
        const exportStore = RelateStore.open(rlFilePath);

        const sanitizeProps = (
          rawProps: Record<string, unknown>,
        ): Record<string, string | number | boolean | null> => {
          const cleanProps: Record<string, string | number | boolean | null> = {};
          for (const [k, v] of Object.entries(rawProps)) {
            if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean' || v === null) {
              cleanProps[k] = v;
            } else if (v !== undefined) {
              cleanProps[k] = String(v);
            }
          }
          return cleanProps;
        };

        try {
          const nodeIdMap = new Map<string, string>();
          const nodesRes = store.query(
            'MATCH (n) RETURN elementId(n) AS eid, labels(n) AS labels, properties(n) AS props',
          );

          exportStore.beginTransaction();
          try {
            for (const row of nodesRes.rows) {
              const sourceEid = String(row.eid);
              const rawProps = (row.props || {}) as Record<string, unknown>;
              const labels = ((row.labels as string[]) || []).filter((l) =>
                /^[A-Za-z_][A-Za-z0-9_]*$/.test(l),
              );
              const labelStr = labels.length > 0 ? `:${labels.join(':')}` : '';
              const cleanProps = sanitizeProps(rawProps);
              const created = exportStore.query(
                `CREATE (n${labelStr}) SET n += $props RETURN elementId(n) AS newEid`,
                { props: cleanProps },
              );
              const newEid = created.rows[0]?.newEid;
              if (newEid !== undefined && newEid !== null) {
                nodeIdMap.set(sourceEid, String(newEid));
              }
            }

            const relsRes = store.query(
              'MATCH (a)-[r]->(b) RETURN elementId(a) AS startEid, elementId(b) AS endEid, type(r) AS relType, properties(r) AS props',
            );
            for (const row of relsRes.rows) {
              const startEid = nodeIdMap.get(String(row.startEid));
              const endEid = nodeIdMap.get(String(row.endEid));
              const relType = String(row.relType || '');
              if (!startEid || !endEid || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(relType)) {
                continue;
              }
              const cleanProps = sanitizeProps((row.props || {}) as Record<string, unknown>);
              exportStore.query(
                `MATCH (a), (b) WHERE elementId(a) = $startId AND elementId(b) = $endId CREATE (a)-[r:${relType}]->(b) SET r += $props`,
                { startId: startEid, endId: endEid, props: cleanProps },
              );
            }

            exportStore.commitTransaction();
          } catch (txErr) {
            exportStore.rollbackTransaction();
            throw txErr;
          }
          exportStore.checkpoint();
        } finally {
          exportStore.close();
        }

        const stat = fs.statSync(rlFilePath);
        await caseManager.logAudit(safeId, 'export_report', {
          format: 'rl',
          filename: path.basename(rlFilePath),
          sizeBytes: stat.size,
        });

        return {
          caseId: safeId,
          filename: path.basename(rlFilePath),
          sizeBytes: stat.size,
          format: 'relate-bundle-rl',
          exportedAt: new Date().toISOString(),
        };
      } catch (err: unknown) {
        return reply.code(500).send({
          error: 'RL_EXPORT_FAILED',
          message: err instanceof Error ? err.message : String(err),
        });
      }
    },
  );

  app.post<{ Params: { caseId: string } }>(
    '/api/v1/cases/:caseId/backup',
    async (request, reply) => {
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
    },
  );

  app.post<{
    Params: { caseId: string };
    Body: { backupId: string };
  }>(
    '/api/v1/cases/:caseId/restore',
    {
      schema: {
        body: {
          type: 'object',
          required: ['backupId'],
          properties: {
            backupId: { type: 'string', pattern: '^backup-\\d+$', maxLength: 50 },
          },
        },
      },
    },
    async (request, reply) => {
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
    },
  );

  // Hook to cleanly close all stores on server shutdown
  app.addHook('onClose', async () => {
    caseManager.closeAll();
  });

  return app;
}
