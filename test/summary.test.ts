import { describe, expect, it } from 'vitest'
import { buildSummarySvg } from '../src/lib/summary'
import type { Series } from '../src/lib/series'

function makeSeries(gameCount: number, hardMode = false): Series {
  return {
    hardMode,
    games: Array.from({ length: gameCount }, (_, gameIndex) => ({
      picks: Array.from({ length: 10 }, (_, i) => `pick-${gameIndex}-${i}`),
      bans: Array.from({ length: 10 }, (_, i) => `ban-${gameIndex}-${i}`),
    })),
  }
}

const names = (id: string) => id

describe('buildSummarySvg', () => {
  it('draws the empty state and no game columns for a fresh series', () => {
    const svg = buildSummarySvg({ series: makeSeries(0), championName: names })
    expect(svg).toContain('No games recorded yet')
    expect(svg).not.toContain('>G1<')
    expect(svg).not.toContain('>BLUE<')
  })

  it('reports the game count and hard-mode state', () => {
    const soft = buildSummarySvg({ series: makeSeries(2, false), championName: names })
    expect(soft).toContain('2 games · Hard Fearless: off')
    const hard = buildSummarySvg({ series: makeSeries(2, true), championName: names })
    expect(hard).toContain('2 games · Hard Fearless: on')
    const single = buildSummarySvg({ series: makeSeries(1), championName: names })
    expect(single).toContain('1 game · Hard Fearless: off')
  })

  it('renders every champion exactly once for a two-game series', () => {
    const series = makeSeries(2)
    const svg = buildSummarySvg({ series, championName: names })
    for (const game of series.games) {
      for (const id of game.picks) {
        const hits = svg.split(`>${id}<`).length - 1
        expect(hits, `${id} should appear once`).toBe(1)
      }
      for (const id of game.bans) {
        const hits = svg.split(`>✕ ${id}<`).length - 1
        expect(hits, `ban ${id} should appear once`).toBe(1)
      }
    }
    expect(svg).toContain('>G1<')
    expect(svg).toContain('>G2<')
  })

  it('splits picks by the real draft order, not by alternating index', () => {
    // draft order: blue, red, red, blue, blue, red, red, blue, blue, red
    const picks = ['b1', 'r1', 'r2', 'b2', 'b3', 'r3', 'r4', 'b4', 'b5', 'r5']
    const svg = buildSummarySvg({
      series: { hardMode: false, games: [{ picks, bans: [] as string[] }] },
      championName: names,
    })
    const blueBlockStart = svg.indexOf('>BLUE<')
    const redBlockStart = svg.indexOf('>RED<')
    expect(blueBlockStart).toBeGreaterThan(-1)
    expect(redBlockStart).toBeGreaterThan(blueBlockStart)
    for (const id of ['b1', 'b2', 'b3', 'b4', 'b5']) {
      const at = svg.indexOf(`>${id}<`)
      expect(at, `${id} under BLUE`).toBeGreaterThan(blueBlockStart)
      expect(at, `${id} above RED`).toBeLessThan(redBlockStart)
    }
    for (const id of ['r1', 'r2', 'r3', 'r4', 'r5']) {
      expect(svg.indexOf(`>${id}<`), `${id} under RED`).toBeGreaterThan(redBlockStart)
    }
  })

  it('keeps every champion line inside the 630px canvas', () => {
    const svg = buildSummarySvg({ series: makeSeries(5, true), championName: names })
    const ys = [...svg.matchAll(/<text[^>]* y="(\d+)"[^>]*>/g)].map((m) => Number(m[1]))
    expect(ys.length).toBeGreaterThan(40)
    expect(Math.max(...ys)).toBeLessThanOrEqual(620)
  })

  it('prefixes ban lines with a cross', () => {
    const svg = buildSummarySvg({ series: makeSeries(1), championName: names })
    expect(svg).toContain('>✕ ban-0-0<')
  })

  it('escapes XML special characters', () => {
    const svg = buildSummarySvg({
      series: {
        hardMode: false,
        games: [{ picks: ['x', 'y', 'z', 'w', 'v', 'u', 't', 's', 'r', 'q'], bans: [] as string[] }],
      },
      championName: (id) => (id === 'x' ? 'A&B<">\'' : id),
    })
    expect(svg).toContain('>A&amp;B&lt;&quot;&gt;&apos;<')
    expect(svg).not.toContain('A&B<"')
  })

  it('truncates long champion names to fifteen characters plus an ellipsis', () => {
    const long = 'A'.repeat(20)
    const svg = buildSummarySvg({
      series: {
        hardMode: false,
        games: [{ picks: ['x', 'y', 'z', 'w', 'v', 'u', 't', 's', 'r', 'q'], bans: [] as string[] }],
      },
      championName: (id) => (id === 'x' ? long : id),
    })
    expect(svg).toContain(`>${'A'.repeat(15)}…<`)
    expect(svg).not.toContain(long)
  })

  it('caps the columns at five games', () => {
    const svg = buildSummarySvg({ series: makeSeries(6), championName: names })
    expect(svg).toContain('>G5<')
    expect(svg).not.toContain('>G6<')
    expect(svg).toContain('6 games · Hard Fearless: off')
  })

  it('uses the given title in both the document title and the heading', () => {
    const svg = buildSummarySvg({
      series: makeSeries(1),
      championName: names,
      title: 'Worlds 2026 — Final',
    })
    expect(svg).toContain('<title>Worlds 2026 — Final</title>')
    expect(svg).toContain('>Worlds 2026 — Final<')
  })

  it('is a complete svg document and deterministic', () => {
    const input = { series: makeSeries(3, true), championName: names }
    const a = buildSummarySvg(input)
    const b = buildSummarySvg(input)
    expect(a).toBe(b)
    expect(a.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true)
    expect(a.endsWith('</svg>')).toBe(true)
    expect(a).toContain('width="1200" height="630"')
    expect(a).toContain('role="img"')
  })
})
