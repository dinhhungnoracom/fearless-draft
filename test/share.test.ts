import { describe, expect, it } from 'vitest'
import { decodeSeries, encodeSeries, shareUrl } from '../src/lib/share'
import { MAX_GAMES, type Series } from '../src/lib/series'

function makeSeries(gameCount: number, hardMode = false): Series {
  return {
    hardMode,
    games: Array.from({ length: gameCount }, (_, gameIndex) => ({
      picks: Array.from({ length: 10 }, (_, index) => `挑选-${gameIndex}-${index}`),
      bans: Array.from({ length: 10 }, (_, index) => `ban-${gameIndex}-${index}`),
    })),
  }
}

describe('share series encoding', () => {
  it('round-trips an empty series', () => {
    const series = makeSeries(0)
    expect(decodeSeries(encodeSeries(series))).toEqual(series)
  })

  it('round-trips one game', () => {
    const series = makeSeries(1)
    expect(decodeSeries(encodeSeries(series))).toEqual(series)
  })

  it('round-trips five games', () => {
    const series = makeSeries(MAX_GAMES)
    expect(decodeSeries(encodeSeries(series))).toEqual(series)
  })

  it('preserves both hard-mode values across zero to five games', () => {
    for (const hardMode of [false, true]) {
      for (let gameCount = 0; gameCount <= MAX_GAMES; gameCount++) {
        const series = makeSeries(gameCount, hardMode)
        expect(decodeSeries(encodeSeries(series))).toEqual(series)
      }
    }
  })

  it('uses the compact v1 payload and accepts hash fragments and full URLs', () => {
    const series = makeSeries(1, true)
    const encoded = encodeSeries(series)
    const expectedPayload = JSON.stringify({
      h: 1,
      g: series.games.map((game) => [game.picks, game.bans]),
    })
    const expectedBinary = encodeURIComponent(expectedPayload).replace(
      /%([0-9A-F]{2})/g,
      (_, hex: string) => String.fromCharCode(Number.parseInt(hex, 16)),
    )
    const expectedBase64Url = btoa(expectedBinary)
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '')

    expect(encoded).toBe(`v1.${expectedBase64Url}`)
    expect(decodeSeries(`#${encoded}`)).toEqual(series)
    expect(decodeSeries(`https://example.test/series?old=1#${encoded}`)).toEqual(series)
  })

  it('strips an existing query string or fragment from the share URL base', () => {
    const series = makeSeries(0)
    const encoded = encodeSeries(series)
    expect(shareUrl(series, 'https://example.test/series?old=1')).toBe(
      `https://example.test/series#${encoded}`,
    )
    expect(shareUrl(series, 'https://example.test/series#')).toBe(
      `https://example.test/series#${encoded}`,
    )
  })

  it('rejects a bad prefix', () => {
    expect(decodeSeries('v2.eyJoIjowLCJnIjpbXX0')).toBeNull()
  })

  it('rejects corrupt base64url data', () => {
    expect(decodeSeries('v1.a')).toBeNull()
    expect(decodeSeries('v1.***')).toBeNull()
  })

  it('rejects more than MAX_GAMES games', () => {
    const series = makeSeries(MAX_GAMES + 1)
    expect(decodeSeries(encodeSeries(series))).toBeNull()
  })

  it('rejects malformed JSON and invalid game shapes', () => {
    const malformedJson = `v1.${btoa('{')}`
    const invalidGame = `v1.${btoa(JSON.stringify({ h: 0, g: [[[], []]] }))}`
    expect(decodeSeries(malformedJson)).toBeNull()
    expect(decodeSeries(invalidGame)).toBeNull()
  })
})