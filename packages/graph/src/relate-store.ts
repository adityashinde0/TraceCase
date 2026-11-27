import {
  Database,
  Connection,
  Result,
  ResultGraph,
  ParamValue,
  RelateError,
} from '@relate/relate';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import koffi from 'koffi';

const require = createRequire(import.meta.url);

interface NativeRelateFfi {
  databaseClose: (handle: unknown) => number;
  disconnect: (handle: unknown) => number;
}

let cachedFfi: NativeRelateFfi | null | undefined = undefined;

function getRelateNativeFfi(): NativeRelateFfi | null {
  if (cachedFfi !== undefined) {
    return cachedFfi;
  }

  try {
    const key = `${process.platform}-${process.arch}`;
    const libMap: Record<string, string> = {
      'linux-x64': 'librelate_ffi.so',
      'linux-arm64': 'librelate_ffi.so',
      'darwin-x64': 'librelate_ffi.dylib',
      'darwin-arm64': 'librelate_ffi.dylib',
      'win32-x64': 'relate_ffi.dll',
    };
    const libName = libMap[key];
    if (!libName) {
      cachedFfi = null;
      return null;
    }

    const pkg = `@relate/relate-${key}`;
    const pkgDir = path.dirname(require.resolve(`${pkg}/package.json`));
    const libPath = path.join(pkgDir, 'lib', libName);
    if (!fs.existsSync(libPath)) {
      cachedFfi = null;
      return null;
    }

    const lib = koffi.load(libPath);
    cachedFfi = {
      databaseClose: lib.func('int relate_database_close(void *db)'),
      disconnect: lib.func('int relate_disconnect(void *conn)'),
    };
    return cachedFfi;
  } catch {
    cachedFfi = null;
    return null;
  }
}

export interface RelateStoreOptions {
  readOnly?: boolean;
}

export interface QueryExecutionResult {
  rows: Record<string, unknown>[];
  graph: {
    nodes: Array<{
      elementId: string;
      labels: string[];
      properties: Record<string, unknown>;
    }>;
    relationships: Array<{
      elementId: string;
      type: string;
      startElementId: string;
      endElementId: string;
      properties: Record<string, unknown>;
    }>;
  };
  summary: {
    elapsedMs: number;
    parseMs?: number;
    planMs?: number;
    executeMs?: number;
    nodesCreated: number;
    relationshipsCreated: number;
  };
}

export class RelateStore {
  private db: Database | null;
  private conn: Connection | null;
  readonly path: string;
  readonly isReadOnly: boolean;
  private isClosed = false;

  private constructor(db: Database, conn: Connection, storePath: string, isReadOnly: boolean) {
    this.db = db;
    this.conn = conn;
    this.path = storePath;
    this.isReadOnly = isReadOnly;
  }

  /**
   * Open an embedded Relate database.
   * If storePath is not ':memory:', ensures the directory exists.
   */
  static open(storePath: string, options: RelateStoreOptions = {}): RelateStore {
    const isMemory = storePath === ':memory:';
    if (!isMemory) {
      if (!options.readOnly && !fs.existsSync(storePath)) {
        if (storePath.endsWith('.rl')) {
          fs.mkdirSync(path.dirname(storePath), { recursive: true });
        } else {
          fs.mkdirSync(storePath, { recursive: true });
        }
      }
    }

    try {
      const db = Database.open(storePath, { readOnly: options.readOnly });
      const conn = db.connect('neo4j');
      return new RelateStore(db, conn, storePath, !!options.readOnly);
    } catch (err: unknown) {
      if (err instanceof RelateError) {
        throw new Error(
          `RelateStoreError [${err.code || 'UNKNOWN'} - stage:${err.stage}]: ${err.message}`,
        );
      }
      throw err;
    }
  }

  private ensureOpen(): { db: Database; conn: Connection } {
    if (this.isClosed || !this.db || !this.conn) {
      throw new Error(`RelateStore for path "${this.path}" has been closed.`);
    }
    return { db: this.db, conn: this.conn };
  }

  /**
   * Execute an allowlisted Cypher query synchronously with bound parameters.
   */
  query(cypher: string, params: Record<string, ParamValue> = {}): QueryExecutionResult {
    const { conn } = this.ensureOpen();
    const result: Result = conn.query(cypher, params);
    return this.transformResult(result);
  }

  /**
   * Execute an allowlisted Cypher query asynchronously with bound parameters.
   */
  async queryAsync(
    cypher: string,
    params: Record<string, ParamValue> = {},
  ): Promise<QueryExecutionResult> {
    const { conn } = this.ensureOpen();
    const result: Result = await conn.queryAsync(cypher, params);
    return this.transformResult(result);
  }

  private transformResult(result: Result): QueryExecutionResult {
    const summary = result.consume();
    let graphData: ResultGraph | null = null;
    try {
      graphData = result.graph();
    } catch {
      // Result contains no graph entities
    }

    return {
      rows: result.rows,
      graph: {
        nodes: graphData
          ? graphData.nodes.map((n) => ({
              elementId: n.elementId,
              labels: n.labels,
              properties: n.properties,
            }))
          : [],
        relationships: graphData
          ? graphData.relationships.map((r) => ({
              elementId: r.elementId,
              type: r.type,
              startElementId: r.startElementId,
              endElementId: r.endElementId,
              properties: r.properties,
            }))
          : [],
      },
      summary: {
        elapsedMs: summary.elapsedMs,
        parseMs: summary.parseMs,
        planMs: summary.planMs,
        executeMs: summary.executeMs,
        nodesCreated: summary.counters.nodes_created,
        relationshipsCreated: summary.counters.relationships_created,
      },
    };
  }

  /**
   * Explicit transaction controls
   */
  beginTransaction(): void {
    const { conn } = this.ensureOpen();
    conn.begin();
  }

  commitTransaction(): string | null {
    const { conn } = this.ensureOpen();
    return conn.commit();
  }

  rollbackTransaction(): void {
    const { conn } = this.ensureOpen();
    conn.rollback();
  }

  /**
   * Checkpoint pending changes to disk.
   */
  checkpoint(): void {
    const { db } = this.ensureOpen();
    if (!this.isReadOnly) {
      db.checkpoint();
    }
  }

  /**
   * Safely disconnect and close the underlying Relate database handle.
   */
  close(): void {
    if (this.isClosed) return;
    this.isClosed = true;

    const ffi = getRelateNativeFfi();
    if (ffi) {
      if (this.conn && (this.conn as unknown as { handle: unknown }).handle) {
        try {
          ffi.disconnect((this.conn as unknown as { handle: unknown }).handle);
        } catch {
          // ignore error on close
        }
      }
      if (this.db && (this.db as unknown as { handle: unknown }).handle) {
        try {
          ffi.databaseClose((this.db as unknown as { handle: unknown }).handle);
        } catch {
          // ignore error on close
        }
      }
    }

    this.conn = null;
    this.db = null;
  }
}

export * from '@relate/relate';
