import { useEffect, useMemo, useRef, useState, type ChangeEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import champions from './data/champions.json'
import patch from './data/patch.json'
import {
  COMP_ROLES,
  activePickPlayerPool,
  buildSeriesLockBadges,
  loadProPreset,
  swapPickPositions,
  swapTeamSides,
  toPlayerPoolEntries,
  type SavedDraftSession,
} from './lib/adapters'
import {
  analyzeTeamComp,
  isFlexChampion,
  matchesRoleFilter,
  type Role as CompRole,
} from './lib/comp'
import { analyzePoolDepletion, getPinchTargets } from './lib/depletion'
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
  ROLES,
  createPool,
  isOffPool,
  parseChampionList,
  playersFor,
  roleForPick,
  setPlayer,
  type TeamPool,
} from './lib/players'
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
import { decodeSeries, encodeSeries, shareUrl } from './lib/share'
import { buildSummarySvg, formatSummaryTitle } from './lib/summary'
import {
  createSeriesId,
  deleteSeries,
  exportWorkspaceJson,
  forkSeriesAtGame,
  importWorkspaceJson,
  loadWorkspace,
  saveWorkspace,
  upsertSeries,
  type WorkspaceSeries,
} from './lib/workspace'
import './App.css'
import './enhancements.css'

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
const SCRIM_SECONDS = 30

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
  const [pool, setPool] = useState<TeamPool>(() => createPool())
  const [blueName, setBlueName] = useState('Blue side')
  const [redName, setRedName] = useState('Red side')
  const [seriesTitle, setSeriesTitle] = useState('Untitled Fearless Series')
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>(() => createSeriesId())
  const [coachNotes, setCoachNotes] = useState<Record<number, string>>({})
  const [workspaceItems, setWorkspaceItems] = useState<WorkspaceSeries<SavedDraftSession>[]>(() =>
    loadWorkspace<SavedDraftSession>(),
  )

  const [query, setQuery] = useState('')
  const [tag, setTag] = useState<string | null>(null)
  const [roleFilter, setRoleFilter] = useState<CompRole | 'ALL'>('ALL')
  const [onlyActivePool, setOnlyActivePool] = useState(false)
  const [hideLocked, setHideLocked] = useState(false)

  const [swapSelection, setSwapSelection] = useState<{ side: Side; index: number } | null>(null)
  const [scrimMode, setScrimMode] = useState(false)
  const [timerRunning, setTimerRunning] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState(SCRIM_SECONDS)

  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(session.notice)
  const searchRef = useRef<HTMLInputElement>(null)
  const importInputRef = useRef<HTMLInputElement>(null)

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

  const sideNames: Record<Side, string> = useMemo(
    () => ({ blue: blueName || 'Blue side', red: redName || 'Red side' }),
    [blueName, redName],
  )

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
      setSwapSelection(null)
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

  useEffect(() => {
    if (!scrimMode || !timerRunning || !step) return
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [scrimMode, timerRunning, step])

  const lockBadges = useMemo(
    () => buildSeriesLockBadges(series, sideNames.blue, sideNames.red),
    [series, sideNames],
  )

  const unavailableIds = useMemo(() => {
    const combined = new Set<string>(locked)
    for (const id of used) combined.add(id)
    return combined
  }, [locked, used])

  const depletionStatuses = useMemo(() => {
    const entries = toPlayerPoolEntries(pool, sideNames.blue, sideNames.red)
    return analyzePoolDepletion(entries, unavailableIds)
  }, [pool, sideNames, unavailableIds])

  const pinchTargets = useMemo(() => getPinchTargets(depletionStatuses), [depletionStatuses])
  const hasAnyListedPool = useMemo(
    () => depletionStatuses.some((s) => s.totalPool > 0),
    [depletionStatuses],
  )

  const compBySide = useMemo(() => {
    const bluePicks = draft.entries
      .filter((e) => e.side === 'blue' && e.type === 'pick')
      .map((e) => e.championId)
    const redPicks = draft.entries
      .filter((e) => e.side === 'red' && e.type === 'pick')
      .map((e) => e.championId)
    return {
      blue: analyzeTeamComp(bluePicks),
      red: analyzeTeamComp(redPicks),
    }
  }, [draft.entries])

  const activePlayerInfo = useMemo(() => {
    if (!step || step.type !== 'pick') return null
    return activePickPlayerPool(pool, draft, step.side)
  }, [pool, draft, step])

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
          `${championName} is outside ${player?.name || `${sideNames[side]} ${role}`}'s pool`,
        )
      })
    }
    return out
  }, [draft.entries, pool, sideNames])

  function summarySvg() {
    return buildSummarySvg({
      series,
      championName: (id) => BY_ID.get(id)?.name ?? id,
      title: formatSummaryTitle(seriesTitle, sideNames.blue, sideNames.red),
    })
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
    const poolSet =
      onlyActivePool && activePlayerInfo && activePlayerInfo.champions.length > 0
        ? new Set(activePlayerInfo.champions)
        : null

    return CHAMPIONS.filter((c) => {
      if (hideLocked && locked.has(c.id)) return false
      if (!matchesRoleFilter(c.id, roleFilter)) return false
      if (tag && !c.tags.includes(tag)) return false
      if (poolSet && !poolSet.has(c.id)) return false
      if (!q) return true
      return c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q)
    })
  }, [query, tag, roleFilter, onlyActivePool, activePlayerInfo, hideLocked, locked])

  function pick(championId: string) {
    if (!step) return
    if (locked.has(championId)) {
      setError(`${BY_ID.get(championId)?.name ?? championId} was locked in an earlier game.`)
      return
    }
    if (used.has(championId)) {
      setError(`${BY_ID.get(championId)?.name ?? championId} is already used in this game.`)
      return
    }
    try {
      setDraft(applyAction(draft, championId))
      setSwapSelection(null)
      setSecondsLeft(SCRIM_SECONDS)
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  function handleSearchKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Enter' || !step || !query.trim()) return
    const firstOpen = filtered.find((c) => !locked.has(c.id) && !used.has(c.id))
    if (!firstOpen) return
    event.preventDefault()
    pick(firstOpen.id)
    setQuery('')
  }

  function back() {
    setDraft(undo(draft))
    setSwapSelection(null)
    setSecondsLeft(SCRIM_SECONDS)
    setError(null)
  }

  function nextGame() {
    try {
      const next = recordGame(series, draft)
      setSeries(next)
      setDraft(startGame(next))
      setSwapSelection(null)
      setSecondsLeft(SCRIM_SECONDS)
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  function setHardMode(hardMode: boolean) {
    const next = { ...series, hardMode }
    setSeries(next)
    setDraft(startGame(next))
    setSwapSelection(null)
    setError(null)
  }

  function handleSwapSides() {
    setPool((prev) => swapTeamSides(prev))
    setBlueName(redName)
    setRedName(blueName)
    setSwapSelection(null)
    setNotice(`Swapped sides: ${redName} is now Blue, ${blueName} is now Red.`)
  }

  function handleSlotClick(side: Side, index: number, hasEntry: boolean) {
    if (!hasEntry) return
    if (!swapSelection) {
      setSwapSelection({ side, index })
      return
    }
    if (swapSelection.side === side && swapSelection.index === index) {
      setSwapSelection(null)
      return
    }
    if (swapSelection.side === side) {
      setDraft((prev) => swapPickPositions(prev, side, swapSelection.index, index))
      setSwapSelection(null)
      setNotice(`Swapped ${sideNames[side]} flex pick roles.`)
      return
    }
    setSwapSelection({ side, index })
  }

  function handleLoadDemoPreset() {
    const preset = loadProPreset()
    setSeries(preset.series)
    setDraft(startGame(preset.series))
    setPool(preset.pool)
    setBlueName(preset.blueName)
    setRedName(preset.redName)
    setSeriesTitle(preset.title)
    setCoachNotes(preset.coachNotes)
    setActiveWorkspaceId(createSeriesId('demo'))
    setSwapSelection(null)
    setSecondsLeft(SCRIM_SECONDS)
    setError(null)
    setNotice(
      'Loaded C9 vs TL Bo5 (Game 4 ready) — 30 champions locked, Pinch Radar active on TL Bot.',
    )
  }

  function handleSaveToWorkspace() {
    const entry: WorkspaceSeries<SavedDraftSession> = {
      id: activeWorkspaceId,
      title: seriesTitle.trim() || 'Untitled Fearless Series',
      opponent: redName.trim() || 'Opponent',
      updatedAt: new Date().toISOString(),
      coachNotes,
      data: {
        series,
        pool,
        blueName,
        redName,
      },
    }
    const nextList = upsertSeries(workspaceItems, entry)
    setWorkspaceItems(nextList)
    saveWorkspace(nextList)
    setNotice(`Saved "${entry.title}" to browser workspace.`)
  }

  function handleOpenWorkspaceSeries(item: WorkspaceSeries<SavedDraftSession>) {
    setActiveWorkspaceId(item.id)
    setSeriesTitle(item.title)
    setSeries(item.data.series)
    setDraft(startGame(item.data.series))
    setPool(item.data.pool)
    setBlueName(item.data.blueName)
    setRedName(item.data.redName)
    setCoachNotes(item.coachNotes)
    setSwapSelection(null)
    setError(null)
    setNotice(`Opened "${item.title}" (${item.data.series.games.length} recorded games).`)
  }

  function handleDeleteWorkspaceSeries(id: string) {
    const nextList = deleteSeries(workspaceItems, id)
    setWorkspaceItems(nextList)
    saveWorkspace(nextList)
    setNotice('Removed series from workspace.')
  }

  function handleForkAtGame(upToGame: number) {
    const source: WorkspaceSeries<SavedDraftSession> = {
      id: activeWorkspaceId,
      title: seriesTitle.trim() || 'Fearless Series',
      opponent: redName.trim() || 'Opponent',
      updatedAt: new Date().toISOString(),
      coachNotes,
      data: { series, pool, blueName, redName },
    }
    const branch = forkSeriesAtGame(
      source,
      upToGame,
      `What-If after G${upToGame}`,
      (data, count) => ({
        ...data,
        series: {
          ...data.series,
          games: data.series.games.slice(0, count),
        },
      }),
    )
    const nextList = upsertSeries(workspaceItems, branch)
    setWorkspaceItems(nextList)
    saveWorkspace(nextList)
    handleOpenWorkspaceSeries(branch)
    setNotice(`Branched scenario after Game ${upToGame} — draft alternate Game ${upToGame + 1}!`)
  }

  function handleExportWorkspace() {
    const json = exportWorkspaceJson(workspaceItems)
    downloadBlob(
      new Blob([json], { type: 'application/json' }),
      `fearless-workspace-${workspaceItems.length}series.json`,
    )
    setNotice('Exported workspace JSON backup.')
  }

  function handleImportWorkspaceFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    file
      .text()
      .then((text) => {
        const imported = importWorkspaceJson<SavedDraftSession>(text)
        setWorkspaceItems(imported)
        saveWorkspace(imported)
        setNotice(`Imported ${imported.length} series into workspace.`)
      })
      .catch((e) => {
        setError(e instanceof Error ? e.message : 'Failed to import workspace JSON.')
      })
      .finally(() => {
        event.target.value = ''
      })
  }

  function toggleScrimMode() {
    const next = !scrimMode
    setScrimMode(next)
    setSecondsLeft(SCRIM_SECONDS)
    setTimerRunning(next)
  }

  function resetSeries() {
    const next = createSeries()
    setSeries(next)
    setDraft(startGame(next))
    setBlueName('Blue side')
    setRedName('Red side')
    setSeriesTitle('Untitled Fearless Series')
    setActiveWorkspaceId(createSeriesId())
    setCoachNotes({})
    setSwapSelection(null)
    setSecondsLeft(SCRIM_SECONDS)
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
          <button type="button" className="btn btn-demo" onClick={handleLoadDemoPreset}>
            Load C9 Bo5 Demo
          </button>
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

      <div className="pro-bar" aria-label="Coaching controls">
        <div className="pro-bar-group">
          <input
            className="series-title-input"
            value={seriesTitle}
            onChange={(e) => setSeriesTitle(e.target.value)}
            aria-label="Series title"
            placeholder="Series title (e.g. Scrim vs TL)"
          />
          <button type="button" className="btn btn-sm" onClick={handleSwapSides}>
            ⇄ Swap Sides
          </button>
          <button type="button" className="btn btn-sm" onClick={handleSaveToWorkspace}>
            Save Series
          </button>
        </div>

        <div className="pro-bar-group">
          <button type="button" className="btn btn-sm" onClick={toggleScrimMode}>
            {scrimMode ? 'Mode: Live Scrim (30s)' : 'Mode: Prep'}
          </button>
          {scrimMode && (
            <span className={secondsLeft <= 10 ? 'timer-pill is-urgent' : 'timer-pill'}>
              ⏱ {String(secondsLeft).padStart(2, '0')}s
              <button
                type="button"
                className="fork-mini"
                onClick={() => setTimerRunning((r) => !r)}
              >
                {timerRunning ? 'Pause' : 'Resume'}
              </button>
              <button
                type="button"
                className="fork-mini"
                onClick={() => setSecondsLeft(SCRIM_SECONDS)}
              >
                Reset
              </button>
            </span>
          )}
        </div>
      </div>

      <div className="series">
        {series.games.map((g, i) => (
          <span key={i} className="game-pill-wrap">
            <span
              className="game-pill is-done"
              title={`${g.picks.length} picks · ${g.bans.length} bans`}
            >
              G{i + 1} ✓
            </span>
            <button
              type="button"
              className="fork-mini"
              title={`Create What-If branch starting after Game ${i + 1}`}
              onClick={() => handleForkAtGame(i + 1)}
            >
              Fork
            </button>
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
        {(['blue', 'red'] as const).map((side) => {
          const comp = compBySide[side]
          const activeTags = (Object.entries(comp.tagCounts) as [string, number][]).filter(
            ([, count]) => count > 0,
          )
          return (
            <div key={side} className={`team team-${side}`}>
              <div className="team-head">
                <input
                  className="team-name-input"
                  value={side === 'blue' ? blueName : redName}
                  onChange={(e) =>
                    side === 'blue' ? setBlueName(e.target.value) : setRedName(e.target.value)
                  }
                  aria-label={`${side} team name`}
                />
                <span className="team-count">
                  {counts[side].picks}/5 picks · {counts[side].bans}/5 bans
                </span>
              </div>
              <div className="slots">
                {Array.from({ length: 5 }, (_, i) => {
                  const entry = draft.entries.filter(
                    (e) => e.side === side && e.type === 'pick',
                  )[i]
                  const isSelected =
                    swapSelection?.side === side && swapSelection?.index === i
                  const slotClass = entry
                    ? isSelected
                      ? 'slot is-filled is-swap-selected'
                      : 'slot is-filled'
                    : 'slot'
                  const roleLabel = COMP_ROLES[i] ?? ''

                  return (
                    <div
                      key={i}
                      className={slotClass}
                      onClick={() => handleSlotClick(side, i, Boolean(entry))}
                      title={
                        entry
                          ? 'Click two picks on the same side to swap flex roles'
                          : `Pick ${i + 1} (${roleLabel})`
                      }
                    >
                      {entry ? (
                        <>
                          <img src={`${CDN}/img/champion/${entry.championId}.png`} alt="" />
                          <span>{BY_ID.get(entry.championId)?.name ?? entry.championId}</span>
                          <span className="slot-role-tag">{roleLabel}</span>
                        </>
                      ) : (
                        <span className="slot-empty">
                          {i + 1} · {roleLabel}
                        </span>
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
                    <div
                      key={i}
                      className={entry ? 'ban is-filled' : 'ban'}
                      title={entry ? BY_ID.get(entry.championId)?.name ?? entry.championId : undefined}
                    >
                      {entry ? (
                        <img src={`${CDN}/img/champion/${entry.championId}.png`} alt="" />
                      ) : (
                        <span>{i + 1}</span>
                      )}
                    </div>
                  )
                })}
              </div>

              <div className="comp-strip" aria-label={`${sideNames[side]} composition analysis`}>
                <div className="comp-dmg-row">
                  <span>AD {comp.adPercent}%</span>
                  <div className="comp-dmg-bar" aria-hidden="true">
                    <div className="comp-dmg-ad" style={{ width: `${comp.adPercent}%` }} />
                    <div className="comp-dmg-ap" style={{ width: `${comp.apPercent}%` }} />
                  </div>
                  <span>AP {comp.apPercent}%</span>
                </div>
                {activeTags.length > 0 && (
                  <div className="comp-tags">
                    {activeTags.map(([tagName, n]) => (
                      <span key={tagName} className="comp-tag">
                        {tagName} ×{n}
                      </span>
                    ))}
                  </div>
                )}
                {comp.warnings.map((w) => (
                  <span key={w} className="comp-warn">
                    ⚠ {w}
                  </span>
                ))}
              </div>
            </div>
          )
        })}
      </section>

      <div className="swap-hint">
        Tip: Click any 2 picked champions on the same team to swap their lane assignment (Flex Pick).
      </div>

      <div className={step ? `turn turn-${step.side}` : 'turn turn-done'}>
        {step ? (
          <>
            <strong>{sideNames[step.side]}</strong>
            <span>
              {step.type === 'ban' ? 'ban' : 'pick'} · step {draft.entries.length + 1} of{' '}
              {draft.steps.length}
            </span>
          </>
        ) : (
          <span>
            Game {currentGame} complete — start game {currentGame + 1} to continue the series.
          </span>
        )}
        {error && <span className="err">{error}</span>}
      </div>

      {(warnings.length > 0 || notice) && (
        <div className="notes">
          {warnings.map((w) => (
            <span key={w} className="warn">
              ⚠ {w}
            </span>
          ))}
          {notice && <span className="notice">{notice}</span>}
        </div>
      )}

      <section className="radar-panel" aria-label="Fearless pool depletion radar">
        <div className="radar-head">
          <h2 className="radar-title">Fearless Pool Pinch Radar</h2>
          <span className="radar-sub">
            {hasAnyListedPool
              ? `${pinchTargets.length} player(s) under pool pressure · ${unavailableIds.size} unavailable champs`
              : 'Add player pools below or click "Load C9 Bo5 Demo" to see live Fearless pinch alerts.'}
          </span>
        </div>
        {pinchTargets.length > 0 && (
          <div className="radar-grid">
            {pinchTargets.map((target) => (
              <div
                key={target.playerId}
                className={`radar-card is-${target.riskLevel}`}
              >
                <div className="radar-card-top">
                  <span>
                    {target.name} ({target.role})
                  </span>
                  <span className="radar-badge">
                    {target.availablePool.length}/{target.totalPool} left
                  </span>
                </div>
                <div className="radar-left">
                  {target.availablePool.length > 0
                    ? `Open: ${target.availablePool.map((id) => BY_ID.get(id)?.name ?? id).join(', ')}`
                    : '0 comfort picks remaining — fully pinched!'}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <details className="workspace-box">
        <summary>
          Coach Workspace, Notes &amp; What-If Scenarios ({workspaceItems.length} saved)
        </summary>
        <div className="workspace-inner">
          <div>
            <strong>Game {currentGame} Coach Notes</strong>
            <textarea
              className="coach-note-area"
              value={coachNotes[currentGame] ?? ''}
              onChange={(e) =>
                setCoachNotes((prev) => ({ ...prev, [currentGame]: e.target.value }))
              }
              placeholder="Write win conditions, target bans, or side-selection thoughts for this game..."
            />
            {Object.entries(coachNotes)
              .filter(([g, text]) => Number(g) < currentGame && text.trim().length > 0)
              .sort(([a], [b]) => Number(a) - Number(b))
              .map(([g, text]) => (
                <div key={g} className="prev-notes">
                  <strong>G{g}:</strong> {text}
                </div>
              ))}
          </div>

          <div>
            <div className="pro-bar-group">
              <strong>Saved Series ({workspaceItems.length})</strong>
              <button type="button" className="btn btn-sm" onClick={handleSaveToWorkspace}>
                Save Current
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={handleExportWorkspace}
                disabled={workspaceItems.length === 0}
              >
                Export JSON
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => importInputRef.current?.click()}
              >
                Import JSON
              </button>
              <input
                ref={importInputRef}
                type="file"
                accept=".json,application/json"
                hidden
                onChange={handleImportWorkspaceFile}
              />
            </div>

            {workspaceItems.length === 0 ? (
              <p className="radar-sub">
                No saved series yet. Click “Save Series” or “Fork” any recorded game to compare draft lines.
              </p>
            ) : (
              <ul className="workspace-list">
                {workspaceItems.map((item) => (
                  <li
                    key={item.id}
                    className={
                      item.id === activeWorkspaceId
                        ? 'workspace-item is-active'
                        : 'workspace-item'
                    }
                  >
                    <div>
                      <strong>{item.title}</strong>
                      <div className="radar-sub">
                        {item.data.series.games.length}G · {item.data.blueName} vs{' '}
                        {item.data.redName}
                        {item.branchedFromGame ? ` · Forked from G${item.branchedFromGame}` : ''}
                      </div>
                    </div>
                    <div className="pro-bar-group">
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => handleOpenWorkspaceSeries(item)}
                      >
                        Open
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => handleDeleteWorkspaceSeries(item.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </details>

      <details className="players">
        <summary>
          Line-ups · 10 players <span className="hint">pick order: top → support</span>
        </summary>
        <div className="pool-grid">
          {(['blue', 'red'] as const).map((side) => (
            <div key={side} className="pool-side">
              <h3 className={`pool-title pool-title-${side}`}>{sideNames[side]}</h3>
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
                    placeholder="champions they play (comma-separated)"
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
            onKeyDown={handleSearchKeyDown}
            placeholder="Search champion… (Enter to quick-lock)"
            aria-label="Search champion"
            aria-keyshortcuts="/"
          />
          <kbd className="kbd" aria-hidden="true">
            /
          </kbd>
        </div>

        <div className="filter-row-pro" role="group" aria-label="Role and pool filters">
          <button
            type="button"
            className={roleFilter === 'ALL' ? 'chip is-on' : 'chip'}
            onClick={() => setRoleFilter('ALL')}
          >
            All Roles
          </button>
          {COMP_ROLES.map((r) => (
            <button
              key={r}
              type="button"
              className={roleFilter === r ? 'chip is-on' : 'chip'}
              onClick={() => setRoleFilter(roleFilter === r ? 'ALL' : r)}
            >
              {r}
            </button>
          ))}
          <label className="filter-toggle">
            <input
              type="checkbox"
              checked={onlyActivePool}
              disabled={!activePlayerInfo || activePlayerInfo.champions.length === 0}
              onChange={(e) => setOnlyActivePool(e.target.checked)}
            />
            <span>
              {activePlayerInfo ? `${activePlayerInfo.playerName}'s Pool` : 'Active Player Pool'}
            </span>
          </label>
          <label className="filter-toggle">
            <input
              type="checkbox"
              checked={hideLocked}
              onChange={(e) => setHideLocked(e.target.checked)}
            />
            <span>Hide Locked</span>
          </label>
        </div>

        <div className="tags" role="group" aria-label="Filter by class">
          <button
            type="button"
            className={tag === null ? 'chip is-on' : 'chip'}
            onClick={() => setTag(null)}
          >
            All Classes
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
        <p className="empty">No champion matches your current filters.</p>
      ) : (
        <ul className="grid">
          {filtered.map((c) => {
            const isUsed = used.has(c.id)
            const isLocked = locked.has(c.id)
            const lockInfo = lockBadges.get(c.id)
            const isFlex = isFlexChampion(c.id)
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
                    lockInfo
                      ? `Locked in Game ${lockInfo.gameNumber} (${lockInfo.side} ${lockInfo.action})`
                      : isLocked
                        ? 'Locked in an earlier game of this series'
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
                  {lockInfo && (
                    <span
                      className={`badge-lock-game ${lockInfo.side === 'BLUE' ? 'is-blue' : 'is-red'}`}
                    >
                      G{lockInfo.gameNumber} {lockInfo.action === 'BAN' ? 'BAN' : lockInfo.side === 'BLUE' ? 'B' : 'R'}
                    </span>
                  )}
                  {!isLocked && isFlex && <span className="badge-flex">FLEX</span>}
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
