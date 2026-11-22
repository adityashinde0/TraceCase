import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../src/server.js';
import { HealthResponse } from '@tracecase/contracts';

test('GET /api/v1/health returns ok status and valid timestamp', async () => {
  const app = createServer();
  const response = await app.inject({
    method: 'GET',
    url: '/api/v1/health',
  });

  assert.equal(response.statusCode, 200);
  const data = JSON.parse(response.body) as HealthResponse;
  assert.equal(data.status, 'ok');
  assert.equal(data.version, '0.1.0');
  assert.equal(typeof data.uptimeSeconds, 'number');
  assert.ok(data.timestamp);

  await app.close();
});

test('GET /api/v1/cases returns empty list on baseline', async () => {
  const app = createServer();
  const response = await app.inject({
    method: 'GET',
    url: '/api/v1/cases',
  });

  assert.equal(response.statusCode, 200);
  const data = JSON.parse(response.body);
  assert.deepEqual(data.cases, []);
  assert.equal(data.total, 0);

  await app.close();
});

test('Blocks unauthorized external CORS origins', async () => {
  const app = createServer();
  const response = await app.inject({
    method: 'GET',
    url: '/api/v1/health',
    headers: {
      origin: 'http://malicious-external-site.com',
    },
  });

  assert.equal(response.statusCode, 500);

  await app.close();
});
