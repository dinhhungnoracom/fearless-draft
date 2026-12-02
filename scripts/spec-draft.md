Write a single TypeScript module for a League of Legends competitive draft state machine. Output ONLY the code in one ```ts block, no explanation, no imports except types you define.

Requirements:

1. Types: `Side = 'blue' | 'red'`, `ActionType = 'ban' | 'pick'`, `DraftAction = { side: Side; type: ActionType }`.
2. Export `DRAFT_ORDER: readonly DraftAction[]` — the standard 20-step competitive order:
   - 6 bans alternating starting blue: blue, red, blue, red, blue, red
   - 6 picks in the order: blue, red, red, blue, blue, red
   - 4 bans in the order: red, blue, red, blue
   - 4 picks in the order: red, blue, blue, red
   Total 20 entries, 10 bans and 10 picks, 10 actions per side.
3. Export `createDraft(): Draft` where `Draft` holds: `steps: DraftAction[]` (the 20 from DRAFT_ORDER), `entries: Array<{ side: Side; type: ActionType; championId: string }>` (applied so far), `locked: Set<string>` (champions unavailable because of earlier games in the series — fearless rule).
4. Export `currentStep(draft): DraftAction | null` — the next action, or null when the draft is complete.
5. Export `applyAction(draft: Draft, championId: string): Draft` — pure, returns a new draft. Throws `Error` with a clear message when: the draft is already complete, the champion is locked by an earlier game, or the champion is already picked/banned in this game.
6. Export `undo(draft: Draft): Draft` — removes the last entry; no-op when there are no entries.
7. Export `availableChampions(draft: Draft, allIds: readonly string[]): string[]` — ids not locked and not used in this game, order preserved.
8. Export `seriesLockout(games: ReadonlyArray<{ picks: string[]; bans: string[] }>, hardMode: boolean): Set<string>` — union of all picks in previous games, plus all bans when hardMode is true.
9. Export `draftComplete(draft): boolean` and `teamCounts(draft): { blue: { picks: number; bans: number }; red: { picks: number; bans: number } }`.

Keep it dependency-free, strict-TypeScript friendly (no `any`), and do not mutate the input draft anywhere.
