import { describe, expect, it } from 'vitest'
import { applyAction, createDraft } from '../src/lib/draft'
import {
  MAX_GAMES,
  createSeries,
  gameNumber,
  recordGame,
  remainingChampions,
  seriesLockedChampions,
  startGame,
} from '../src/lib/series'

function playGame(picks: string[], bans: string[]) {
  // entries alternate: 6 bans, 6 picks, 4 bans, 4 picks — order is fixed by DRAFT_ORDER
  let draft = createDraft()
  const order: string[] = []
  // bans in draft order: b r b r b r, then picks b r r b b r, bans r b r b, picks r b b r
  const banSlots = [bans[0], bans[1], bans[2], bans[3], bans[4], bans[5], bans[8], bans[9], bans[6], bans[7]]
  const pickSlots = [picks[0], picks[1], picks[2], picks[3], picks[4], picks[5], picks[8], picks[9], picks[6], picks[7]]
  // interleave: 6 bans, 6 picks, 4 bans, 4 picks
  order.push(...banSlots.slice(0, 6), ...pickSlots.slice(0, 6), ...banSlots.slice(6), ...pickSlots.slice(6))
  for (const id of order) draft = applyAction(draft, id)
  return draft
}

const G1_PICKS = ['Jinx', 'Orianna', 'Vi', 'KaiSa', 'Thresh', 'Leona', 'Ahri', 'Zed', 'Shen', 'Lulu']
const G1_BANS = ['Aatrox', 'Akali', 'Alistar', 'Ambessa', 'Amumu', 'Anivia', 'Annie', 'Ashe', 'Azir', 'Bard']

describe('recordGame', () => {
  it('splits a finished draft into picks and bans', () => {
    const series = recordGame(createSeries(), playGame(G1_PICKS, G1_BANS))
    expect(series.games).toHaveLength(1)
    expect(series.games[0].picks).toHaveLength(10)
    expect(series.games[0].bans).toHaveLength(10)
    expect(series.games[0].picks).toContain('Jinx')
    expect(series.games[0].bans).toContain('Aatrox')
  })

  it('refuses an unfinished draft', () => {
    const half = applyAction(createDraft(), 'Aatrox')
    expect(() => recordGame(createSeries(), half)).toThrow(/before all 20/)
  })

  it('refuses a sixth game', () => {
    let series = createSeries()
    for (let i = 0; i < MAX_GAMES; i++) {
      series = recordGame(series, playGame(G1_PICKS, G1_BANS))
    }
    expect(series.games).toHaveLength(MAX_GAMES)
    expect(() => recordGame(series, playGame(G1_PICKS, G1_BANS))).toThrow(/at most 5/)
  })
})

describe('lockout across the series', () => {
  it('locks only picks in fearless mode', () => {
    const series = recordGame(createSeries(false), playGame(G1_PICKS, G1_BANS))
    const locked = seriesLockedChampions(series)
    expect(locked.has('Jinx')).toBe(true)
    expect(locked.has('Ahri')).toBe(true)
    expect(locked.has('Aatrox')).toBe(false)
    expect(locked.size).toBe(10)
  })

  it('locks picks and bans in hard fearless mode', () => {
    const series = recordGame(createSeries(true), playGame(G1_PICKS, G1_BANS))
    const locked = seriesLockedChampions(series)
    expect(locked.has('Aatrox')).toBe(true)
    expect(locked.size).toBe(20)
  })

  it('accumulates over several games', () => {
    let series = createSeries(false)
    series = recordGame(series, playGame(G1_PICKS, G1_BANS))
    const g2Picks = ['Caitlyn', 'Darius', 'Diana', 'Ekko', 'Fiora', 'Fizz', 'Galio', 'Garen', 'Gnar', 'Gragas']
    const g2Bans = ['Graves', 'Gwen', 'Hecarim', 'Heimerdinger', 'Hwei', 'Illaoi', 'Irelia', 'Ivern', 'Janna', 'Jarvan']
    series = recordGame(series, playGame(g2Picks, g2Bans))
    const locked = seriesLockedChampions(series)
    expect(locked.size).toBe(20)
    expect(gameNumber(series)).toBe(3)
  })
})

describe('startGame and remainingChampions', () => {
  it('starts the next game with the lockout already applied', () => {
    const series = recordGame(createSeries(false), playGame(G1_PICKS, G1_BANS))
    const draft = startGame(series)
    expect(draft.locked.has('Jinx')).toBe(true)
    expect(draft.entries).toHaveLength(0)
    expect(() => applyAction(draft, 'Jinx')).toThrow(/locked by an earlier game/)
  })

  it('counts the pool left for the current game', () => {
    const all = [...G1_PICKS, ...G1_BANS, 'Nami', 'Nasus']
    const series = recordGame(createSeries(false), playGame(G1_PICKS, G1_BANS))
    const remaining = remainingChampions(series, all)
    // fearless keeps bans available, so only the 10 picks are removed
    expect(remaining).toHaveLength(12)
    for (const pick of G1_PICKS) expect(remaining).not.toContain(pick)
    expect(remaining).toContain('Aatrox')
    expect(remaining).toEqual(expect.arrayContaining(['Nami', 'Nasus']))
    expect(remainingChampions(series, all, ['Nami'])).not.toContain('Nami')
  })
})
