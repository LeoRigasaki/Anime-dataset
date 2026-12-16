import { useMemo, useState } from 'react'
import { ChevronDown, Plus, Minus } from 'lucide-react'
import type { Show } from './model'

export function matches(show: Show, terms: string[]) {
  return terms.every((term) => {
    const exclude = term.startsWith('-')
    const name = exclude ? term.slice(1) : term
    const found = name.startsWith('tag:') ? show.tags?.includes(name.slice(4)) : show.genres?.includes(name)
    return exclude ? !found : found
  })
}
export function Facets({
  shows,
  terms,
  change,
  menu,
}: {
  shows: Show[]
  terms: string[]
  change: (t: string[]) => void
  menu: React.RefObject<HTMLDetailsElement>
}) {
  const [q, setQ] = useState('')
  const groups = useMemo(
    () =>
      ['genres', 'tags'].map((key) =>
        Array.from(new Set(shows.flatMap((s) => s[key as 'genres' | 'tags'] || []))).sort(),
      ),
    [shows],
  )
  const aliases: Record<string, string> = {
    'Mahou Shoujo': 'magical girl',
    Shounen: 'shonen',
    Shoujo: 'shojo',
    Yuri: 'girls love',
    'Sci-Fi': 'science fiction',
    Work: 'workplace',
    Food: 'gourmet',
  }
  const normalize = (s: string) => s.toLowerCase().replace(/[-’'\s]/g, '')
  const visible = groups.map((g) =>
    g.filter((name) => normalize(name + ' ' + (aliases[name] || '')).includes(normalize(q))),
  )
  function choose(name: string, exclude: boolean) {
    const term = (exclude ? '-' : '') + name
    const rest = terms.filter((t) => t !== name && t !== '-' + name)
    change(terms.includes(term) ? rest : [...rest, term])
  }
  return (
    <details
      className="genres"
      ref={menu}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.currentTarget.open = false
          e.currentTarget.querySelector('summary')?.focus()
        }
      }}
    >
      <summary className="pick">
        <span>Genres{terms.length ? ' ' + terms.length : ''}</span>
        <ChevronDown size={14} />
      </summary>
      <div>
        <input
          aria-label="Find genres or tags"
          type="search"
          placeholder="Find genres or tags"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <div className="facetOptions">
          {!visible.flat().length && <p>No matching genres or tags.</p>}
          {visible.map((group, i) =>
            group.length ? (
              <section key={i}>
                <h3>
                  {i ? 'Tags' : 'Genres'} <small>Include / Exclude</small>
                </h3>
                {group.map((label) => {
                  const name = (i ? 'tag:' : '') + label
                  return (
                    <div key={name}>
                      {label}
                      <button
                        aria-label={'Include ' + label}
                        aria-pressed={terms.includes(name)}
                        onClick={() => choose(name, false)}
                      >
                        <Plus size={15} />
                      </button>
                      <button
                        aria-label={'Exclude ' + label}
                        aria-pressed={terms.includes('-' + name)}
                        onClick={() => choose(name, true)}
                      >
                        <Minus size={15} />
                      </button>
                    </div>
                  )
                })}
              </section>
            ) : null,
          )}
        </div>
      </div>
    </details>
  )
}
