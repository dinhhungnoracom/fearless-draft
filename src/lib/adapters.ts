import { DEMO_C9_BO5_PRESET, type ProSeriesPreset } from '../data/demoPresets'
import type { Role as CompRole } from './comp'
import {
  buildLockBadgeMap,
  type FearlessLockInfo,
  type PlayerPoolEntry,
} from './depletion'
import { DRAFT_ORDER, type Draft, type Side } from './draft'
import {
  ROLES,
  createPool,
  playersFor,
  setPlayer,
  type Role as PlayerRole,
  type TeamPool,
} from './players'
import type { GameRecord, Series } from './series'
import { splitBySide } from './summary'

export interface SavedDraftSession {
  series: Series
  pool: TeamPool
  blueName: string
  redName: string
}

const PICK_SIDES: readonly Side[] = DRAFT_ORDER.filter((s) => s.type === 'pick').map(
  (s) => s.side,
)
const BAN_SIDES: readonly Side[] = DRAFT_ORDER.filter((s) => s.type === 'ban').map(
  (s) => s.side,
)

export const PLAYER_TO_COMP_ROLE: Record<PlayerRole, CompRole> = {
  top: 'TOP',
  jungle: 'JGL',
  mid: 'MID',
  bot: 'BOT',
  support: 'SUP',
}

export const COMP_TO_PLAYER_ROLE: Record<CompRole, PlayerRole> = {
  TOP: 'top',
  JGL: 'jungle',
  MID: 'mid',
  BOT: 'bot',
  SUP: 'support',
}

export const COMP_ROLES: readonly CompRole[] = ['TOP', 'JGL', 'MID', 'BOT', 'SUP']

/**
 * Swaps Blue and Red line-ups between games when a team selects the opposite side.
 */
export function swapTeamSides(pool: TeamPool): TeamPool {
  return {
    blue: playersFor(pool, 'red').map((p) => ({ ...p, champions: [...p.champions] })),
    red: playersFor(pool, 'blue').map((p) => ({ ...p, champions: [...p.champions] })),
  }
}

/**
 * Swaps two already-picked champions on the same side to reflect Flex Pick role swaps.
 * Preserves draft length, turn order, and lockout integrity.
 */
export function swapPickPositions(
  draft: Draft,
  side: Side,
  pickIndexA: number,
  pickIndexB: number,
): Draft {
  if (pickIndexA === pickIndexB) return draft

  const pickEntryIndices: number[] = []
  draft.entries.forEach((entry, idx) => {
    if (entry.side === side && entry.type === 'pick') {
      pickEntryIndices.push(idx)
    }
  })

  const entryIdxA = pickEntryIndices[pickIndexA]
  const entryIdxB = pickEntryIndices[pickIndexB]
  if (entryIdxA === undefined || entryIdxB === undefined) return draft

  const entryA = draft.entries[entryIdxA]
  const entryB = draft.entries[entryIdxB]
  if (!entryA || !entryB) return draft

  const nextEntries = draft.entries.map((entry, idx) => {
    if (idx === entryIdxA) return { ...entry, championId: entryB.championId }
    if (idx === entryIdxB) return { ...entry, championId: entryA.championId }
    return { ...entry }
  })

  return {
    steps: draft.steps.map((s) => ({ ...s })),
    entries: nextEntries,
    locked: new Set(draft.locked),
  }
}

/**
 * Adapts the 10-player TeamPool into entries for the Fearless Pool Depletion engine.
 */
export function toPlayerPoolEntries(
  pool: TeamPool,
  blueName: string,
  redName: string,
): PlayerPoolEntry[] {
  const entries: PlayerPoolEntry[] = []

  for (const side of ['blue', 'red'] as const) {
    const teamCode = side === 'blue' ? 'A' : 'B'
    const fallbackTeam = side === 'blue' ? blueName : redName
    for (const player of playersFor(pool, side)) {
      const compRole = PLAYER_TO_COMP_ROLE[player.role]
      entries.push({
        id: `${side}-${player.role}`,
        name: player.name.trim() || `${fallbackTeam} ${compRole}`,
        role: compRole,
        team: teamCode,
        pool: player.champions,
      })
    }
  }

  return entries
}

/**
 * Builds a lookup map telling which game and side locked each champion in the series.
 */
export function buildSeriesLockBadges(
  series: Series,
  blueName: string,
  redName: string,
): Map<string, FearlessLockInfo> {
  const locks: FearlessLockInfo[] = []

  series.games.forEach((game, index) => {
    const gameNumber = index + 1
    const picks = splitBySide(game.picks, PICK_SIDES)

    for (const id of picks.blue) {
      locks.push({
        championId: id,
        gameNumber,
        side: 'BLUE',
        action: 'PICK',
        teamLabel: blueName,
      })
    }
    for (const id of picks.red) {
      locks.push({
        championId: id,
        gameNumber,
        side: 'RED',
        action: 'PICK',
        teamLabel: redName,
      })
    }

    if (series.hardMode) {
      const bans = splitBySide(game.bans, BAN_SIDES)
      for (const id of bans.blue) {
        locks.push({
          championId: id,
          gameNumber,
          side: 'BLUE',
          action: 'BAN',
          teamLabel: blueName,
        })
      }
      for (const id of bans.red) {
        locks.push({
          championId: id,
          gameNumber,
          side: 'RED',
          action: 'BAN',
          teamLabel: redName,
        })
      }
    }
  })

  return buildLockBadgeMap(locks)
}

function interleaveBySides(
  blueIds: readonly string[],
  redIds: readonly string[],
  sides: readonly Side[],
): string[] {
  let blueCursor = 0
  let redCursor = 0
  const result: string[] = []

  for (const side of sides) {
    if (side === 'blue') {
      const id = blueIds[blueCursor]
      if (id !== undefined) result.push(id)
      blueCursor += 1
    } else {
      const id = redIds[redCursor]
      if (id !== undefined) result.push(id)
      redCursor += 1
    }
  }

  return result
}

export interface LoadedPresetState {
  title: string
  opponent: string
  series: Series
  pool: TeamPool
  blueName: string
  redName: string
  coachNotes: Record<number, string>
}

/**
 * Converts a ProSeriesPreset into live board state with DRAFT_ORDER-aligned games.
 */
export function loadProPreset(preset: ProSeriesPreset = DEMO_C9_BO5_PRESET): LoadedPresetState {
  const games: GameRecord[] = preset.recordedGames.map((g) => ({
    picks: interleaveBySides(g.bluePicks, g.redPicks, PICK_SIDES),
    bans: interleaveBySides(g.blueBans, g.redBans, BAN_SIDES),
  }))

  let pool = createPool()
  for (const p of preset.players) {
    const side: Side = p.team === preset.nextGameBlueTeam ? 'blue' : 'red'
    const role = COMP_TO_PLAYER_ROLE[p.role]
    pool = setPlayer(pool, side, role, {
      name: p.name,
      champions: [...p.pool],
    })
  }

  const coachNotes: Record<number, string> = {}
  for (const g of preset.recordedGames) {
    if (g.coachNote) {
      coachNotes[g.gameNumber] = g.coachNote
    }
  }

  const blueName = preset.nextGameBlueTeam === 'A' ? preset.teamAName : preset.teamBName
  const redName = preset.nextGameBlueTeam === 'A' ? preset.teamBName : preset.teamAName

  return {
    title: preset.title,
    opponent: preset.teamBName,
    series: {
      games,
      hardMode: preset.hardFearless,
    },
    pool,
    blueName,
    redName,
    coachNotes,
  }
}

/**
 * Returns the champion pool of the player who is currently scheduled to pick, if any.
 */
export function activePickPlayerPool(
  pool: TeamPool,
  draft: Draft,
  side: Side,
): { playerName: string; role: PlayerRole; champions: string[] } | null {
  const currentSidePicks = draft.entries.filter(
    (e) => e.side === side && e.type === 'pick',
  ).length
  if (currentSidePicks >= ROLES.length) return null

  const role = ROLES[currentSidePicks]
  if (!role) return null

  const player = playersFor(pool, side).find((p) => p.role === role)
  if (!player) return null

  return {
    playerName: player.name.trim() || role.toUpperCase(),
    role,
    champions: player.champions,
  }
}
