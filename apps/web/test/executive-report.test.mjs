import test from 'node:test';
import assert from 'node:assert/strict';
import { generateExecutiveHtmlReport } from '../src/utils/executiveReport.js';

test('Executive Report: Renders dynamic ARR when present and Not Recorded when omitted', () => {
  const baseReport = {
    exportId: 'export-test-001',
    caseId: 'case-test',
    caseName: 'Test & Verification Case <script>alert("xss")</script>',
    schemaVersion: 1,
    exportedAt: '2026-11-26T10:00:00.000Z',
    exportedAtTimezone: 'UTC',
    findings: [],
    sources: [],
    auditCount: 3,
    disclaimer: 'Test disclaimer',
  };

  // Case 1: ARR explicitly recorded (e.g. Northstar demo: $120,000)
  const htmlWithArr = generateExecutiveHtmlReport(
    {
      ...baseReport,
      annualRecurringRevenue: 120000,
      currency: 'USD',
    },
    baseReport.caseName,
  );
  assert.ok(htmlWithArr.includes('$120,000'), 'Should render formatted ARR when provided');
  assert.ok(htmlWithArr.includes('ARR Impact Scoped'), 'Should render ARR metric label');
  assert.ok(!htmlWithArr.includes('<script>'), 'Should escape HTML in case name');
  assert.ok(htmlWithArr.includes('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;'));

  // Case 2: ARR not recorded on custom case
  const htmlWithoutArr = generateExecutiveHtmlReport(
    {
      ...baseReport,
      annualRecurringRevenue: null,
    },
    baseReport.caseName,
  );
  assert.ok(htmlWithoutArr.includes('Not Recorded'), 'Should render Not Recorded when ARR is null');
  assert.ok(!htmlWithoutArr.includes('$120,000'), 'Must never hardcode $120,000 on custom cases');
});
