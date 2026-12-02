export interface WorkspaceSeries<TData> {
  id: string;
  title: string;
  opponent: string;
  updatedAt: string;
  parentSeriesId?: string;
  branchedFromGame?: number;
  coachNotes: Record<number, string>;
  data: TData;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const WORKSPACE_STORAGE_KEY = 'fearless-draft.workspace.v1';

function resolveStorage(storage?: StorageLike): StorageLike | null {
  if (storage) return storage;
  if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
    return globalThis.localStorage;
  }
  return null;
}

export function createSeriesId(prefix = 'series'): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${random}`;
}

export function loadWorkspace<TData>(
  storage?: StorageLike,
  key = WORKSPACE_STORAGE_KEY,
): WorkspaceSeries<TData>[] {
  const store = resolveStorage(storage);
  if (!store) return [];

  try {
    const raw = store.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as WorkspaceSeries<TData>[];
  } catch {
    return [];
  }
}

export function saveWorkspace<TData>(
  items: readonly WorkspaceSeries<TData>[],
  storage?: StorageLike,
  key = WORKSPACE_STORAGE_KEY,
): void {
  const store = resolveStorage(storage);
  if (!store) return;
  store.setItem(key, JSON.stringify(items));
}

export function upsertSeries<TData>(
  items: readonly WorkspaceSeries<TData>[],
  entry: WorkspaceSeries<TData>,
): WorkspaceSeries<TData>[] {
  const next = items.filter((item) => item.id !== entry.id);
  return [entry, ...next];
}

export function deleteSeries<TData>(
  items: readonly WorkspaceSeries<TData>[],
  id: string,
): WorkspaceSeries<TData>[] {
  return items.filter((item) => item.id !== id);
}

/**
 * Forks an existing series at a specific game number (What-If scenario).
 * Caller supplies `sliceData` to trim recorded games to `upToGame`.
 */
export function forkSeriesAtGame<TData>(
  source: WorkspaceSeries<TData>,
  upToGame: number,
  branchLabel: string,
  sliceData: (data: TData, gameCount: number) => TData,
): WorkspaceSeries<TData> {
  const trimmedNotes: Record<number, string> = {};
  for (const [gameKey, note] of Object.entries(source.coachNotes)) {
    const num = Number(gameKey);
    if (num <= upToGame) {
      trimmedNotes[num] = note;
    }
  }

  return {
    id: createSeriesId('branch'),
    title: `${source.title} — ${branchLabel}`,
    opponent: source.opponent,
    updatedAt: new Date().toISOString(),
    parentSeriesId: source.id,
    branchedFromGame: upToGame,
    coachNotes: trimmedNotes,
    data: sliceData(source.data, upToGame),
  };
}

export function exportWorkspaceJson<TData>(items: readonly WorkspaceSeries<TData>[]): string {
  return JSON.stringify(
    {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      series: items,
    },
    null,
    2,
  );
}

export function importWorkspaceJson<TData>(rawJson: string): WorkspaceSeries<TData>[] {
  const parsed: unknown = JSON.parse(rawJson);
  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    !('series' in parsed) ||
    !Array.isArray((parsed as { series: unknown }).series)
  ) {
    throw new Error('Invalid workspace JSON format: missing "series" array.');
  }

  const candidate = (parsed as { series: unknown[] }).series;
  for (const item of candidate) {
    if (
      typeof item !== 'object' ||
      item === null ||
      typeof (item as Record<string, unknown>).id !== 'string' ||
      typeof (item as Record<string, unknown>).title !== 'string'
    ) {
      throw new Error('Invalid series entry inside workspace JSON.');
    }
  }

  return candidate as WorkspaceSeries<TData>[];
}
