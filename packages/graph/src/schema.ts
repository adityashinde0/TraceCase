import { RelateStore } from './relate-store.js';

export const CURRENT_SCHEMA_VERSION = 1;

export const SCHEMA_CONSTRAINTS = [
  'CREATE CONSTRAINT FOR (c:Case) REQUIRE c.caseId IS UNIQUE',
  'CREATE CONSTRAINT FOR (c:Customer) REQUIRE c.customerId IS UNIQUE',
  'CREATE CONSTRAINT FOR (f:SourceFile) REQUIRE f.sourceFileId IS UNIQUE',
  'CREATE CONSTRAINT FOR (r:SourceRecord) REQUIRE r.recordId IS UNIQUE',
  'CREATE CONSTRAINT FOR (c:Complaint) REQUIRE c.complaintId IS UNIQUE',
  'CREATE CONSTRAINT FOR (i:ProductIssue) REQUIRE i.issueId IS UNIQUE',
  'CREATE CONSTRAINT FOR (e:ChurnEvent) REQUIRE e.churnEventId IS UNIQUE',
  'CREATE CONSTRAINT FOR (rel:Release) REQUIRE rel.releaseId IS UNIQUE',
  'CREATE CONSTRAINT FOR (si:SupportInteraction) REQUIRE si.interactionId IS UNIQUE',
];

/**
 * Initialize graph schema constraints in a RelateStore.
 * Idempotent: ignores already-exists errors.
 */
export function initializeSchema(store: RelateStore): void {
  for (const statement of SCHEMA_CONSTRAINTS) {
    try {
      store.query(statement);
    } catch (err: unknown) {
      // Ignore if constraint already exists or not supported
      const message = err instanceof Error ? err.message : String(err);
      if (
        !message.includes('already exists') &&
        !message.includes('EquivalentSchemaRuleAlreadyExists') &&
        !message.includes('ConstraintAlreadyExists')
      ) {
        // Log unexpected constraint warning rather than silently dropping
        console.warn(`[schema] Unexpected constraint warning for "${statement}": ${message}`);
      }
    }
  }
}
