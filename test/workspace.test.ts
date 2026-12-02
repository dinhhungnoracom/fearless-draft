import { describe, expect, it } from 'vitest';
import {
  exportWorkspaceJson,
  forkSeriesAtGame,
  importWorkspaceJson,
  loadWorkspace,
  saveWorkspace,
  upsertSeries,
  type StorageLike,
  type WorkspaceSeries,
} from '../src/lib/workspace';

function createMemoryStorage(): StorageLike {
  const store = new Map<string, string>();
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
  };
}

describe('workspace & what-if branching', () => {
  const sample: WorkspaceSeries<{ games: number[] }> = {
    id: 'series-1',
    title: 'Scrim vs TL',
    opponent: 'Team Liquid',
    updatedAt: '2026-12-02T00:00:00.000Z',
    coachNotes: { 1: 'G1 note', 2: 'G2 note', 3: 'G3 note' },
    data: { games: [1, 2, 3] },
  };

  it('persists and reloads series from storage', () => {
    const storage = createMemoryStorage();
    const list = upsertSeries([], sample);
    saveWorkspace(list, storage);

    const loaded = loadWorkspace<{ games: number[] }>(storage);
    expect(loaded).toHaveLength(1);
    expect(loaded[0]?.title).toBe('Scrim vs TL');
  });

  it('forks a series at a chosen game and trims future notes', () => {
    const branch = forkSeriesAtGame(sample, 2, 'What-if Red Side', (data, count) => ({
      games: data.games.slice(0, count),
    }));

    expect(branch.parentSeriesId).toBe('series-1');
    expect(branch.branchedFromGame).toBe(2);
    expect(branch.data.games).toEqual([1, 2]);
    expect(branch.coachNotes).toEqual({ 1: 'G1 note', 2: 'G2 note' });
  });

  it('round-trips workspace JSON export/import', () => {
    const raw = exportWorkspaceJson([sample]);
    const restored = importWorkspaceJson<{ games: number[] }>(raw);
    expect(restored).toHaveLength(1);
    expect(restored[0]?.id).toBe('series-1');
  });
});
