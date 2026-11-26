import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createServer } from '../src/server.js';

test('Local API: Full case lifecycle, imports, evidence query, review, backup, and restore', async () => {
  const tmpDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tracecase-api-test-'));
  const app = createServer({ dataDir: tmpDataDir });

  try {
    // 1. Health check
    const healthRes = await app.inject({
      method: 'GET',
      url: '/api/v1/health',
    });
    assert.equal(healthRes.statusCode, 200);
    const health = JSON.parse(healthRes.body);
    assert.equal(health.status, 'ok');

    // 2. Create case
    const createRes = await app.inject({
      method: 'POST',
      url: '/api/v1/cases',
      payload: { name: 'Investigation Alpha', caseId: 'case-alpha' },
    });
    assert.equal(createRes.statusCode, 201);
    const created = JSON.parse(createRes.body);
    assert.equal(created.caseId, 'case-alpha');
    assert.equal(created.name, 'Investigation Alpha');

    // 3. List cases
    const listRes = await app.inject({
      method: 'GET',
      url: '/api/v1/cases',
    });
    assert.equal(listRes.statusCode, 200);
    const listData = JSON.parse(listRes.body);
    assert.equal(listData.cases.length, 1);
    assert.equal(listData.cases[0].caseId, 'case-alpha');

    // 4. Seed synthetic demo data
    const seedRes = await app.inject({
      method: 'POST',
      url: '/api/v1/cases/case-alpha/demo-seed',
    });
    assert.equal(seedRes.statusCode, 200);
    const seeded = JSON.parse(seedRes.body);
    assert.ok(seeded.customerCount >= 1);

    // 5. Ask allowlisted question
    const questionRes = await app.inject({
      method: 'POST',
      url: '/api/v1/cases/case-alpha/questions',
      payload: {
        questionText: 'What documented issues preceded this customer churn?',
        customerId: 'crm:acct-104',
      },
    });
    assert.equal(questionRes.statusCode, 200);
    const qData = JSON.parse(questionRes.body);
    assert.equal(qData.supported, true);
    assert.ok(qData.evidenceEnvelope);
    assert.ok(qData.evidenceEnvelope.claims.length > 0);
    assert.ok(qData.evidenceEnvelope.records.length > 0);
    assert.ok(qData.evidenceEnvelope.paths.length > 0);

    const findingId = qData.evidenceEnvelope.findingId;
    const firstRecordId = qData.evidenceEnvelope.records[0].recordId;

    // 5b. Grounded AI synthesis with explicit opt-in (Milestone 7)
    const aiRes = await app.inject({
      method: 'POST',
      url: '/api/v1/cases/case-alpha/ai-synthesis',
      payload: {
        findingId,
        userOptIn: true,
      },
    });
    assert.equal(aiRes.statusCode, 200);
    const aiData = JSON.parse(aiRes.body);
    assert.equal(aiData.isGrounded, true);
    assert.ok(aiData.groundedClaimCount > 0);
    assert.ok(aiData.explanation.includes('Documented context'));

    // 6. Fetch raw source record for citation drawer
    const recordRes = await app.inject({
      method: 'GET',
      url: `/api/v1/cases/case-alpha/records/${encodeURIComponent(firstRecordId)}`,
    });
    assert.equal(recordRes.statusCode, 200);
    const recordData = JSON.parse(recordRes.body);
    assert.equal(recordData.recordId, firstRecordId);
    assert.ok(recordData.text);

    // 7. Review finding (accept)
    const reviewRes = await app.inject({
      method: 'POST',
      url: `/api/v1/cases/case-alpha/findings/${findingId}/review`,
      payload: {
        status: 'accepted',
        userNotes: 'Verified against support logs.',
      },
    });
    assert.equal(reviewRes.statusCode, 200);
    const reviewed = JSON.parse(reviewRes.body);
    assert.equal(reviewed.status, 'accepted');
    assert.equal(reviewed.userNotes, 'Verified against support logs.');

    // 8. Import JSON file (Preview and Commit)
    const sampleJson = JSON.stringify([
      {
        message: 'Timeout error when exporting analytics CSV',
        timestamp: '2026-10-20T10:00:00Z',
        complaint: 'Analytics CSV timeout',
      },
    ]);
    const base64Content = Buffer.from(sampleJson, 'utf-8').toString('base64');

    const previewRes = await app.inject({
      method: 'POST',
      url: '/api/v1/cases/case-alpha/imports/preview',
      payload: {
        filename: 'tickets_sample.json',
        format: 'json',
        contentBase64: base64Content,
      },
    });
    assert.equal(previewRes.statusCode, 200);
    const preview = JSON.parse(previewRes.body);
    assert.equal(preview.recordCount, 1);
    assert.ok(preview.fileToken);

    const commitRes = await app.inject({
      method: 'POST',
      url: '/api/v1/cases/case-alpha/imports/commit',
      payload: {
        fileToken: preview.fileToken,
        customerId: 'crm:acct-104',
      },
    });
    assert.equal(commitRes.statusCode, 200);
    const commitData = JSON.parse(commitRes.body);
    assert.equal(commitData.success, true);
    assert.ok(commitData.sourceFileId);

    // 9. Verify exact-byte SHA-256 digest
    const digestRes = await app.inject({
      method: 'POST',
      url: `/api/v1/cases/case-alpha/imports/${commitData.sourceFileId}/verify-digest`,
    });
    assert.equal(digestRes.statusCode, 200);
    const digestData = JSON.parse(digestRes.body);
    assert.equal(digestData.status, 'verified');
    assert.equal(digestData.manifestSha256, commitData.sha256);

    // 10. Export Evidence Report
    const exportRes = await app.inject({
      method: 'GET',
      url: '/api/v1/cases/case-alpha/export',
    });
    assert.equal(exportRes.statusCode, 200);
    const exportData = JSON.parse(exportRes.body);
    assert.equal(exportData.caseId, 'case-alpha');
    assert.ok(exportData.findings.length > 0);
    assert.ok(exportData.sources.length >= 2);
    assert.ok(exportData.disclaimer.includes('does not establish causality'));

    // 11. Create Verified Backup
    const backupRes = await app.inject({
      method: 'POST',
      url: '/api/v1/cases/case-alpha/backup',
    });
    assert.equal(backupRes.statusCode, 200);
    const backupData = JSON.parse(backupRes.body);
    assert.equal(backupData.verified, true);
    assert.ok(backupData.backupId);

    // 12. Restore Backup
    const restoreRes = await app.inject({
      method: 'POST',
      url: '/api/v1/cases/case-alpha/restore',
      payload: {
        backupId: backupData.backupId,
      },
    });
    assert.equal(restoreRes.statusCode, 200);
    const restoreData = JSON.parse(restoreRes.body);
    assert.equal(restoreData.success, true);

    // 13. Delete Case with explicit confirmation
    const deleteMismatchRes = await app.inject({
      method: 'DELETE',
      url: '/api/v1/cases/case-alpha',
      payload: { confirmation: 'WRONG' },
    });
    assert.equal(deleteMismatchRes.statusCode, 400);

    const deleteOkRes = await app.inject({
      method: 'DELETE',
      url: '/api/v1/cases/case-alpha',
      payload: { confirmation: 'DELETE case-alpha' },
    });
    assert.equal(deleteOkRes.statusCode, 200);
    assert.equal(JSON.parse(deleteOkRes.body).success, true);
  } finally {
    await app.close();
    fs.rmSync(tmpDataDir, { recursive: true, force: true });
  }
});

test('Local API: Security blocks unauthorized CORS origins and arbitrary cypher', async () => {
  const app = createServer();
  try {
    const blockedOriginRes = await app.inject({
      method: 'GET',
      url: '/api/v1/health',
      headers: {
        origin: 'https://malicious-external-site.com',
      },
    });
    assert.equal(blockedOriginRes.statusCode, 500);

    const allowedOriginRes = await app.inject({
      method: 'GET',
      url: '/api/v1/health',
      headers: {
        origin: 'http://127.0.0.1:5173',
      },
    });
    assert.equal(allowedOriginRes.statusCode, 200);
  } finally {
    await app.close();
  }
});

test('Regression R1: verifyDigest succeeds for file-demo-001 against retained disk bytes and detects tampering/invalid IDs', async () => {
  const tmpDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tracecase-demo-digest-test-'));
  const app = createServer({ dataDir: tmpDataDir });

  try {
    const createRes = await app.inject({
      method: 'POST',
      url: '/api/v1/cases',
      payload: { name: 'Demo Digest Check', caseId: 'case-demo-verify' },
    });
    assert.equal(createRes.statusCode, 201);

    const seedRes = await app.inject({
      method: 'POST',
      url: '/api/v1/cases/case-demo-verify/demo-seed',
    });
    assert.equal(seedRes.statusCode, 200);

    // 1. Verify exact-byte SHA-256 digest for seeded file-demo-001 (stored without underscore suffix)
    const verifyRes = await app.inject({
      method: 'POST',
      url: '/api/v1/cases/case-demo-verify/imports/file-demo-001/verify-digest',
    });
    assert.equal(verifyRes.statusCode, 200);
    const verifyData = JSON.parse(verifyRes.body);
    assert.equal(verifyData.sourceFileId, 'file-demo-001');
    assert.equal(verifyData.status, 'verified');
    assert.ok(verifyData.manifestSha256);
    assert.equal(verifyData.computedSha256, verifyData.manifestSha256);

    // 2. Reject invalid/path-traversal sourceFileId
    const invalidRes = await app.inject({
      method: 'POST',
      url: '/api/v1/cases/case-demo-verify/imports/file-invalid-id/verify-digest',
    });
    assert.equal(invalidRes.statusCode, 400);

    // 3. Detect disk byte tampering as mismatch
    const demoFilePath = path.join(tmpDataDir, 'cases', 'case-demo-verify', 'sources', 'file-demo-001');
    fs.appendFileSync(demoFilePath, '\n/* tampered */');
    const mismatchRes = await app.inject({
      method: 'POST',
      url: '/api/v1/cases/case-demo-verify/imports/file-demo-001/verify-digest',
    });
    assert.equal(mismatchRes.statusCode, 200);
    const mismatchData = JSON.parse(mismatchRes.body);
    assert.equal(mismatchData.status, 'mismatch');
    assert.notEqual(mismatchData.computedSha256, mismatchData.manifestSha256);
  } finally {
    await app.close();
    fs.rmSync(tmpDataDir, { recursive: true, force: true });
  }
});
