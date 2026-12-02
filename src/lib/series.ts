import {
  createDraft,
  draftComplete,
  seriesLockout,
  type Draft,
} from './draft'

export type GameRecord = {
  picks: string[]
  bans: string[]
}

export type Series = {
  games: GameRecord[]
  hardMode: boolean
}

export const MAX_GAMES = 5

export function createSeries(hardMode = false): Series {
  return { games: [], hardMode }
}

/** Commits a finished draft into the series record. */
export function recordGame(series: Series, draft: Draft): Series {
  if (!draftComplete(draft)) {
    throw new Error('Cannot record a game before all 20 draft steps are done.')
  }
  if (series.games.length >= MAX_GAMES) {
    throw new Error(`A series is at most ${MAX_GAMES} games.`)
  }
  const picks = draft.entries.filter((e) => e.type === 'pick').map((e) => e.championId)
  const bans = draft.entries.filter((e) => e.type === 'ban').map((e) => e.championId)
  return { ...series, games: [...series.games, { picks, bans }] }
}

/** Champions unavailable in the next game because of earlier games. */
export function seriesLockedChampions(series: Series): Set<string> {
  return seriesLockout(series.games, series.hardMode)
}

/** Starts a fresh draft with the series lockout already applied. */
export function startGame(series: Series): Draft {
  return createDraft(seriesLockedChampions(series))
}

export function gameNumber(series: Series): number {
  return series.games.length + 1
}

/** Champions still draftable in the current game, given the series history. */
export function remainingChampions(
  series: Series,
  allIds: readonly string[],
  usedThisGame: readonly string[] = [],
): string[] {
  const locked = seriesLockedChampions(series)
  const used = new Set(usedThisGame)
  return allIds.filter((id) => !locked.has(id) && !used.has(id))
}

export function seriesComplete(series: Series): boolean {
  return series.games.length >= MAX_GAMES
}
