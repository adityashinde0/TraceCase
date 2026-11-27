import test from 'node:test';
import assert from 'node:assert/strict';
import { DEMO_CYPHER_TEMPLATES } from '../src/demoData.js';

test('Demo Data: DEMO_CYPHER_TEMPLATES matches allowlisted intents and enforces temporal filter', () => {
  const expectedIntents = [
    'documented_issues_before_churn',
    'unresolved_complaint_timeline',
    'repeated_linked_issues',
    'release_linked_issues',
    'support_resolution_timeline',
  ];

  for (const intent of expectedIntents) {
    assert.ok(DEMO_CYPHER_TEMPLATES[intent], `DEMO_CYPHER_TEMPLATES must contain intent "${intent}"`);
  }

  // Regression check: documented_issues_before_churn enforces temporal filter
  const churnCypher = DEMO_CYPHER_TEMPLATES.documented_issues_before_churn;
  assert.ok(
    churnCypher.includes('complaint.observedAt <= churn.occurredAt'),
    'documented_issues_before_churn must enforce temporal filter <= churn.occurredAt',
  );
});
