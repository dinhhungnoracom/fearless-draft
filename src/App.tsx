import { useEffect, useMemo, useRef, useState } from 'react'
import champions from './data/champions.json'
import patch from './data/patch.json'
import {
  applyAction,
  createDraft,
  currentStep,
  draftComplete,
  teamCounts,
  undo,
  type Draft,
  type Side,
} from './lib/draft'
import {
  MAX_GAMES,
  createSeries,
  gameNumber,
  recordGame,
  remainingChampions,
  seriesLockedChampions,
  startGame,
  type Series,
} from './lib/series'
import {
  ROLES,
  createPool,
  isOffPool,
  parseChampionList,
  playersFor,
  roleForPick,
  setPlayer,
  type TeamPool,
} from './lib/players'
import { decodeSeries, encodeSeries, shareUrl } from './lib/share'
import { buildSummarySvg } from './lib/summary'
import './App.css'

export type Champion = {
  id: string
  key: number
  name: string
  tags: string[]
  title: string
}

const CHAMPIONS = champions as Champion[]
const BY_ID = new Map(CHAMPIONS.map((c) => [c.id, c]))
const ALL_IDS = CHAMPIONS.map((c) => c.id)
const CDN = `https://ddragon.leagueoflegends.com/cdn/${patch.version}`

const SIDE_LABEL: Record<Side, string> = { blue: 'Blue side', red: 'Red side' }

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

type Session = { series: Series; draft: Draft; notice: string | null }

function initialSession(): Session {
  const loaded = decodeSeries(window.location.hash)
  if (!loaded) {
    return { series: createSeries(), draft: createDraft(), notice: null }
  }
  const count = loaded.games.length
  return {
    series: loaded,
    draft: startGame(loaded),
    notice: count
      ? `Loaded a shared series with ${count} game${count > 1 ? 's' : ''}.`
      : 'Loaded a shared series.',
  }
}

function App() {
  const [session] = useState<Session>(initialSession)
  const [series, setSeries] = useState<Series>(session.series)
  const [draft, setDraft] = useState<Draft>(session.draft)
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pool, setPool] = useState<TeamPool>(() => createPool())
  const [notice, setNotice] = useState<string | null>(session.notice)
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const typing =
        target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement
      if (event.key === '/' && !typing) {
        event.preventDefault()
        searchRef.current?.focus()
        return
      }
      if (event.key === 'Escape' && document.activeElement === searchRef.current) {
        setQuery('')
        searchRef.current?.blur()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    const onHash = () => {
      const loaded = decodeSeries(window.location.hash)
      if (!loaded) return
      const count = loaded.games.length
      setSeries(loaded)
      setDraft(startGame(loaded))
      setError(null)
      setNotice(
        count
          ? `Loaded a shared series with ${count} game${count > 1 ? 's' : ''}.`
          : 'Loaded a shared series.',
      )
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const step = currentStep(draft)
  const counts = teamCounts(draft)
  const locked = useMemo(() => seriesLockedChampions(series), [series])
  const used = useMemo(
    () => new Set(draft.entries.map((e) => e.championId)),
    [draft.entries],
  )
  const usedList = useMemo(() => [...used], [used])
  const available = remainingChampions(series, ALL_IDS, usedList).length
  const finished = draftComplete(draft)
  const currentGame = gameNumber(series)
  const inProgress = draft.entries.length > 0

  const warnings = useMemo(() => {
    const out: string[] = []
    for (const side of ['blue', 'red'] as const) {
      const picks = draft.entries
        .filter((e) => e.side === side && e.type === 'pick')
        .map((e) => e.championId)
      picks.forEach((championId, index) => {
        const role = roleForPick(index)
        if (!isOffPool(pool, side, role, championId)) return
        const player = playersFor(pool, side)[ROLES.indexOf(role)]
        const championName = BY_ID.get(championId)?.name ?? championId
        out.push(
          `${championName} is outside ${player.name || `the ${role}'s`} pool`,
        )
      })
    }
    return out
  }, [draft.entries, pool])

  function summarySvg() {
    return buildSummarySvg({ series, championName: (id) => BY_ID.get(id)?.name ?? id })
  }

  async function exportPng() {
    const svg = summarySvg()
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
    const image = new Image()
    try {
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve()
        image.onerror = () => reject(new Error('Could not rasterise the summary.'))
        image.src = url
      })
      const canvas = document.createElement('canvas')
      canvas.width = 1200
      canvas.height = 630
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Canvas is unavailable in this browser.')
      context.drawImage(image, 0, 0)
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/png'),
      )
      if (!blob) throw new Error('The PNG could not be encoded.')
      downloadBlob(blob, `fearless-draft-${series.games.length}games.png`)
      setNotice('PNG exported — series summary is in your downloads.')
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      URL.revokeObjectURL(url)
    }
  }

  function exportSvg() {
    downloadBlob(
      new Blob([summarySvg()], { type: 'image/svg+xml' }),
      `fearless-draft-${series.games.length}games.svg`,
    )
    setNotice('SVG exported — open it in any browser or design tool.')
  }

  function copyLink() {
    const url = shareUrl(series, window.location.href)
    window.location.hash = encodeSeries(series)
    const done = () => setNotice('Link copied — it restores every game played so far.')
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).then(done, () =>
        setNotice('Copy blocked — the link is in the address bar.'),
      )
    } else {
      setNotice('The link is in the address bar.')
    }
  }

  const tags = useMemo(() => {
    const c = new Map<string, number>()
    for (const ch of CHAMPIONS) for (const t of ch.tags) c.set(t, (c.get(t) ?? 0) + 1)
    return [...c.entries()].sort((a, b) => b[1] - a[1])
  }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return CHAMPIONS.filter((c) => {
      if (tag && !c.tags.includes(tag)) return false
      if (!q) return true
      return c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q)
    })
  }, [query, tag])

  function pick(championId: string) {
    if (!step) return
    if (locked.has(championId)) {
      setError(`${BY_ID.get(championId)?.name ?? championId} was picked in an earlier game.`)
      return
    }
    if (used.has(championId)) {
      setError(`${BY_ID.get(championId)?.name ?? championId} is already used in this game.`)
      return
    }
    // Compute eagerly: a throwing updater would crash the render instead of
    // being caught here, because React calls updaters during the next render.
    try {
      setDraft(applyAction(draft, championId))
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  function back() {
    setDraft(undo(draft))
    setError(null)
  }

  function nextGame() {
    try {
      const next = recordGame(series, draft)
      setSeries(next)
      setDraft(startGame(next))
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  function setHardMode(hardMode: boolean) {
    const next = { ...series, hardMode }
    setSeries(next)
    setDraft(startGame(next))
    setError(null)
  }

  function resetSeries() {
    const next = createSeries()
    setSeries(next)
    setDraft(startGame(next))
    setError(null)
    setNotice(null)
    window.history.replaceState(null, '', window.location.pathname)
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="mark" aria-hidden="true" />
          <div>
            <h1>Fearless Draft</h1>
            <p className="sub">
              Game {currentGame} of {MAX_GAMES} · patch {patch.version} ·{' '}
              {series.games.length
                ? `${locked.size} locked from ${series.games.length} game${series.games.length > 1 ? 's' : ''}`
                : 'nothing locked yet'}
            </p>
          </div>
        </div>
        <div className="actions">
          <span className="progress">
            {draft.entries.length}/{draft.steps.length}
          </span>
          <button type="button" className="btn" onClick={back} disabled={!draft.entries.length}>
            Undo
          </button>
          <button
            type="button"
            className={finished ? 'btn btn-primary' : 'btn'}
            onClick={nextGame}
            disabled={!finished}
          >
            {finished ? `Start game ${currentGame + 1}` : 'Next game'}
          </button>
        </div>
      </header>

      <div className="series">
        {series.games.map((g, i) => (
          <span key={i} className="game-pill is-done" title={`${g.picks.length} picks · ${g.bans.length} bans`}>
            G{i + 1} ✓
          </span>
        ))}
        <span className={finished ? 'game-pill is-done' : 'game-pill is-now'}>
          G{currentGame}
          {finished ? ' ✓' : ' now'}
        </span>
        <label className={inProgress ? 'toggle is-locked' : 'toggle'}>
          <input
            type="checkbox"
            checked={series.hardMode}
            disabled={inProgress}
            onChange={(e) => setHardMode(e.target.checked)}
          />
          <span>Hard Fearless</span>
        </label>
        <span className="pool-count">
          <strong>{available}</strong> champions draftable
        </span>
        <span className="series-links">
          <button type="button" className="link" onClick={copyLink}>
            Copy link
          </button>
          <span className="dot" aria-hidden="true">
            ·
          </span>
          <button
            type="button"
            className="link"
            onClick={exportPng}
            disabled={series.games.length === 0}
          >
            Export PNG
          </button>
          <span className="dot" aria-hidden="true">
            ·
          </span>
          <button
            type="button"
            className="link"
            onClick={exportSvg}
            disabled={series.games.length === 0}
          >
            SVG
          </button>
          <span className="dot" aria-hidden="true">
            ·
          </span>
          <button type="button" className="link" onClick={resetSeries}>
            Reset series
          </button>
        </span>
      </div>

      <section className="board" aria-label="Draft board">
        {(['blue', 'red'] as const).map((side) => (
          <div key={side} className={`team team-${side}`}>
            <div className="team-head">
              <span className="team-name">{SIDE_LABEL[side]}</span>
              <span className="team-count">
                {counts[side].picks}/5 picks · {counts[side].bans}/5 bans
              </span>
            </div>
            <div className="slots">
              {Array.from({ length: 5 }, (_, i) => {
                const entry = draft.entries.filter(
                  (e) => e.side === side && e.type === 'pick',
                )[i]
                return (
                  <div key={i} className={entry ? 'slot is-filled' : 'slot'}>
                    {entry ? (
                      <>
                        <img src={`${CDN}/img/champion/${entry.championId}.png`} alt="" />
                        <span>{BY_ID.get(entry.championId)?.name ?? entry.championId}</span>
                      </>
                    ) : (
                      <span className="slot-empty">{i + 1}</span>
                    )}
                  </div>
                )
              })}
            </div>
            <div className="bans">
              {Array.from({ length: 5 }, (_, i) => {
                const entry = draft.entries.filter(
                  (e) => e.side === side && e.type === 'ban',
                )[i]
                return (
                  <div key={i} className={entry ? 'ban is-filled' : 'ban'} title={entry?.championId}>
                    {entry ? (
                      <img src={`${CDN}/img/champion/${entry.championId}.png`} alt="" />
                    ) : (
                      <span>{i + 1}</span>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </section>

      <div className={step ? `turn turn-${step.side}` : 'turn turn-done'}>
        {step ? (
          <>
            <strong>{SIDE_LABEL[step.side]}</strong>
            <span>
              {step.type === 'ban' ? 'ban' : 'pick'} · step {draft.entries.length + 1} of{' '}
              {draft.steps.length}
            </span>
          </>
        ) : (
          <span>Game {currentGame} complete — start game {currentGame + 1} to continue the series.</span>
        )}
        {error && <span className="err">{error}</span>}
      </div>

      {(warnings.length > 0 || notice) && (
        <div className="notes">
          {warnings.map((w) => (
            <span key={w} className="warn">⚠ {w}</span>
          ))}
          {notice && <span className="notice">{notice}</span>}
        </div>
      )}

      <details className="players">
        <summary>
          Line-ups · 10 players <span className="hint">pick order: top → support</span>
        </summary>
        <div className="pool-grid">
          {(['blue', 'red'] as const).map((side) => (
            <div key={side} className="pool-side">
              <h3 className={`pool-title pool-title-${side}`}>{SIDE_LABEL[side]}</h3>
              {playersFor(pool, side).map((p) => (
                <div className="player-row" key={p.role}>
                  <span className="role">{p.role}</span>
                  <input
                    value={p.name}
                    placeholder="player"
                    onChange={(e) =>
                      setPool(setPlayer(pool, side, p.role, { name: e.target.value }))
                    }
                  />
                  <input
                    className="pool-input"
                    value={p.champions.join(', ')}
                    placeholder="champions they play"
                    onChange={(e) =>
                      setPool(
                        setPlayer(pool, side, p.role, {
                          champions: parseChampionList(e.target.value),
                        }),
                      )
                    }
                  />
                </div>
              ))}
            </div>
          ))}
        </div>
      </details>

      <div className="controls">
        <div className="search-wrap">
          <input
            ref={searchRef}
            className="search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search champion…"
            aria-label="Search champion"
            aria-keyshortcuts="/"
          />
          <kbd className="kbd" aria-hidden="true">
            /
          </kbd>
        </div>
        <div className="tags" role="group" aria-label="Filter by class">
          <button
            type="button"
            className={tag === null ? 'chip is-on' : 'chip'}
            onClick={() => setTag(null)}
          >
            All
          </button>
          {tags.map(([name, n]) => (
            <button
              key={name}
              type="button"
              className={tag === name ? 'chip is-on' : 'chip'}
              onClick={() => setTag(tag === name ? null : name)}
            >
              {name}
              <span className="chip-n">{n}</span>
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="empty">No champion matches “{query}”.</p>
      ) : (
        <ul className="grid">
          {filtered.map((c) => {
            const isUsed = used.has(c.id)
            const isLocked = locked.has(c.id)
            return (
              <li key={c.key}>
                <button
                  type="button"
                  className={
                    isLocked ? 'card is-locked' : isUsed ? 'card is-used' : 'card'
                  }
                  onClick={() => pick(c.id)}
                  disabled={isUsed || isLocked || !step}
                  title={
                    isLocked
                      ? 'Picked in an earlier game of this series'
                      : isUsed
                        ? 'Already used in this game'
                        : c.title
                  }
                >
                  <img
                    src={`${CDN}/img/champion/${c.id}.png`}
                    alt=""
                    width={120}
                    height={120}
                    loading="lazy"
                    decoding="async"
                  />
                  <span className="name">{c.name}</span>
                  {isLocked && <span className="lock">locked</span>}
                </button>
              </li>
            )
          })}
        </ul>
      )}

      <footer className="foot">
        Champion data and art from Riot Data Dragon. Not affiliated with Riot Games or Cloud9.
      </footer>
    </div>
  )
}

export default App
