import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { RelateStore, RelateError, Database } from '../src/index.js';

function createTempDir(prefix: string): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), `tracecase-spike-${prefix}-`));
}

function cleanTempDir(dir: string): void {
  try {
    fs.rmSync(dir, { recursive: true, force: true });
  } catch {
    // Best-effort cleanup
  }
}

test('Relate Integration Spike: In-memory store basic operations', () => {
  const store = RelateStore.open(':memory:');
  const createResult = store.query(
    'CREATE (c:Customer {customerId: $customerId, displayName: $name}) RETURN c',
    {
      customerId: 'cust-101',
      name: 'Acme Test Corp',
    },
  );

  assert.equal(createResult.summary.nodesCreated, 1);
  assert.equal(createResult.rows.length, 1);

  const matchResult = store.query(
    'MATCH (c:Customer {customerId: $customerId}) RETURN c.displayName AS name',
    { customerId: 'cust-101' },
  );

  assert.equal(matchResult.rows.length, 1);
  assert.equal(matchResult.rows[0].name, 'Acme Test Corp');
});

test('Relate Integration Spike: Persistent directory store across simulated restart', () => {
  const tempDir = createTempDir('persistence');
  try {
    // 1. First process: open store, create data, checkpoint
    {
      const store1 = RelateStore.open(tempDir);
      const res = store1.query(
        `CREATE (c:Customer {customerId: $customerId, displayName: $name})-[r:RAISED]->
                (comp:Complaint {complaintId: $complaintId, summary: $summary})
         RETURN c, r, comp`,
        {
          customerId: 'acct-northstar',
          name: 'Northstar Labs',
          complaintId: 'comp-001',
          summary: 'Export timeout on large report',
        },
      );

      assert.equal(res.summary.nodesCreated, 2);
      assert.equal(res.summary.relationshipsCreated, 1);

      // Verify result.graph() extraction
      assert.equal(res.graph.nodes.length, 2);
      assert.equal(res.graph.relationships.length, 1);
      assert.equal(res.graph.relationships[0].type, 'RAISED');

      // Checkpoint flushed to disk
      store1.checkpoint();
      store1.close();
    }

    // 2. Simulated restart: Reopen the directory store in a fresh handle
    {
      const store2 = RelateStore.open(tempDir);
      const matchRes = store2.query(
        `MATCH (c:Customer {customerId: $customerId})-[:RAISED]->(comp:Complaint)
         RETURN c.displayName AS customer, comp.summary AS complaint`,
        {
          customerId: 'acct-northstar',
        },
      );

      assert.equal(matchRes.rows.length, 1);
      assert.equal(matchRes.rows[0].customer, 'Northstar Labs');
      assert.equal(matchRes.rows[0].complaint, 'Export timeout on large report');
      store2.close();
    }
  } finally {
    cleanTempDir(tempDir);
  }
});

test('Relate Integration Spike: Transactions (commit vs rollback)', () => {
  const store = RelateStore.open(':memory:');

  // Transaction Rollback
  store.beginTransaction();
  store.query('CREATE (:Customer {customerId: "rollback-me", displayName: "Ghost Corp"})');
  store.rollbackTransaction();

  const verifyRollback = store.query(
    'MATCH (c:Customer {customerId: "rollback-me"}) RETURN count(c) AS cnt',
  );
  assert.equal(Number(verifyRollback.rows[0].cnt), 0);

  // Transaction Commit
  store.beginTransaction();
  store.query('CREATE (:Customer {customerId: "commit-me", displayName: "Solid Corp"})');
  store.commitTransaction();

  const verifyCommit = store.query(
    'MATCH (c:Customer {customerId: "commit-me"}) RETURN count(c) AS cnt',
  );
  assert.equal(Number(verifyCommit.rows[0].cnt), 1);
});

test('Relate Integration Spike: Store locking (one writer per store)', () => {
  const tempDir = createTempDir('locking');
  try {
    const store1 = RelateStore.open(tempDir);
    assert.ok(store1);

    // Attempting to open a second writer on the same active store path must fail or report locking
    assert.throws(
      () => {
        Database.open(tempDir);
      },
      (err: unknown) => {
        // Relate throws a RelateError or lock error when opened twice concurrently
        return err instanceof RelateError || (err instanceof Error && /lock/i.test(err.message));
      },
    );
    store1.close();
  } finally {
    cleanTempDir(tempDir);
  }
});

test('Relate Integration Spike: Malformed query failure handling', () => {
  const store = RelateStore.open(':memory:');
  assert.throws(
    () => {
      store.query('MALFORMED CYPHER SYNTAX');
    },
    (err: unknown) => {
      return err instanceof RelateError && err.stage === 'compile';
    },
  );
});

test('Relate Integration Spike: Missing store in readOnly mode returns error', () => {
  const nonExistentPath = path.join(os.tmpdir(), `non-existent-relate-store-${Date.now()}`);
  assert.throws(
    () => {
      RelateStore.open(nonExistentPath, { readOnly: true });
    },
    (err: unknown) => {
      return err instanceof Error;
    },
  );
});
