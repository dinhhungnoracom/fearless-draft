import { useMemo, useState } from 'react'
import champions from './data/champions.json'
import patch from './data/patch.json'
import './App.css'

export type Champion = {
  id: string
  key: number
  name: string
  tags: string[]
  title: string
}

const CHAMPIONS = champions as Champion[]
const CDN = `https://ddragon.leagueoflegends.com/cdn/${patch.version}`

function App() {
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState<string | null>(null)

  const tags = useMemo(() => {
    const counts = new Map<string, number>()
    for (const c of CHAMPIONS) {
      for (const t of c.tags) counts.set(t, (counts.get(t) ?? 0) + 1)
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1])
  }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return CHAMPIONS.filter((c) => {
      if (tag && !c.tags.includes(tag)) return false
      if (!q) return true
      return c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q)
    })
  }, [query, tag])

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="mark" aria-hidden="true" />
          <div>
            <h1>Fearless Draft</h1>
            <p className="sub">Champion pool · patch {patch.version}</p>
          </div>
        </div>
        <div className="count">
          <strong>{filtered.length}</strong>
          <span>/ {patch.count} champions</span>
        </div>
      </header>

      <div className="controls">
        <input
          className="search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search champion…"
          aria-label="Search champion"
          autoFocus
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
        <p className="empty">
          No champion matches “{query}”. Clear the search or pick another class.
        </p>
      ) : (
        <ul className="grid">
          {filtered.map((c) => (
            <li key={c.key} className="card">
              <img
                src={`${CDN}/img/champion/${c.id}.png`}
                alt=""
                width={120}
                height={120}
                loading="lazy"
                decoding="async"
              />
              <span className="name">{c.name}</span>
              <span className="title">{c.title}</span>
            </li>
          ))}
        </ul>
      )}

      <footer className="foot">
        Champion data and art from Riot Data Dragon. Not affiliated with Riot Games
        or Cloud9.
      </footer>
    </div>
  )
}

export default App
