import { createServer } from './server.js';

const HOST = process.env.HOST || '127.0.0.1';
const PORT = parseInt(process.env.PORT || '4000', 10);

const app = createServer();

async function start() {
  try {
    await app.listen({ host: HOST, port: PORT });
    console.log(`[TraceCase API] Service running on http://${HOST}:${PORT}`);
    console.log(`[TraceCase API] Loopback binding active. External access disabled.`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

// Graceful shutdown
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, async () => {
    console.log(`[TraceCase API] Received ${signal}, closing service...`);
    await app.close();
    process.exit(0);
  });
}

start();
