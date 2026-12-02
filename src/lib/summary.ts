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
const COLUMN_WIDTH = 220
const COLUMN_GAP = 12
const BLOCK_LABEL_SIZE = 13
const CHAMPION_SIZE = 14
const LINE_HEIGHT = 20
const DEFAULT_TITLE = 'Fearless Draft — series summary'
const FONT_FAMILY = 'Helvetica Neue, Arial, sans-serif'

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

function championText(id: string, championName: (id: string) => string, prefix = ''): string {
  return escapeXml(`${prefix}${truncateChampionName(championName(id))}`)
}

function splitBySide(ids: string[]): { blue: string[], red: string[] } {
  const blue: string[] = []
  const red: string[] = []

  ids.forEach((id, index) => {
    if (index % 2 === 0) {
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

function pluralisedGames(count: number): string {
  return `${count} ${count === 1 ? 'game' : 'games'}`
}

function renderGameColumn(
  gameNumber: number,
  game: Series['games'][number],
  championName: (id: string) => string,
): string[] {
  const x = COLUMN_START_X + (gameNumber - 1) * (COLUMN_WIDTH + COLUMN_GAP)
  const picks = splitBySide(game.picks)
  const bans = splitBySide(game.bans)
  const redBlockY = COLUMN_START_Y + 258

  return [
    textElement(x, COLUMN_START_Y, '#f2f4f7', 20, `G${gameNumber}`),
    textElement(x, COLUMN_START_Y + 34, '#8b95a3', BLOCK_LABEL_SIZE, 'BLUE', { letterSpacing: 1 }),
    ...renderChampionLines(picks.blue, championName, x, COLUMN_START_Y + 60, '#9ec7f0'),
    ...renderChampionLines(bans.blue, championName, x, COLUMN_START_Y + 60 + picks.blue.length * LINE_HEIGHT, '#9ec7f0', '✕ '),
    `<line x1="${x}" y1="${redBlockY - 16}" x2="${x + COLUMN_WIDTH - 32}" y2="${redBlockY - 16}" stroke="#262a31" stroke-width="1"/>`,
    textElement(x, redBlockY, '#8b95a3', BLOCK_LABEL_SIZE, 'RED', { letterSpacing: 1 }),
    ...renderChampionLines(picks.red, championName, x, redBlockY + 26, '#f0a6b4'),
    ...renderChampionLines(bans.red, championName, x, redBlockY + 26 + picks.red.length * LINE_HEIGHT, '#f0a6b4', '✕ '),
  ]
}

export function buildSummarySvg(input: SummaryInput): string {
  const title = input.title ?? DEFAULT_TITLE
  const escapedTitle = escapeXml(title)
  const subtitle = `${pluralisedGames(input.series.games.length)} · Hard Fearless: ${input.series.hardMode ? 'on' : 'off'}`
  const body = input.series.games.length === 0
    ? [
        textElement(600, 320, '#8b95a3', 22, 'No games recorded yet', {
          textAnchor: 'middle',
        }),
      ]
    : input.series.games
        .slice(0, MAX_GAMES)
        .flatMap((game, index) => renderGameColumn(index + 1, game, input.championName))

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img">`,
    `<title>${escapedTitle}</title>`,
    `<rect x="0" y="0" width="${WIDTH}" height="${HEIGHT}" fill="#0b0d10" stroke="#232a33" stroke-width="2"/>`,
    textElement(TITLE_X, TITLE_Y, '#f2f4f7', 40, escapedTitle, { fontWeight: 700 }),
    textElement(TITLE_X, SUBTITLE_Y, '#8b95a3', 18, escapeXml(subtitle)),
    ...body,
    '</svg>',
  ].join('')
}
