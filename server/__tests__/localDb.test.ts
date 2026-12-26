import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { createLocalDbStore } from '../localDbPlugin';

describe('Local SQLite Progress Database', () => {
  const tempDirs: string[] = [];

  afterEach(() => {
    for (const dir of tempDirs) {
      try {
        fs.rmSync(dir, { recursive: true, force: true });
      } catch {
        // ignore cleanup errors on Windows
      }
    }
    tempDirs.length = 0;
  });

  it('persists, reloads, and clears user progress in SQLite', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sysforge-db-'));
    tempDirs.push(dir);
    const dbPath = path.join(dir, 'test.db');

    const store1 = await createLocalDbStore(dbPath);
    expect(store1.engine).toBe('sqlite');
    expect(store1.getProgress().state).toBeNull();

    const sampleState = {
      xp: 350,
      completedLessonIds: ['m1-l1', 'm1-l2'],
      completedChallengeIds: ['m1-c1'],
      labGraphs: {
        'm1-c1': { nodes: [{ id: 'n1' }], edges: [] },
      },
    };

    const saved = store1.saveProgress(sampleState);
    expect(saved.updatedAt).toBeGreaterThan(0);
    store1.close();

    // Re-open fresh connection to confirm disk persistence
    const store2 = await createLocalDbStore(dbPath);
    const loaded = store2.getProgress();
    expect(loaded.state).toEqual(sampleState);
    expect(loaded.updatedAt).toBe(saved.updatedAt);

    store2.clearProgress();
    expect(store2.getProgress().state).toBeNull();
    store2.close();
  });

  it('saves, lists, and deletes named architecture designs', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sysforge-designs-'));
    tempDirs.push(dir);
    const dbPath = path.join(dir, 'designs.db');

    const store = await createLocalDbStore(dbPath);
    store.saveDesign({
      id: 'd1',
      name: 'My URL Shortener',
      nodes: [{ id: 'c1' }],
      edges: [],
      profile: { baseRps: 5000 },
    });

    const list = store.listDesigns();
    expect(list).toHaveLength(1);
    expect(list[0].name).toBe('My URL Shortener');

    store.deleteDesign('d1');
    expect(store.listDesigns()).toHaveLength(0);
    store.close();
  });
});
