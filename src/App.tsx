import { useMemo, useState } from 'react'
import champions from './data/champions.json'
import patch from './data/patch.json'
import {
  applyAction,
  createDraft,
  currentStep,
  draftComplete,
  teamCounts,
  undo,
  type Side,
} from './lib/draft'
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
const CDN = `https://ddragon.leagueoflegends.com/cdn/${patch.version}`

const SIDE_LABEL: Record<Side, string> = { blue: 'Blue side', red: 'Red side' }

function App() {
  const [draft, setDraft] = useState(() => createDraft())
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const step = currentStep(draft)
  const counts = teamCounts(draft)
  const used = useMemo(
    () => new Set(draft.entries.map((e) => e.championId)),
    [draft.entries],
  )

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

  function reset() {
    setDraft(createDraft())
    setError(null)
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="mark" aria-hidden="true" />
          <div>
            <h1>Fearless Draft</h1>
            <p className="sub">
              Game 1 · patch {patch.version} · {patch.count} champions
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
          <button type="button" className="btn" onClick={reset} disabled={!draft.entries.length}>
            Reset
          </button>
        </div>
      </header>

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
          <span>Draft complete — both teams are locked in.</span>
        )}
        {error && <span className="err">{error}</span>}
      </div>

      <div className="controls">
        <input
          className="search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search champion…"
          aria-label="Search champion"
        />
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
        <ul className={draftComplete(draft) ? 'grid is-done' : 'grid'}>
          {filtered.map((c) => {
            const isUsed = used.has(c.id)
            return (
              <li key={c.key}>
                <button
                  type="button"
                  className={isUsed ? 'card is-used' : 'card'}
                  onClick={() => pick(c.id)}
                  disabled={isUsed || !step}
                  title={c.title}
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
