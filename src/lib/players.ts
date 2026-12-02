export const ROLES = ['top', 'jungle', 'mid', 'bot', 'support'] as const

export type Role = (typeof ROLES)[number]

export type Player = {
  name: string
  role: Role
  champions: string[]
}

export type TeamPool = {
  blue: Player[]
  red: Player[]
}

export type Side = keyof TeamPool

function emptyPlayer(role: Role): Player {
  return { name: '', role, champions: [] }
}

export function createPool(): TeamPool {
  return {
    blue: ROLES.map(emptyPlayer),
    red: ROLES.map(emptyPlayer),
  }
}

export function playersFor(pool: TeamPool, side: Side): Player[] {
  return ROLES.map(
    (role) => pool[side].find((player) => player.role === role) ?? emptyPlayer(role),
  )
}

export function setPlayer(
  pool: TeamPool,
  side: Side,
  role: Role,
  patch: Partial<Pick<Player, 'name' | 'champions'>>,
): TeamPool {
  const players = playersFor(pool, side).map((player) =>
    player.role === role ? { ...player, ...patch } : player,
  )
  return { ...pool, [side]: players }
}

/**
 * True only when the player listed champions and this one is not among them.
 * An empty list means "no preference" and never warns.
 */
export function isOffPool(
  pool: TeamPool,
  side: Side,
  role: Role,
  championId: string,
): boolean {
  const player = playersFor(pool, side).find((p) => p.role === role)
  if (!player || player.champions.length === 0) return false
  return !player.champions.includes(championId)
}

export function poolChampionIds(pool: TeamPool, side: Side): string[] {
  const seen = new Set<string>()
  for (const player of playersFor(pool, side)) {
    for (const id of player.champions) seen.add(id)
  }
  return [...seen]
}

/** The role a side's n-th pick belongs to (0-based). */
export function roleForPick(pickIndex: number): Role {
  return ROLES[Math.min(pickIndex, ROLES.length - 1)]
}

export function parseChampionList(value: string): string[] {
  return value
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
}
