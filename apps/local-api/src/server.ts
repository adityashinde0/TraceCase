import Fastify, { FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import { HealthResponse } from '@tracecase/contracts';

export interface ServerOptions {
  host?: string;
  port?: number;
  dataDir?: string;
}

const startTime = Date.now();

export function createServer(_options: ServerOptions = {}): FastifyInstance {
  const app = Fastify({
    logger: {
      level: process.env.NODE_ENV === 'test' ? 'silent' : 'info',
      // Ensure source text and sensitive data are not serialized into logs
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
    // Enforce body size limits (e.g. 10MB) to mitigate oversized payload attacks
    bodyLimit: 10 * 1024 * 1024,
  });

  // Strict local origin controls (loopback only)
  app.register(cors, {
    origin: (origin, cb) => {
      // Allow requests with no origin (e.g. curl, tests, server-to-server)
      if (!origin) {
        cb(null, true);
        return;
      }
      const url = new URL(origin);
      if (
        (url.hostname === 'localhost' || url.hostname === '127.0.0.1') &&
        (url.port === '5173' || url.port === '4000' || url.port === '3000')
      ) {
        cb(null, true);
        return;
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
      timestamp: new Date().toISOString(),
    };
  });

  // Placeholder cases endpoint for baseline
  app.get('/api/v1/cases', async () => {
    return {
      cases: [],
      total: 0,
    };
  });

  return app;
}
