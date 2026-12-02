import { DRAFT_ORDER } from './draft'
import { MAX_GAMES, type Series } from './series'

export type SummaryInput = {
  series: Series
  championName: (id: string) => string
  title?: string
}

const WIDTH = 1200
const HEIGHT = 630
const TITLE_X = 48
const TITLE_Y = 76
const SUBTITLE_Y = 108
const COLUMN_START_X = 48
const COLUMN_START_Y = 154
const COLUMN_GAP = 12
const MIN_COLUMN_WIDTH = 200
const MAX_COLUMN_WIDTH = 600
const HEADING_TO_LABEL = 30
const LABEL_GAP = 22
const BLOCK_GAP = 18
const SIDE_GAP = 34
const BLOCK_LABEL_SIZE = 13
const CHAMPION_SIZE = 14
const LINE_HEIGHT = 18
const DEFAULT_TITLE = 'Fearless Draft — series summary'
const FONT_FAMILY = 'Helvetica Neue, Arial, sans-serif'
const TITLE_FONT_SIZES = [40, 36, 32, 28] as const
const TITLE_MAX_WIDTH = WIDTH - TITLE_X * 2

/** Sides taken from the draft order, so a summary always matches the board. */
const PICK_SIDES = DRAFT_ORDER.filter((step) => step.type === 'pick').map((step) => step.side)
const BAN_SIDES = DRAFT_ORDER.filter((step) => step.type === 'ban').map((step) => step.side)

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function truncateChampionName(name: string): string {
  return name.length > 16 ? `${name.slice(0, 15)}…` : name
}

function measureTitleWidth(title: string, fontSize: number): number {
  if (typeof document !== 'undefined') {
    const context = document.createElement('canvas').getContext('2d')
    if (context) {
      context.font = `700 ${fontSize}px ${FONT_FAMILY}`
      return context.measureText(title).width
    }
  }

  return Array.from(title).length * fontSize
}

function fitTitle(title: string): { text: string, fontSize: number } {
  const fontSize = TITLE_FONT_SIZES.find((size) => measureTitleWidth(title, size) <= TITLE_MAX_WIDTH)
  if (fontSize !== undefined) return { text: title, fontSize }

  const characters = Array.from(title)
  let low = 0
  let high = characters.length
  while (low < high) {
    const middle = Math.ceil((low + high) / 2)
    const candidate = `${characters.slice(0, middle).join('')}…`
    if (measureTitleWidth(candidate, 28) <= TITLE_MAX_WIDTH) {
      low = middle
    } else {
      high = middle - 1
    }
  }

  return { text: `${characters.slice(0, low).join('')}…`, fontSize: 28 }
}

export function formatSummaryTitle(title: string, blueName: string, redName: string): string {
  const alreadyIncludesTeams = blueName && redName && title.includes(blueName) && title.includes(redName)
  return alreadyIncludesTeams ? title : `${title} (${blueName} vs ${redName})`
}

function championText(id: string, championName: (id: string) => string, prefix = ''): string {
  return escapeXml(`${prefix}${truncateChampionName(championName(id))}`)
}

export function splitBySide(ids: string[], sides: readonly ('blue' | 'red')[]): { blue: string[], red: string[] } {
  const blue: string[] = []
  const red: string[] = []

  ids.forEach((id, index) => {
    const side = sides[index] ?? (index % 2 === 0 ? 'blue' : 'red')
    if (side === 'blue') {
      blue.push(id)
    } else {
      red.push(id)
    }
  })

  return { blue, red }
}

function textElement(
  x: number,
  y: number,
  fill: string,
  fontSize: number,
  content: string,
  options: {
    fontWeight?: number
    letterSpacing?: number
    textAnchor?: 'middle'
  } = {},
): string {
  const attributes = [
    `x="${x}"`,
    `y="${y}"`,
    `fill="${fill}"`,
    `font-family="${FONT_FAMILY}"`,
    `font-size="${fontSize}"`,
  ]

  if (options.fontWeight !== undefined) attributes.push(`font-weight="${options.fontWeight}"`)
  if (options.letterSpacing !== undefined) attributes.push(`letter-spacing="${options.letterSpacing}"`)
  if (options.textAnchor !== undefined) attributes.push(`text-anchor="${options.textAnchor}"`)

  return `<text ${attributes.join(' ')}>${content}</text>`
}

function renderChampionLines(
  ids: string[],
  championName: (id: string) => string,
  x: number,
  startY: number,
  fill: string,
  prefix = '',
): string[] {
  return ids.map((id, index) =>
    textElement(x, startY + index * LINE_HEIGHT, fill, CHAMPION_SIZE, championText(id, championName, prefix)),
  )
}

/** How far the cursor drops for a block of `count` lines. */
function advance(count: number): number {
  return Math.max(0, count - 1) * LINE_HEIGHT
}

function pluralisedGames(count: number): string {
  return `${count} ${count === 1 ? 'game' : 'games'}`
}

function columnWidth(gameCount: number): number {
  const usable = WIDTH - COLUMN_START_X * 2
  const width = (usable - (Math.max(gameCount, 1) - 1) * COLUMN_GAP) / Math.max(gameCount, 1)
  return Math.min(MAX_COLUMN_WIDTH, Math.max(MIN_COLUMN_WIDTH, Math.floor(width)))
}

function renderSideBlock(
  out: string[],
  label: 'BLUE' | 'RED',
  picks: string[],
  bans: string[],
  championName: (id: string) => string,
  x: number,
  startY: number,
  pickFill: string,
): number {
  out.push(textElement(x, startY, '#8b95a3', BLOCK_LABEL_SIZE, label, { letterSpacing: 1 }))
  const picksTop = startY + LABEL_GAP
  out.push(...renderChampionLines(picks, championName, x, picksTop, pickFill))
  const bansTop = picksTop + advance(picks.length) + (picks.length && bans.length ? BLOCK_GAP : 0)
  out.push(...renderChampionLines(bans, championName, x, bansTop, pickFill, '✕ '))
  return bansTop + advance(bans.length) + SIDE_GAP
}

function renderGameColumn(
  gameIndex: number,
  game: Series['games'][number],
  championName: (id: string) => string,
  width: number,
): string[] {
  const x = COLUMN_START_X + gameIndex * (width + COLUMN_GAP)
  const picks = splitBySide(game.picks, PICK_SIDES)
  const bans = splitBySide(game.bans, BAN_SIDES)
  const out: string[] = [
    textElement(x, COLUMN_START_Y, '#f2f4f7', 20, `G${gameIndex + 1}`),
  ]

  const blueEnd = renderSideBlock(
    out, 'BLUE', picks.blue, bans.blue, championName, x, COLUMN_START_Y + HEADING_TO_LABEL, '#9ec7f0',
  )
  const dividerY = blueEnd - SIDE_GAP / 2
  out.push(
    `<line x1="${x}" y1="${dividerY}" x2="${x + width - 24}" y2="${dividerY}" stroke="#262a31" stroke-width="1"/>`,
  )
  renderSideBlock(out, 'RED', picks.red, bans.red, championName, x, blueEnd, '#f0a6b4')

  return out
}

export function buildSummarySvg(input: SummaryInput): string {
  const title = input.title ?? DEFAULT_TITLE
  const fittedTitle = fitTitle(title)
  const escapedTitle = escapeXml(title)
  const subtitle = `${pluralisedGames(input.series.games.length)} · Hard Fearless: ${input.series.hardMode ? 'on' : 'off'}`
  const width = columnWidth(input.series.games.length)
  const body = input.series.games.length === 0
    ? [
        textElement(WIDTH / 2, 320, '#8b95a3', 22, 'No games recorded yet', {
          textAnchor: 'middle',
        }),
      ]
    : input.series.games
        .slice(0, MAX_GAMES)
        .flatMap((game, index) => renderGameColumn(index, game, input.championName, width))

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img">`,
    `<title>${escapedTitle}</title>`,
    `<rect x="0" y="0" width="${WIDTH}" height="${HEIGHT}" fill="#0b0d10" stroke="#232a33" stroke-width="2"/>`,
    textElement(TITLE_X, TITLE_Y, '#f2f4f7', fittedTitle.fontSize, escapeXml(fittedTitle.text), { fontWeight: 700 }),
    textElement(TITLE_X, SUBTITLE_Y, '#8b95a3', 18, escapeXml(subtitle)),
    ...body,
    '</svg>',
  ].join('')
}
