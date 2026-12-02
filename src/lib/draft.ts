export type Side = 'blue' | 'red';

export type ActionType = 'ban' | 'pick';

export type DraftAction = {
  side: Side;
  type: ActionType;
};

export type DraftEntry = {
  side: Side;
  type: ActionType;
  championId: string;
};

export type Draft = {
  steps: DraftAction[];
  entries: DraftEntry[];
  locked: Set<string>;
};

export type TeamCounts = {
  blue: { picks: number; bans: number };
  red: { picks: number; bans: number };
};

export const DRAFT_ORDER: readonly DraftAction[] = [
  { side: 'blue', type: 'ban' },
  { side: 'red', type: 'ban' },
  { side: 'blue', type: 'ban' },
  { side: 'red', type: 'ban' },
  { side: 'blue', type: 'ban' },
  { side: 'red', type: 'ban' },
  { side: 'blue', type: 'pick' },
  { side: 'red', type: 'pick' },
  { side: 'red', type: 'pick' },
  { side: 'blue', type: 'pick' },
  { side: 'blue', type: 'pick' },
  { side: 'red', type: 'pick' },
  { side: 'red', type: 'ban' },
  { side: 'blue', type: 'ban' },
  { side: 'red', type: 'ban' },
  { side: 'blue', type: 'ban' },
  { side: 'red', type: 'pick' },
  { side: 'blue', type: 'pick' },
  { side: 'blue', type: 'pick' },
  { side: 'red', type: 'pick' },
];

export function createDraft(locked: Iterable<string> = []): Draft {
  return {
    steps: DRAFT_ORDER.map((step) => ({ ...step })),
    entries: [],
    locked: new Set(locked),
  };
}

export function currentStep(draft: Draft): DraftAction | null {
  const step = draft.steps[draft.entries.length];
  return step ? { ...step } : null;
}

export function applyAction(draft: Draft, championId: string): Draft {
  const step = currentStep(draft);
  if (step === null) {
    throw new Error('Cannot apply action: draft is already complete.');
  }
  if (draft.locked.has(championId)) {
    throw new Error(`Cannot apply action: champion "${championId}" is locked by an earlier game.`);
  }
  if (draft.entries.some((entry) => entry.championId === championId)) {
    throw new Error(`Cannot apply action: champion "${championId}" is already picked or banned in this game.`);
  }

  return {
    steps: draft.steps.map((s) => ({ ...s })),
    entries: [
      ...draft.entries.map((e) => ({ ...e })),
      { side: step.side, type: step.type, championId },
    ],
    locked: new Set(draft.locked),
  };
}

export function undo(draft: Draft): Draft {
  return {
    steps: draft.steps.map((s) => ({ ...s })),
    entries: draft.entries.slice(0, -1).map((e) => ({ ...e })),
    locked: new Set(draft.locked),
  };
}

export function availableChampions(draft: Draft, allIds: readonly string[]): string[] {
  const used = new Set(draft.entries.map((entry) => entry.championId));
  return allIds.filter((id) => !draft.locked.has(id) && !used.has(id));
}

export function seriesLockout(
  games: ReadonlyArray<{ picks: readonly string[]; bans: readonly string[] }>,
  hardMode: boolean,
): Set<string> {
  const locked = new Set<string>();
  for (const game of games) {
    for (const id of game.picks) {
      locked.add(id);
    }
    if (hardMode) {
      for (const id of game.bans) {
        locked.add(id);
      }
    }
  }
  return locked;
}

export function draftComplete(draft: Draft): boolean {
  return draft.entries.length >= draft.steps.length;
}

export function teamCounts(draft: Draft): TeamCounts {
  const counts: TeamCounts = {
    blue: { picks: 0, bans: 0 },
    red: { picks: 0, bans: 0 },
  };
  for (const entry of draft.entries) {
    if (entry.type === 'pick') {
      counts[entry.side].picks += 1;
    } else {
      counts[entry.side].bans += 1;
    }
  }
  return counts;
}
