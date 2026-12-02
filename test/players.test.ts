import { describe, expect, it } from 'vitest'
import {
  ROLES,
  createPool,
  isOffPool,
  parseChampionList,
  playersFor,
  poolChampionIds,
  roleForPick,
  setPlayer,
} from '../src/lib/players'

describe('createPool', () => {
  it('creates five empty players per side in role order', () => {
    const pool = createPool()
    expect(playersFor(pool, 'blue').map((p) => p.role)).toEqual([...ROLES])
    expect(playersFor(pool, 'red')).toHaveLength(5)
    expect(playersFor(pool, 'blue').every((p) => p.name === '')).toBe(true)
  })
})

describe('setPlayer', () => {
  it('updates one player without touching the others', () => {
    const pool = createPool()
    const next = setPlayer(pool, 'blue', 'mid', { name: 'Faker' })
    expect(playersFor(next, 'blue').find((p) => p.role === 'mid')?.name).toBe('Faker')
    expect(playersFor(next, 'blue').find((p) => p.role === 'top')?.name).toBe('')
    expect(playersFor(pool, 'blue').find((p) => p.role === 'mid')?.name).toBe('')
  })

  it('keeps existing fields when patching only one', () => {
    let pool = setPlayer(createPool(), 'red', 'bot', { name: 'Ruler', champions: ['Jinx'] })
    pool = setPlayer(pool, 'red', 'bot', { name: 'Gumayusi' })
    const bot = playersFor(pool, 'red').find((p) => p.role === 'bot')
    expect(bot).toEqual({ name: 'Gumayusi', role: 'bot', champions: ['Jinx'] })
  })
})

describe('isOffPool', () => {
  it('never warns when the player has no list', () => {
    const pool = setPlayer(createPool(), 'blue', 'top', { name: 'Kiin' })
    expect(isOffPool(pool, 'blue', 'top', 'Aatrox')).toBe(false)
  })

  it('warns only for champions outside a non-empty list', () => {
    const pool = setPlayer(createPool(), 'blue', 'top', { champions: ['Aatrox', 'Jinx'] })
    expect(isOffPool(pool, 'blue', 'top', 'Aatrox')).toBe(false)
    expect(isOffPool(pool, 'blue', 'top', 'Ahri')).toBe(true)
  })

  it('does not leak between sides', () => {
    const pool = setPlayer(createPool(), 'blue', 'mid', { champions: ['Ahri'] })
    expect(isOffPool(pool, 'red', 'mid', 'Zed')).toBe(false)
  })
})

describe('poolChampionIds', () => {
  it('dedupes across the five players of one side', () => {
    let pool = setPlayer(createPool(), 'blue', 'top', { champions: ['Jinx', 'Ahri'] })
    pool = setPlayer(pool, 'blue', 'mid', { champions: ['Ahri', 'Zed'] })
    expect(poolChampionIds(pool, 'blue').sort()).toEqual(['Ahri', 'Jinx', 'Zed'])
  })
})

describe('roleForPick', () => {
  it('maps pick order to roles and clamps at support', () => {
    expect(roleForPick(0)).toBe('top')
    expect(roleForPick(2)).toBe('mid')
    expect(roleForPick(4)).toBe('support')
    expect(roleForPick(9)).toBe('support')
  })
})

describe('parseChampionList', () => {
  it('trims, drops empties and keeps order', () => {
    expect(parseChampionList(' Jinx, Ahri ,,Zed ')).toEqual(['Jinx', 'Ahri', 'Zed'])
    expect(parseChampionList('')).toEqual([])
  })
})
