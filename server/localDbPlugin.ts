import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';

export type DbEngineKind = 'sqlite' | 'json-file';

export interface SavedDesignRow {
  id: string;
  name: string;
  nodes: unknown[];
  edges: unknown[];
  profile: Record<string, unknown> | null;
  updatedAt: number;
}

export interface ProgressRecord {
  state: Record<string, unknown> | null;
  updatedAt: number | null;
  engine: DbEngineKind;
  dbPath: string;
}

export interface LocalDbStore {
  engine: DbEngineKind;
  dbPath: string;
  getProgress: () => ProgressRecord;
  saveProgress: (state: Record<string, unknown>) => { updatedAt: number; engine: DbEngineKind };
  clearProgress: () => void;
  listDesigns: () => SavedDesignRow[];
  saveDesign: (design: Omit<SavedDesignRow, 'updatedAt'>) => SavedDesignRow;
  deleteDesign: (id: string) => void;
  close: () => void;
}

interface SqliteStatement {
  get: (...params: unknown[]) => Record<string, unknown> | undefined;
  all: (...params: unknown[]) => Array<Record<string, unknown>>;
  run: (...params: unknown[]) => unknown;
}

interface SqliteDatabase {
  exec: (sql: string) => void;
  prepare: (sql: string) => SqliteStatement;
  close: () => void;
}

export async function createLocalDbStore(customDbPath?: string): Promise<LocalDbStore> {
  const dbPath =
    customDbPath ?? path.resolve(process.cwd(), 'data', 'sysforge.db');
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  let db: SqliteDatabase | null = null;
  try {
    const mod = (await import('node:sqlite')) as {
      DatabaseSync: new (filename: string) => SqliteDatabase;
    };
    db = new mod.DatabaseSync(dbPath);
    db.exec(`
      CREATE TABLE IF NOT EXISTS user_progress (
        id TEXT PRIMARY KEY,
        state_json TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS saved_designs (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        nodes_json TEXT NOT NULL,
        edges_json TEXT NOT NULL,
        profile_json TEXT,
        updated_at INTEGER NOT NULL
      );
    `);
  } catch {
    db = null;
  }

  if (db) {
    const sqlite = db;
    return {
      engine: 'sqlite',
      dbPath,
      getProgress: () => {
        const row = sqlite
          .prepare('SELECT state_json, updated_at FROM user_progress WHERE id = ?')
          .get('default');
        if (!row) {
          return { state: null, updatedAt: null, engine: 'sqlite', dbPath };
        }
        return {
          state: JSON.parse(String(row.state_json)) as Record<string, unknown>,
          updatedAt: Number(row.updated_at),
          engine: 'sqlite',
          dbPath,
        };
      },
      saveProgress: (state) => {
        const now = Date.now();
        sqlite
          .prepare(
            `INSERT INTO user_progress (id, state_json, updated_at)
             VALUES (?, ?, ?)
             ON CONFLICT(id) DO UPDATE SET state_json = excluded.state_json, updated_at = excluded.updated_at`
          )
          .run('default', JSON.stringify(state), now);
        return { updatedAt: now, engine: 'sqlite' };
      },
      clearProgress: () => {
        sqlite.prepare('DELETE FROM user_progress WHERE id = ?').run('default');
      },
      listDesigns: () => {
        const rows = sqlite
          .prepare(
            'SELECT id, name, nodes_json, edges_json, profile_json, updated_at FROM saved_designs ORDER BY updated_at DESC'
          )
          .all();
        return rows.map((r) => ({
          id: String(r.id),
          name: String(r.name),
          nodes: JSON.parse(String(r.nodes_json)) as unknown[],
          edges: JSON.parse(String(r.edges_json)) as unknown[],
          profile: r.profile_json
            ? (JSON.parse(String(r.profile_json)) as Record<string, unknown>)
            : null,
          updatedAt: Number(r.updated_at),
        }));
      },
      saveDesign: (design) => {
        const now = Date.now();
        sqlite
          .prepare(
            `INSERT INTO saved_designs (id, name, nodes_json, edges_json, profile_json, updated_at)
             VALUES (?, ?, ?, ?, ?, ?)
             ON CONFLICT(id) DO UPDATE SET
               name = excluded.name,
               nodes_json = excluded.nodes_json,
               edges_json = excluded.edges_json,
               profile_json = excluded.profile_json,
               updated_at = excluded.updated_at`
          )
          .run(
            design.id,
            design.name,
            JSON.stringify(design.nodes),
            JSON.stringify(design.edges),
            design.profile ? JSON.stringify(design.profile) : null,
            now
          );
        return { ...design, updatedAt: now };
      },
      deleteDesign: (id) => {
        sqlite.prepare('DELETE FROM saved_designs WHERE id = ?').run(id);
      },
      close: () => {
        sqlite.close();
      },
    };
  }

  // Fallback to local JSON file if node:sqlite is unavailable
  const jsonPath = dbPath.replace(/\.db$/i, '.json');
  interface JsonBlob {
    progress: { state: Record<string, unknown>; updatedAt: number } | null;
    designs: SavedDesignRow[];
  }
  const readBlob = (): JsonBlob => {
    try {
      if (fs.existsSync(jsonPath)) {
        return JSON.parse(fs.readFileSync(jsonPath, 'utf8')) as JsonBlob;
      }
    } catch {
      // ignore corrupt file
    }
    return { progress: null, designs: [] };
  };
  const writeBlob = (blob: JsonBlob) => {
    fs.writeFileSync(jsonPath, JSON.stringify(blob, null, 2), 'utf8');
  };

  return {
    engine: 'json-file',
    dbPath: jsonPath,
    getProgress: () => {
      const blob = readBlob();
      return {
        state: blob.progress?.state ?? null,
        updatedAt: blob.progress?.updatedAt ?? null,
        engine: 'json-file',
        dbPath: jsonPath,
      };
    },
    saveProgress: (state) => {
      const blob = readBlob();
      const now = Date.now();
      blob.progress = { state, updatedAt: now };
      writeBlob(blob);
      return { updatedAt: now, engine: 'json-file' };
    },
    clearProgress: () => {
      const blob = readBlob();
      blob.progress = null;
      writeBlob(blob);
    },
    listDesigns: () => readBlob().designs,
    saveDesign: (design) => {
      const blob = readBlob();
      const now = Date.now();
      const row: SavedDesignRow = { ...design, updatedAt: now };
      blob.designs = [row, ...blob.designs.filter((d) => d.id !== design.id)];
      writeBlob(blob);
      return row;
    },
    deleteDesign: (id) => {
      const blob = readBlob();
      blob.designs = blob.designs.filter((d) => d.id !== id);
      writeBlob(blob);
    },
    close: () => {},
  };
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, status: number, payload: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

export function localDbPlugin(): Plugin {
  let storePromise: Promise<LocalDbStore> | null = null;
  const getStore = () => {
    if (!storePromise) {
      storePromise = createLocalDbStore();
    }
    return storePromise;
  };

  const handler = async (
    req: IncomingMessage,
    res: ServerResponse,
    next: () => void
  ) => {
    const url = req.url?.split('?')[0] ?? '';
    if (!url.startsWith('/api/db/')) {
      next();
      return;
    }

    try {
      const store = await getStore();

      if (url === '/api/db/status' && req.method === 'GET') {
        const prog = store.getProgress();
        sendJson(res, 200, {
          ok: true,
          engine: store.engine,
          dbPath: store.dbPath,
          updatedAt: prog.updatedAt,
        });
        return;
      }

      if (url === '/api/db/progress' && req.method === 'GET') {
        const prog = store.getProgress();
        sendJson(res, 200, {
          ok: true,
          found: prog.state !== null,
          engine: prog.engine,
          updatedAt: prog.updatedAt,
          state: prog.state,
        });
        return;
      }

      if (url === '/api/db/progress' && req.method === 'PUT') {
        const raw = await readBody(req);
        const parsed = JSON.parse(raw) as { state?: Record<string, unknown> } | Record<string, unknown>;
        const stateObj =
          parsed && typeof parsed === 'object' && 'state' in parsed && parsed.state
            ? (parsed.state as Record<string, unknown>)
            : (parsed as Record<string, unknown>);
        const saved = store.saveProgress(stateObj);
        sendJson(res, 200, { ok: true, engine: saved.engine, updatedAt: saved.updatedAt });
        return;
      }

      if (url === '/api/db/progress' && req.method === 'DELETE') {
        store.clearProgress();
        sendJson(res, 200, { ok: true });
        return;
      }

      if (url === '/api/db/designs' && req.method === 'GET') {
        sendJson(res, 200, { ok: true, designs: store.listDesigns() });
        return;
      }

      if (url === '/api/db/designs' && req.method === 'POST') {
        const raw = await readBody(req);
        const parsed = JSON.parse(raw) as Omit<SavedDesignRow, 'updatedAt'>;
        const row = store.saveDesign(parsed);
        sendJson(res, 200, { ok: true, design: row });
        return;
      }

      if (url.startsWith('/api/db/designs/') && req.method === 'DELETE') {
        const id = decodeURIComponent(url.slice('/api/db/designs/'.length));
        store.deleteDesign(id);
        sendJson(res, 200, { ok: true });
        return;
      }

      sendJson(res, 404, { ok: false, error: 'Unknown DB endpoint' });
    } catch (err) {
      sendJson(res, 500, {
        ok: false,
        error: err instanceof Error ? err.message : 'Database error',
      });
    }
  };

  return {
    name: 'sysforge-local-db',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        void handler(req, res, next);
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        void handler(req, res, next);
      });
    },
  };
}
