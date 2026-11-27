#!/usr/bin/env node
/**
 * TraceCase Read-Only MCP Tool Bridge (stdio)
 *
 * Exposes allowlisted, parameterized graph queries and integrity verification
 * to local AI coding agents (Claude Code, Cursor, Windsurf) over the Model Context Protocol (MCP).
 *
 * Security Guarantees:
 * - Read-only: Opens Relate database in { readOnly: true } mode. Never executes write Cypher.
 * - Allowlisted templates only: Never interpolates arbitrary text into Cypher syntax.
 * - Loopback / stdio: Zero external network egress.
 */

import readline from 'node:readline';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { CaseManager } from './case-manager.js';
import { RelateStore } from '@tracecase/graph';
import { ALLOWLISTED_INTENTS, matchQuestionIntent, executeQuestionQuery } from '@tracecase/graph';

const caseManager = new CaseManager(path.join(process.cwd(), 'data'));

interface McpRequest {
  jsonrpc: '2.0';
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

function sendResponse(id: string | number | null | undefined, result: unknown): void {
  const payload = JSON.stringify({
    jsonrpc: '2.0',
    id: id ?? null,
    result,
  });
  process.stdout.write(payload + '\n');
}

function sendError(id: string | number | null | undefined, code: number, message: string): void {
  const payload = JSON.stringify({
    jsonrpc: '2.0',
    id: id ?? null,
    error: { code, message },
  });
  process.stdout.write(payload + '\n');
}

const TOOLS = [
  {
    name: 'list_cases',
    description: 'List all available local customer churn investigation cases.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'get_case_detail',
    description: 'Get case summary, entity counts, and ingested source file manifests.',
    inputSchema: {
      type: 'object',
      required: ['caseId'],
      properties: {
        caseId: { type: 'string', description: 'Unique case identifier (e.g. case-alpha-seed)' },
      },
    },
  },
  {
    name: 'ask_allowlisted_question',
    description:
      'Execute an allowlisted, parameterized Cypher intent against the case graph in read-only mode.',
    inputSchema: {
      type: 'object',
      required: ['caseId', 'questionText'],
      properties: {
        caseId: { type: 'string', description: 'Case identifier' },
        questionText: { type: 'string', description: 'Natural language investigation question' },
        customerId: { type: 'string', description: 'Customer identifier (e.g. crm:acct-104)' },
      },
    },
  },
  {
    name: 'verify_source_digest',
    description: 'Recomputes SHA-256 on retained source file bytes and verifies integrity against the case manifest.',
    inputSchema: {
      type: 'object',
      required: ['caseId', 'sourceFileId'],
      properties: {
        caseId: { type: 'string', description: 'Case identifier' },
        sourceFileId: { type: 'string', description: 'Source file identifier (e.g. file-demo-001)' },
      },
    },
  },
];

async function handleToolCall(name: string, args: Record<string, unknown>): Promise<unknown> {
  switch (name) {
    case 'list_cases': {
      const cases = await caseManager.listCases();
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(cases, null, 2),
          },
        ],
      };
    }

    case 'get_case_detail': {
      const caseId = String(args.caseId || '');
      const detail = await caseManager.getCase(caseId);
      if (!detail) {
        throw new Error(`Case "${caseId}" not found.`);
      }
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(detail, null, 2),
          },
        ],
      };
    }

    case 'ask_allowlisted_question': {
      const caseId = String(args.caseId || '');
      const questionText = String(args.questionText || '');
      const customerId = String(args.customerId || 'crm:acct-104');

      const graphDir = path.join(caseManager.dataDir, 'cases', caseManager.sanitizeCaseId(caseId), 'graph');
      if (!fs.existsSync(graphDir)) {
        throw new Error(`Graph store for case "${caseId}" not found.`);
      }

      // Open strictly read-only
      const store = RelateStore.open(graphDir, { readOnly: true });
      try {
        const intent = matchQuestionIntent(questionText);
        if (!intent) {
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  supported: false,
                  message: `Question "${questionText}" did not match any allowlisted Cypher intent template.`,
                  availableIntents: Object.keys(ALLOWLISTED_INTENTS),
                }, null, 2),
              },
            ],
          };
        }

        const envelope = executeQuestionQuery(store, {
          intent,
          questionText,
          customerId,
        });

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                supported: true,
                intent,
                evidenceEnvelope: envelope,
                limitations: envelope.limitations,
              }, null, 2),
            },
          ],
        };
      } finally {
        store.close();
      }
    }

    case 'verify_source_digest': {
      const caseId = String(args.caseId || '');
      const sourceFileId = String(args.sourceFileId || '');
      const safeId = caseManager.sanitizeCaseId(caseId);

      const manifestPath = caseManager.getManifestPath(safeId);
      if (!fs.existsSync(manifestPath)) {
        throw new Error(`Case manifest not found for "${safeId}".`);
      }
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
      const manifestEntry = manifest.sources?.[sourceFileId];
      if (!manifestEntry) {
        throw new Error(`SourceFile "${sourceFileId}" not in manifest.`);
      }

      const sourcesDir = path.join(caseManager.dataDir, 'cases', safeId, 'sources');
      const files = fs.existsSync(sourcesDir) ? fs.readdirSync(sourcesDir) : [];
      const diskFilename = files.find((f) => f === sourceFileId || f.startsWith(`${sourceFileId}_`));
      if (!diskFilename) {
        throw new Error(`Retained source file "${sourceFileId}" not found on disk.`);
      }

      const diskBytes = fs.readFileSync(path.join(sourcesDir, diskFilename));
      const computedSha256 = crypto.createHash('sha256').update(diskBytes).digest('hex');
      const match = computedSha256.toLowerCase() === manifestEntry.sha256?.toLowerCase();

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              sourceFileId,
              status: match ? 'verified' : 'mismatch',
              computedSha256,
              manifestSha256: manifestEntry.sha256,
              byteLength: diskBytes.length,
            }, null, 2),
          },
        ],
      };
    }

    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: false,
});

rl.on('line', async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;

  try {
    const msg = JSON.parse(trimmed) as McpRequest;

    if (msg.method === 'initialize') {
      sendResponse(msg.id, {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: {
          name: 'tracecase-mcp',
          version: '0.1.0',
        },
      });
      return;
    }

    if (msg.method === 'notifications/initialized') {
      return;
    }

    if (msg.method === 'tools/list') {
      sendResponse(msg.id, { tools: TOOLS });
      return;
    }

    if (msg.method === 'tools/call') {
      const toolName = String(msg.params?.name || '');
      const toolArgs = (msg.params?.arguments || {}) as Record<string, unknown>;
      try {
        const result = await handleToolCall(toolName, toolArgs);
        sendResponse(msg.id, result);
      } catch (err: unknown) {
        sendResponse(msg.id, {
          isError: true,
          content: [
            {
              type: 'text',
              text: `Tool execution failed: ${err instanceof Error ? err.message : String(err)}`,
            },
          ],
        });
      }
      return;
    }

    sendError(msg.id, -32601, `Method not found: ${msg.method}`);
  } catch (err: unknown) {
    sendError(null, -32700, `Parse error: ${err instanceof Error ? err.message : String(err)}`);
  }
});
