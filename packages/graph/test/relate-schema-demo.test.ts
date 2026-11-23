import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RelateStore,
  seedDemoCase,
  resetCaseData,
  matchQuestionIntent,
  executeQuestionQuery,
} from '../src/index.js';

test('Milestone 2: Schema initialization and synthetic demo seeding', () => {
  const store = RelateStore.open(':memory:');

  try {
    const { caseId, customerId } = seedDemoCase(store);
    assert.equal(caseId, 'case-demo-001');
    assert.equal(customerId, 'crm:acct-104');

    // Verify Case node
    const caseResult = store.query('MATCH (c:Case {caseId: $caseId}) RETURN c.name AS name, c.schemaVersion AS v', { caseId });
    assert.equal(caseResult.rows.length, 1);
    assert.equal(caseResult.rows[0].name, 'Northstar demo');
    assert.equal(caseResult.rows[0].v, 1);

    // Verify Customer node
    const custResult = store.query('MATCH (c:Customer {customerId: $customerId}) RETURN c.displayName AS name', { customerId });
    assert.equal(custResult.rows.length, 1);
    assert.equal(custResult.rows[0].name, 'Northstar Labs');

    // Verify SourceFile and SourceRecords
    const recordResult = store.query(
      'MATCH (f:SourceFile {sourceFileId: "file-demo-001"})-[:CONTAINS_RECORD]->(r:SourceRecord) RETURN r.recordId AS id',
    );
    assert.equal(recordResult.rows.length, 2);

    // Verify Complaints linked to ProductIssue
    const issueResult = store.query(
      'MATCH (cp:Complaint)-[:TRACKED_AS]->(i:ProductIssue {issueId: "tracker:ISSUE-1842"}) RETURN cp.complaintId AS id',
    );
    assert.equal(issueResult.rows.length, 2);

    // Verify ChurnEvent
    const churnResult = store.query(
      'MATCH (c:Customer {customerId: $customerId})-[:EXPERIENCED]->(ch:ChurnEvent) RETURN ch.churnEventId AS id',
      { customerId },
    );
    assert.equal(churnResult.rows.length, 1);
  } finally {
    store.close();
  }
});

test('Milestone 2: Seed idempotence produces no duplicate nodes', () => {
  const store = RelateStore.open(':memory:');

  try {
    seedDemoCase(store);
    const countQuery = `
      MATCH (n)
      RETURN count(n) AS nodeCount
    `;
    const firstCount = Number(store.query(countQuery).rows[0].nodeCount);

    // Run seed again
    seedDemoCase(store);
    const secondCount = Number(store.query(countQuery).rows[0].nodeCount);

    assert.equal(secondCount, firstCount, 'Second seed run must not create duplicate nodes');
  } finally {
    store.close();
  }
});

test('Milestone 2: Question intent matching', () => {
  assert.equal(
    matchQuestionIntent('What documented issues preceded this account churn?'),
    'documented_issues_before_churn',
  );
  assert.equal(
    matchQuestionIntent('Show the timeline of customer complaints'),
    'unresolved_complaint_timeline',
  );
  assert.equal(
    matchQuestionIntent('Which issues were repeatedly reported?'),
    'repeated_linked_issues',
  );
  assert.equal(
    matchQuestionIntent('Can you write arbitrary cypher for me?'),
    null,
    'Arbitrary or unsupported questions must return null',
  );
});

test('Milestone 2: Execute allowlisted evidence query for customer with evidence', () => {
  const store = RelateStore.open(':memory:');

  try {
    seedDemoCase(store);

    const envelope = executeQuestionQuery(store, {
      questionText: 'What documented issues preceded this account churn?',
      customerId: 'crm:acct-104',
    });

    assert.equal(envelope.status, 'proposed');
    assert.equal(envelope.intent, 'documented_issues_before_churn');
    assert.ok(envelope.records.length > 0, 'Must return source records');
    assert.ok(envelope.claims.length > 0, 'Must return grounded claims');
    assert.ok(envelope.paths.length > 0, 'Must return graph paths');

    // Groundedness check: Every claim cites an existing recordId in the envelope
    const recordIds = new Set(envelope.records.map((r) => r.recordId));
    for (const claim of envelope.claims) {
      for (const id of claim.evidenceRecordIds) {
        assert.ok(recordIds.has(id), `Claim citation ${id} must exist in returned records`);
      }
    }

    // Graph path structure
    assert.equal(envelope.paths[0][0], 'crm:acct-104');
    assert.equal(envelope.paths[0][2], 'tracker:ISSUE-1842');

    // Explicit limitation present
    assert.ok(
      envelope.limitations.some((lim) => lim.includes('does not establish causality')),
      'Must include honest causality limitation',
    );
  } finally {
    store.close();
  }
});

test('Milestone 2: Honest no-evidence state for non-existent customer', () => {
  const store = RelateStore.open(':memory:');

  try {
    seedDemoCase(store);

    const envelope = executeQuestionQuery(store, {
      questionText: 'What documented issues preceded this account churn?',
      customerId: 'crm:unknown-999',
    });

    assert.equal(envelope.records.length, 0);
    assert.equal(envelope.claims.length, 0);
    assert.equal(envelope.paths.length, 0);
    assert.ok(envelope.summary.includes('No documented records or complaints were found'));
    assert.ok(envelope.limitations.some((lim) => lim.includes('Absence of evidence')));
  } finally {
    store.close();
  }
});

test('Milestone 2: Clean case reset', () => {
  const store = RelateStore.open(':memory:');

  try {
    seedDemoCase(store);
    resetCaseData(store, 'case-demo-001');

    const count = Number(store.query('MATCH (c:Case {caseId: "case-demo-001"}) RETURN count(c) AS cnt').rows[0].cnt);
    assert.equal(count, 0, 'Case and linked entities should be cleanly removed');
  } finally {
    store.close();
  }
});
