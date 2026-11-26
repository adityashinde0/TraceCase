import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RelateStore,
  seedDemoCase,
  resetCaseData,
  matchQuestionIntent,
  executeQuestionQuery,
  initializeSchema,
  ALLOWLISTED_INTENTS,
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

test('Regression R2: documented_issues_before_churn enforces temporal filter before churn.occurredAt', () => {
  assert.ok(
    ALLOWLISTED_INTENTS.documented_issues_before_churn.cypherTemplate.includes(
      'WHERE churn.occurredAt IS NULL OR complaint.observedAt IS NULL OR complaint.observedAt <= churn.occurredAt',
    ),
    'Cypher template must include temporal WHERE filter',
  );

  const store = RelateStore.open(':memory:');

  try {
    initializeSchema(store);

    // Customer 1: has ChurnEvent with occurredAt = 2026-11-02T16:00:00Z
    store.query(
      `CREATE (c:Customer {customerId: 'crm:acct-temporal', displayName: 'Temporal Co'})
       CREATE (i:ProductIssue {issueId: 'issue-t1', title: 'Sync failure', status: 'open'})
       CREATE (ch:ChurnEvent {churnEventId: 'churn-t1', occurredAt: '2026-11-02T16:00:00Z', statedReason: 'Reliability'})
       CREATE (c)-[:EXPERIENCED]->(ch)
       CREATE (rBefore:SourceRecord {recordId: 'rec-before', sourceType: 'ticket', occurredAt: '2026-10-15T10:00:00Z', text: 'Before churn', sourceFileId: 'file-1'})
       CREATE (rEqual:SourceRecord {recordId: 'rec-equal', sourceType: 'ticket', occurredAt: '2026-11-02T16:00:00Z', text: 'At churn', sourceFileId: 'file-1'})
       CREATE (rAfter:SourceRecord {recordId: 'rec-after', sourceType: 'ticket', occurredAt: '2026-11-10T10:00:00Z', text: 'After churn', sourceFileId: 'file-1'})
       CREATE (rNullObs:SourceRecord {recordId: 'rec-null-obs', sourceType: 'ticket', occurredAt: '2026-10-20T10:00:00Z', text: 'Null observedAt', sourceFileId: 'file-1'})
       CREATE (cpBefore:Complaint {complaintId: 'cp-before', summary: 'Before', observedAt: '2026-10-15T10:00:00Z'})
       CREATE (cpEqual:Complaint {complaintId: 'cp-equal', summary: 'Equal', observedAt: '2026-11-02T16:00:00Z'})
       CREATE (cpAfter:Complaint {complaintId: 'cp-after', summary: 'After', observedAt: '2026-11-10T10:00:00Z'})
       CREATE (cpNullObs:Complaint {complaintId: 'cp-null-obs', summary: 'Null observedAt'})
       CREATE (c)-[:RAISED]->(cpBefore)-[:SUPPORTED_BY]->(rBefore)
       CREATE (cpBefore)-[:TRACKED_AS {linkMethod: 'reviewed', reviewStatus: 'confirmed'}]->(i)
       CREATE (c)-[:RAISED]->(cpEqual)-[:SUPPORTED_BY]->(rEqual)
       CREATE (cpEqual)-[:TRACKED_AS {linkMethod: 'reviewed', reviewStatus: 'confirmed'}]->(i)
       CREATE (c)-[:RAISED]->(cpAfter)-[:SUPPORTED_BY]->(rAfter)
       CREATE (cpAfter)-[:TRACKED_AS {linkMethod: 'reviewed', reviewStatus: 'confirmed'}]->(i)
       CREATE (c)-[:RAISED]->(cpNullObs)-[:SUPPORTED_BY]->(rNullObs)
       CREATE (cpNullObs)-[:TRACKED_AS {linkMethod: 'reviewed', reviewStatus: 'confirmed'}]->(i)`,
    );

    const envelope = executeQuestionQuery(store, {
      intent: 'documented_issues_before_churn',
      questionText: 'What documented issues preceded this account churn?',
      customerId: 'crm:acct-temporal',
    });

    const returnedRecordIds = envelope.records.map((r) => r.recordId);
    assert.ok(returnedRecordIds.includes('rec-before'), 'Must retain complaint observed before churn');
    assert.ok(returnedRecordIds.includes('rec-equal'), 'Must retain complaint observed at exact churn timestamp');
    assert.ok(returnedRecordIds.includes('rec-null-obs'), 'Must retain complaint with null observedAt');
    assert.ok(!returnedRecordIds.includes('rec-after'), 'Must exclude complaint observed after churn.occurredAt');

    // Customer 2: has ChurnEvent with null occurredAt
    store.query(
      `CREATE (c:Customer {customerId: 'crm:acct-null-churn-date', displayName: 'Null Churn Date Co'})
       CREATE (i:ProductIssue {issueId: 'issue-t2', title: 'Login bug', status: 'open'})
       CREATE (ch:ChurnEvent {churnEventId: 'churn-t2', statedReason: 'Unknown'})
       CREATE (c)-[:EXPERIENCED]->(ch)
       CREATE (r1:SourceRecord {recordId: 'rec-null-churn-1', sourceType: 'ticket', occurredAt: '2026-11-20T10:00:00Z', text: 'Ticket while churn date null', sourceFileId: 'file-2'})
       CREATE (cp1:Complaint {complaintId: 'cp-null-churn-1', summary: 'Complaint', observedAt: '2026-11-20T10:00:00Z'})
       CREATE (c)-[:RAISED]->(cp1)-[:SUPPORTED_BY]->(r1)
       CREATE (cp1)-[:TRACKED_AS {linkMethod: 'reviewed', reviewStatus: 'confirmed'}]->(i)`,
    );

    const nullChurnDateEnvelope = executeQuestionQuery(store, {
      intent: 'documented_issues_before_churn',
      questionText: 'What documented issues preceded this account churn?',
      customerId: 'crm:acct-null-churn-date',
    });
    assert.deepEqual(
      nullChurnDateEnvelope.records.map((r) => r.recordId),
      ['rec-null-churn-1'],
      'Must retain complaint when churn.occurredAt is null',
    );

    // Customer 3: has NO ChurnEvent at all
    store.query(
      `CREATE (c:Customer {customerId: 'crm:acct-no-churn', displayName: 'No Churn Co'})
       CREATE (i:ProductIssue {issueId: 'issue-t3', title: 'UI glitch', status: 'open'})
       CREATE (r1:SourceRecord {recordId: 'rec-no-churn-1', sourceType: 'ticket', occurredAt: '2026-11-20T10:00:00Z', text: 'Ticket without churn event', sourceFileId: 'file-3'})
       CREATE (cp1:Complaint {complaintId: 'cp-no-churn-1', summary: 'Complaint', observedAt: '2026-11-20T10:00:00Z'})
       CREATE (c)-[:RAISED]->(cp1)-[:SUPPORTED_BY]->(r1)
       CREATE (cp1)-[:TRACKED_AS {linkMethod: 'reviewed', reviewStatus: 'confirmed'}]->(i)`,
    );

    const noChurnEnvelope = executeQuestionQuery(store, {
      intent: 'documented_issues_before_churn',
      questionText: 'What documented issues preceded this account churn?',
      customerId: 'crm:acct-no-churn',
    });
    assert.deepEqual(
      noChurnEnvelope.records.map((r) => r.recordId),
      ['rec-no-churn-1'],
      'Must retain complaint when no ChurnEvent exists',
    );
  } finally {
    store.close();
  }
});
