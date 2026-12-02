import { describe, expect, it, vi } from 'vitest'
import { buildSummarySvg, formatSummaryTitle } from '../src/lib/summary'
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

function stubTitleMeasurement(characterWidthRatio: number): void {
  vi.stubGlobal('document', {
    createElement: () => ({
      getContext: () => {
        let font = ''
        return {
          set font(value: string) {
            font = value
          },
          measureText(text: string) {
            const fontSize = Number(font.match(/(\d+)px/)?.[1] ?? 40)
            return { width: Array.from(text).length * fontSize * characterWidthRatio }
          },
        }
      },
    }),
  })
}

function renderedTitle(svg: string): { fontSize: number, text: string } {
  const heading = svg.match(/<text x="48" y="76"[^>]*font-size="(\d+)"[^>]*>(.*?)<\/text>/)
  if (!heading) throw new Error('Summary heading is missing')
  return { fontSize: Number(heading[1]), text: heading[2] }
}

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

  it('fits an 80-character rendered title within the canvas margins', () => {
    const title = 'A'.repeat(80)
    const averageCharacterWidth = 1579 / title.length / 40
    stubTitleMeasurement(averageCharacterWidth)

    try {
      const svg = buildSummarySvg({ series: makeSeries(0), championName: names, title })
      const heading = renderedTitle(svg)

      expect(svg).toContain(`<title>${title}</title>`)
      expect(heading.fontSize).toBe(28)
      expect(averageCharacterWidth * Array.from(heading.text).length * heading.fontSize).toBeLessThanOrEqual(1104)
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it.each([
    [50, 40],
    [58, 36],
    [65, 32],
    [75, 28],
  ])('uses the %s-character title at %spx when it fits', (characterCount, fontSize) => {
    stubTitleMeasurement(0.5)

    try {
      const title = 'A'.repeat(characterCount)
      const heading = renderedTitle(buildSummarySvg({ series: makeSeries(0), championName: names, title }))

      expect(heading.fontSize).toBe(fontSize)
      expect(heading.text).toBe(title)
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('truncates long titles by Unicode code point and escapes the rendered text', () => {
    stubTitleMeasurement(1)

    try {
      const title = 'C9 & <FlyQuest> 😀 ' + 'A'.repeat(100)
      const svg = buildSummarySvg({ series: makeSeries(0), championName: names, title })
      const heading = renderedTitle(svg)

      expect(heading.fontSize).toBe(28)
      expect(heading.text).toContain('&amp; &lt;FlyQuest&gt; 😀')
      expect(heading.text).toMatch(/…$/)
      expect(Array.from(heading.text).filter((character) => character === '😀')).toHaveLength(1)
      expect(svg).toContain('<title>C9 &amp; &lt;FlyQuest&gt; 😀 ' + 'A'.repeat(100) + '</title>')
      expect(Array.from(heading.text.replace(/&amp;|&lt;|&gt;/g, 'x')).length * heading.fontSize).toBeLessThanOrEqual(1104)
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('uses a conservative width estimate when canvas measurement is unavailable', () => {
    vi.stubGlobal('document', undefined)

    try {
      const title = 'A'.repeat(100)
      const heading = renderedTitle(buildSummarySvg({ series: makeSeries(0), championName: names, title }))

      expect(heading.fontSize).toBe(28)
      expect(heading.text).toMatch(/…$/)
      expect(Array.from(heading.text).length * heading.fontSize).toBeLessThanOrEqual(1104)
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('adds team names only when the series title does not already contain both', () => {
    expect(formatSummaryTitle('C9 vs FlyQuest — playoffs', 'C9', 'FlyQuest')).toBe('C9 vs FlyQuest — playoffs')
    expect(formatSummaryTitle('Playoffs Game 1', 'C9', 'FlyQuest')).toBe('Playoffs Game 1 (C9 vs FlyQuest)')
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
