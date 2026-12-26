export type ClientDbEngine = 'sqlite' | 'json-file' | 'indexeddb';

const IDB_NAME = 'sysforge-local-db';
const IDB_STORE = 'progress';
const IDB_KEY = 'default';

interface IdbRecord {
  state: Record<string, unknown>;
  updatedAt: number;
}

function openIdb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readIdb(): Promise<IdbRecord | null> {
  const db = await openIdb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(IDB_KEY);
      req.onsuccess = () => {
        db.close();
        resolve((req.result as IdbRecord | undefined) ?? null);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

async function writeIdb(record: IdbRecord): Promise<void> {
  const db = await openIdb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put(record, IDB_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

async function clearIdb(): Promise<void> {
  const db = await openIdb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(IDB_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function loadProgressFromLocalDb(): Promise<{
  state: Record<string, unknown> | null;
  engine: ClientDbEngine;
  updatedAt: number | null;
}> {
  try {
    const res = await fetch('/api/db/progress', { method: 'GET' });
    if (res.ok) {
      const data = (await res.json()) as {
        ok: boolean;
        found: boolean;
        engine: 'sqlite' | 'json-file';
        updatedAt: number | null;
        state: Record<string, unknown> | null;
      };
      if (data.ok) {
        if (data.found && data.state) {
          await writeIdb({
            state: data.state,
            updatedAt: data.updatedAt ?? Date.now(),
          });
        }
        return {
          state: data.state,
          engine: data.engine,
          updatedAt: data.updatedAt,
        };
      }
    }
  } catch {
    // Fallback to IndexedDB when running as static site
  }

  const idb = await readIdb();
  return {
    state: idb?.state ?? null,
    engine: 'indexeddb',
    updatedAt: idb?.updatedAt ?? null,
  };
}

export async function saveProgressToLocalDb(
  state: Record<string, unknown>
): Promise<{
  ok: boolean;
  engine: ClientDbEngine;
  updatedAt: number;
}> {
  const now = Date.now();
  await writeIdb({ state, updatedAt: now });

  try {
    const res = await fetch('/api/db/progress', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state }),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        ok: boolean;
        engine: 'sqlite' | 'json-file';
        updatedAt: number;
      };
      if (data.ok) {
        return {
          ok: true,
          engine: data.engine,
          updatedAt: data.updatedAt,
        };
      }
    }
  } catch {
    // Fallback to IndexedDB
  }

  return {
    ok: true,
    engine: 'indexeddb',
    updatedAt: now,
  };
}

export async function resetProgressInLocalDb(): Promise<void> {
  await clearIdb();
  try {
    localStorage.removeItem('sysforge-state-v1');
  } catch {
    // ignore
  }
  try {
    await fetch('/api/db/progress', { method: 'DELETE' });
  } catch {
    // ignore
  }
}
