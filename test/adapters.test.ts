import { describe, expect, it } from 'vitest'
import {
  buildSeriesLockBadges,
  loadProPreset,
  swapPickPositions,
  swapTeamSides,
  toPlayerPoolEntries,
} from '../src/lib/adapters'
import { applyAction, createDraft } from '../src/lib/draft'
import { createPool, playersFor, setPlayer } from '../src/lib/players'
import { encodeSeries, decodeSeries } from '../src/lib/share'

describe('adapters', () => {
  it('swaps blue and red player pools cleanly', () => {
    let pool = createPool()
    pool = setPlayer(pool, 'blue', 'mid', { name: 'Loki', champions: ['Azir', 'Orianna'] })
    pool = setPlayer(pool, 'red', 'mid', { name: 'APA', champions: ['Ziggs', 'Taliyah'] })

    const swapped = swapTeamSides(pool)
    expect(playersFor(swapped, 'blue').find((p) => p.role === 'mid')?.name).toBe('APA')
    expect(playersFor(swapped, 'red').find((p) => p.role === 'mid')?.name).toBe('Loki')
  })

  it('swaps two pick positions on the same side for flex picks', () => {
    let draft = createDraft()
    // 6 bans
    for (const id of ['B1', 'B2', 'B3', 'B4', 'B5', 'B6']) {
      draft = applyAction(draft, id)
    }
    // Picks: B1(Jayce), R1(Sejuani), R2(Varus), B2(Vi)
    draft = applyAction(draft, 'Jayce')
    draft = applyAction(draft, 'Sejuani')
    draft = applyAction(draft, 'Varus')
    draft = applyAction(draft, 'Vi')

    const swapped = swapPickPositions(draft, 'blue', 0, 1)
    const bluePicks = swapped.entries
      .filter((e) => e.side === 'blue' && e.type === 'pick')
      .map((e) => e.championId)

    expect(bluePicks).toEqual(['Vi', 'Jayce'])
  })

  it('loads C9 Bo5 demo preset with share-link compatible games and lock badges', () => {
    const loaded = loadProPreset()
    expect(loaded.series.games).toHaveLength(3)
    expect(loaded.blueName).toBe('Cloud9')
    expect(loaded.redName).toBe('Team Liquid')

    // Must round-trip through v1 share encoder
    const decoded = decodeSeries(encodeSeries(loaded.series))
    expect(decoded).not.toBeNull()
    expect(decoded?.games).toHaveLength(3)

    const badges = buildSeriesLockBadges(loaded.series, loaded.blueName, loaded.redName)
    expect(badges.get('KSante')?.gameNumber).toBe(1)
    expect(badges.get('KSante')?.side).toBe('BLUE')

    const poolEntries = toPlayerPoolEntries(loaded.pool, loaded.blueName, loaded.redName)
    expect(poolEntries).toHaveLength(10)
  })
})
