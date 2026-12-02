import { MAX_GAMES, type Series } from './series'

const PREFIX = 'v1.'

export function encodeSeries(series: Series): string {
  const payload = JSON.stringify({
    h: series.hardMode ? 1 : 0,
    g: series.games.map((game) => [game.picks, game.bans]),
  })
  const utf8Binary = encodeURIComponent(payload).replace(
    /%([0-9A-F]{2})/g,
    (_, hex: string) => String.fromCharCode(Number.parseInt(hex, 16)),
  )
  const base64Url = btoa(utf8Binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')

  return `${PREFIX}${base64Url}`
}

export function decodeSeries(fragment: string): Series | null {
  try {
    if (typeof fragment !== 'string') return null

    const hashIndex = fragment.indexOf('#')
    const value = hashIndex >= 0 ? fragment.slice(hashIndex + 1) : fragment
    if (!value.startsWith(PREFIX)) return null

    const base64Url = value.slice(PREFIX.length)
    if (!/^[A-Za-z0-9_-]*$/.test(base64Url) || base64Url.length % 4 === 1) {
      return null
    }

    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
    const paddedBase64 = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
    const binary = atob(paddedBase64)
    const canonicalBase64Url = btoa(binary)
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '')
    if (canonicalBase64Url !== base64Url) return null

    const encodedJson = Array.from(binary, (character) =>
      `%${character.charCodeAt(0).toString(16).padStart(2, '0')}`,
    ).join('')
    const parsed: unknown = JSON.parse(decodeURIComponent(encodedJson))
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null

    const payload = parsed as { h?: unknown; g?: unknown }
    if ((payload.h !== 0 && payload.h !== 1) || !Array.isArray(payload.g)) return null
    if (payload.g.length > MAX_GAMES) return null

    const games: Series['games'] = []
    for (const game of payload.g) {
      if (!Array.isArray(game) || game.length !== 2) return null
      const [picks, bans] = game
      if (!isTenStrings(picks) || !isTenStrings(bans)) return null
      games.push({ picks, bans })
    }

    return { hardMode: payload.h === 1, games }
  } catch {
    return null
  }
}

export function shareUrl(series: Series, baseUrl: string): string {
  const cleanBaseUrl = baseUrl.split(/[?#]/, 1)[0]
  return `${cleanBaseUrl}#${encodeSeries(series)}`
}

function isTenStrings(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length === 10 &&
    value.every((item) => typeof item === 'string')
  )
}