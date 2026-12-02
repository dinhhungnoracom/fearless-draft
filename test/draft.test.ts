import { describe, expect, it } from 'vitest'
import {
  DRAFT_ORDER,
  applyAction,
  availableChampions,
  createDraft,
  currentStep,
  draftComplete,
  seriesLockout,
  teamCounts,
  undo,
} from '../src/lib/draft'

const SIDE = (side: 'blue' | 'red', type: 'ban' | 'pick') => ({ side, type })

describe('DRAFT_ORDER', () => {
  it('is the 20-step competitive order', () => {
    expect(DRAFT_ORDER).toHaveLength(20)
    expect(DRAFT_ORDER.slice(0, 6)).toEqual([
      SIDE('blue', 'ban'),
      SIDE('red', 'ban'),
      SIDE('blue', 'ban'),
      SIDE('red', 'ban'),
      SIDE('blue', 'ban'),
      SIDE('red', 'ban'),
    ])
    expect(DRAFT_ORDER.slice(6, 12)).toEqual([
      SIDE('blue', 'pick'),
      SIDE('red', 'pick'),
      SIDE('red', 'pick'),
      SIDE('blue', 'pick'),
      SIDE('blue', 'pick'),
      SIDE('red', 'pick'),
    ])
    expect(DRAFT_ORDER.slice(12, 16)).toEqual([
      SIDE('red', 'ban'),
      SIDE('blue', 'ban'),
      SIDE('red', 'ban'),
      SIDE('blue', 'ban'),
    ])
    expect(DRAFT_ORDER.slice(16)).toEqual([
      SIDE('red', 'pick'),
      SIDE('blue', 'pick'),
      SIDE('blue', 'pick'),
      SIDE('red', 'pick'),
    ])
  })

  it('gives each side 5 bans and 5 picks', () => {
    for (const side of ['blue', 'red'] as const) {
      expect(DRAFT_ORDER.filter((s) => s.side === side && s.type === 'ban')).toHaveLength(5)
      expect(DRAFT_ORDER.filter((s) => s.side === side && s.type === 'pick')).toHaveLength(5)
    }
  })
})

describe('applying actions', () => {
  it('assigns champions to the side and type of the current step', () => {
    let draft = createDraft()
    draft = applyAction(draft, 'Aatrox')
    draft = applyAction(draft, 'Ahri')
    expect(draft.entries[0]).toEqual({ side: 'blue', type: 'ban', championId: 'Aatrox' })
    expect(draft.entries[1]).toEqual({ side: 'red', type: 'ban', championId: 'Ahri' })
    expect(currentStep(draft)).toEqual(SIDE('blue', 'ban'))
  })

  it('refuses a champion already used in this game', () => {
    let draft = createDraft()
    draft = applyAction(draft, 'Aatrox')
    expect(() => applyAction(draft, 'Aatrox')).toThrow(/already picked or banned/)
  })

  it('refuses a champion locked by an earlier game', () => {
    const draft = createDraft(['Aatrox'])
    expect(() => applyAction(draft, 'Aatrox')).toThrow(/locked by an earlier game/)
  })

  it('completes after 20 actions and then refuses more', () => {
    let draft = createDraft()
    const all = Array.from({ length: 20 }, (_, i) => `C${i}`)
    for (const id of all) draft = applyAction(draft, id)
    expect(draftComplete(draft)).toBe(true)
    expect(currentStep(draft)).toBeNull()
    expect(() => applyAction(draft, 'C99')).toThrow(/already complete/)
    expect(teamCounts(draft)).toEqual({
      blue: { picks: 5, bans: 5 },
      red: { picks: 5, bans: 5 },
    })
  })
})

describe('undo', () => {
  it('removes only the last entry and leaves the original untouched', () => {
    const first = applyAction(createDraft(), 'Aatrox')
    const second = applyAction(first, 'Ahri')
    const back = undo(second)
    expect(back.entries).toHaveLength(1)
    expect(back.entries[0].championId).toBe('Aatrox')
    expect(second.entries).toHaveLength(2)
    expect(undo(createDraft()).entries).toHaveLength(0)
  })
})

describe('availableChampions', () => {
  it('removes locked and already-used champions, keeping order', () => {
    const pool = ['Aatrox', 'Ahri', 'Akali', 'Alistar']
    const draft = applyAction(createDraft(['Aatrox']), 'Ahri')
    expect(availableChampions(draft, pool)).toEqual(['Akali', 'Alistar'])
  })
})

describe('seriesLockout', () => {
  const games = [
    { picks: ['Aatrox', 'Ahri'], bans: ['Akali'] },
    { picks: ['Alistar'], bans: ['Amumu'] },
  ]

  it('locks every pick from earlier games in fearless mode', () => {
    expect([...seriesLockout(games, false)].sort()).toEqual(['Aatrox', 'Ahri', 'Alistar'])
  })

  it('also locks bans in hard fearless mode', () => {
    expect([...seriesLockout(games, true)].sort()).toEqual([
      'Aatrox',
      'Ahri',
      'Akali',
      'Alistar',
      'Amumu',
    ])
  })
})
