'use client'

import { useEffect, useMemo, useState, useRef } from 'react'
import { format, parseISO, addDays } from 'date-fns'
import {
  Search,
  ChevronDown,
  ArrowDownWideNarrow,
  LayoutGrid,
  Rows2,
  Moon,
  Sun,
  X,
  RefreshCw,
  CalendarDays,
  Layers3,
  Snowflake,
  Flower2,
  Leaf,
  CalendarRange,
} from 'lucide-react'
import { Landscape } from './chart/scenes'
import { Facets, matches } from './chart/facets'
import { Results } from './chart/results'
import { Details } from './chart/cards'
import { buildIndex, keyOf, seasons, seasonOf, Show, Snapshot } from './chart/model'
import { Plan, Schedule } from './chart/schedule'
import { FEATURED_START_YEAR, FEATURED_END_YEAR } from '@/lib/dataset-window'
import './chart/chart.css'

type Tab = 'Browse' | 'Schedule'
function readPlan(): Plan {
  const params = new URLSearchParams(location.search)
  const raw = params.get('date') || (params.get('month') ? params.get('month') + '-01' : '')
  const d = parseISO(raw)
  const day =
    /^\d{4}-\d{2}-\d{2}$/.test(raw) &&
    d.getFullYear() >= FEATURED_START_YEAR &&
    d.getFullYear() <= FEATURED_END_YEAR
      ? raw
      : keyOf(Date.now())
  const f = params.get('filter')
  return {
    day,
    mode: params.get('mode') === 'agenda' ? 'agenda' : 'calendar',
    filter: f === 'premieres' ? 'Premieres' : f === 'finales' ? 'Finales' : 'All',
  }
}
function Pick({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: string[]
  onChange: (value: string) => void
}) {
  return (
    <label className="pick">
      {label === 'Sort' && <ArrowDownWideNarrow size={16} />}
      <span>{value || label}</span>
      <ChevronDown size={14} />
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        {label !== 'Sort' && <option value="">{label}</option>}
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  )
}
const initialFilters = { genre: '', format: '', status: '', release: '' }
export default function AnimeSchedule() {
  const [data, setData] = useState<Snapshot>()
  const [failed, setFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  const [now, setNow] = useState(0)
  const [tab, setTab] = useState<Tab>('Browse')
  const [season, setSeason] = useState('')
  const [year, setYear] = useState(0)
  const [wide, setWide] = useState(false)
  const archive = tab === 'Browse' && year > 0 && year < FEATURED_START_YEAR ? year : 0
  const [loaded, setLoaded] = useState<number>()
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState(initialFilters)
  const [sort, setSort] = useState('Popularity')
  const [limit, setLimit] = useState(24)
  const [dark, setDark] = useState(true)
  const [list, setList] = useState(false)
  const [detail, setDetail] = useState<Show>()
  const [plan, setPlan] = useState<Plan>()
  const genreMenu = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    function dismiss(e: Event) {
      const menu = genreMenu.current
      if (menu?.open && !menu.contains(e.target as Node)) menu.open = false
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
    }
  }, [])
  useEffect(() => {
    const date = new Date()
    setNow(+date)
    setSeason(seasonOf(date))
    setYear(date.getFullYear())
    try {
      setDark(localStorage.getItem('chart-theme') !== 'light')
    } catch {}
    function restore() {
      const params = new URLSearchParams(location.search)
      setPlan(readPlan())
      setTab(params.get('view') === 'schedule' ? 'Schedule' : 'Browse')
      setSearch(params.get('q') || '')
      setWide(params.get('scope') === 'year')
      const y = Number(params.get('year'))
      setYear(Number.isInteger(y) && y >= 1970 && y <= date.getFullYear() ? y : date.getFullYear())
      setFilters({ ...initialFilters, genre: Array.from(new Set(params.getAll('genre'))).join('|') })
      const selectedSeason = params.get('season')
      setSeason(selectedSeason && seasons.includes(selectedSeason) ? selectedSeason : seasonOf(date))
    }
    restore()
    window.addEventListener('popstate', restore)
    const timer = setInterval(() => setNow(Date.now()), 30000)
    return () => {
      window.removeEventListener('popstate', restore)
      clearInterval(timer)
    }
  }, [])
  useEffect(() => {
    if (!plan) return
    const params = new URLSearchParams()
    if (tab === 'Schedule') {
      params.set('view', 'schedule')
      params.set('date', plan.day)
      params.set('mode', plan.mode)
      params.set('filter', plan.filter.toLowerCase())
    }
    if (tab === 'Browse' && year !== new Date().getFullYear()) params.set('year', String(year))
    if (tab === 'Browse' && wide) params.set('scope', 'year')
    if (search) params.set('q', search)
    if (tab === 'Browse' && filters.genre) filters.genre.split('|').forEach((g) => params.append('genre', g))
    if (tab === 'Browse' && season !== seasonOf(new Date())) params.set('season', season)
    history.replaceState(null, '', location.pathname + (params.size ? '?' + params : ''))
  }, [plan, tab, search, filters.genre, season, year, wide])
  useEffect(() => {
    if (!year) return
    setFailed(false)
    const ctrl = new AbortController()
    let busy = false
    async function load() {
      if (busy) return
      busy = true
      try {
        const res = await fetch('/api/catalog' + (archive ? '?year=' + archive : ''), {
          cache: 'no-store',
          signal: ctrl.signal,
        })
        if (!res.ok) throw Error()
        const snapshot: Snapshot = await res.json()
        if (!archive && (!snapshot.times?.length || !snapshot.titles?.length)) throw Error()
        if (!ctrl.signal.aborted) {
          setData(snapshot)
          setLoaded(archive)
          setFailed(false)
          setNow(Date.now())
        }
      } catch {
        if (!ctrl.signal.aborted) setFailed(true)
      } finally {
        busy = false
      }
    }
    load()
    const timer = setInterval(load, 300000)
    window.addEventListener('focus', load)
    return () => {
      ctrl.abort()
      clearInterval(timer)
      window.removeEventListener('focus', load)
    }
  }, [retry, archive, !!year])
  const index = useMemo(() => data && buildIndex(data, now), [data, now])
  const query = search.trim().toLowerCase()
  const today = keyOf(now)
  function switchTab(t: Tab) {
    setTab(t)
    setWide(false)
    setSearch('')
    setLimit(24)
    setFilters(initialFilters)
  }
  function filter(key: keyof typeof filters, value: string) {
    setFilters({ ...filters, [key]: value })
    setLimit(24)
  }
  const shows = index?.shows || []
  const terms = filters.genre ? filters.genre.split('|') : []
  const globalSearch = wide || !!filters.release
  const scope = shows.filter(
    (s) =>
      (globalSearch || (s.season === season.toUpperCase() && s.season_year === year)) &&
      s.search.includes(query),
  )
  const weekEnd = keyOf(addDays(now, 6))
  const results = scope
    .filter((s) => {
      if (
        !matches(s, terms) ||
        (filters.status && s.status !== filters.status) ||
        (filters.format && s.type !== filters.format)
      )
        return false
      switch (filters.release) {
        case 'Airing today':
          return s.episodesList.some((e) => e.day === today)
        case 'New releases':
          return s.isNew
        case 'Ending today':
          return s.end === today
        case 'Ending soon':
          return s.end && s.end >= today && s.end <= weekEnd && s.status !== 'Finished'
        default:
          return true
      }
    })
    .sort((a, b) => {
      if (sort === 'Title') return a.title.localeCompare(b.title)
      if (sort === 'End date') return (a.end || '9999').localeCompare(b.end || '9999')
      if (sort === 'Score') return (b.score || 0) - (a.score || 0)
      if (sort === 'Next airing') return (a.next?.at || Infinity) - (b.next?.at || Infinity)
      if (sort === 'Newest') return (b.start || '').localeCompare(a.start || '')
      return (b.popularity || 0) - (a.popularity || 0) || a.anime_id - b.anime_id
    })
  const updated = data?.updated
    ? format(parseISO(data.updated), archive ? 'MMM d, yyyy' : 'MMM d · h:mm a')
    : ''
  const years = Array.from(
    { length: new Date(now).getFullYear() - 1969 },
    (_, i) => new Date(now).getFullYear() - i,
  )
  return (
    <div className={'chart ' + (dark ? 'night' : '')}>
      <header>
        <div className="frame mast">
          <button className="brand" onClick={() => switchTab('Browse')}>
            <img src="/solstice.svg" alt="" />
            Anime<span>Schedule</span>
          </button>
          <nav>
            {(
              [
                ['Browse', Layers3],
                ['Schedule', CalendarDays],
              ] as const
            ).map(([t, Icon]) => (
              <button key={t} onClick={() => switchTab(t)} aria-pressed={tab === t}>
                <Icon size={17} />
                {t}
              </button>
            ))}
          </nav>
          <label className="find">
            <Search size={18} />
            <input
              type="search"
              placeholder={tab === 'Schedule' ? 'Search month…' : 'Search anime…'}
              aria-label="Search anime"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setLimit(24)
              }}
            />
          </label>
          <button
            className="theme"
            aria-label="Toggle dark mode"
            aria-pressed={dark}
            onClick={() => {
              setDark(!dark)
              try {
                localStorage.setItem('chart-theme', dark ? 'light' : 'dark')
              } catch {}
            }}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
        </div>
      </header>
      <main className="frame">
        {failed && (
          <p role="alert" className="empty">
            {data && archive === loaded ? 'Showing the previous update.' : 'Unable to load the dataset.'}{' '}
            <button onClick={() => setRetry((n) => n + 1)}>Retry</button>
          </p>
        )}
        {!data || !index || !plan || loaded !== archive ? (
          !failed && (
            <p className="empty" role="status">
              Loading the chart…
            </p>
          )
        ) : tab === 'Schedule' ? (
          <Schedule
            {...index}
            plan={plan}
            change={setPlan}
            query={query}
            now={now}
            onOpen={setDetail}
            dark={dark}
          />
        ) : (
          <>
            {globalSearch ? (
              <div className="planHeader">
                <h1>{filters.release || 'All seasons · ' + year}</h1>
                <button className="reset" onClick={() => switchTab('Browse')}>
                  Back to seasonal chart
                </button>
              </div>
            ) : (
              <section className={'panorama ' + season}>
                <Landscape key={season} season={season} />
                <div className="intro">
                  <div className="kicker">
                    <CalendarRange size={16} /> {archive ? 'Seasonal archive' : 'Seasonal chart'}
                  </div>
                  <h1>
                    {season}{' '}
                    <label className="archiveYear">
                      {year}
                      <ChevronDown />
                      <select
                        aria-label="Season year"
                        value={year}
                        onChange={(e) => {
                          setYear(+e.target.value)
                          setLimit(24)
                          setFilters(initialFilters)
                        }}
                      >
                        {years.map((y) => (
                          <option key={y}>{y}</option>
                        ))}
                      </select>
                    </label>
                  </h1>
                  <div className="seasonTabs">
                    {seasons.map((s, i) => {
                      const Icon = [Snowflake, Flower2, Sun, Leaf][i]
                      return (
                        <button
                          key={s}
                          aria-pressed={s === season}
                          onClick={() => {
                            setSeason(s)
                            setLimit(24)
                          }}
                        >
                          <Icon size={15} />
                          {s}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </section>
            )}

            {query && !filters.release && (
              <div className="scopeChoice">
                <button aria-pressed={!wide} onClick={() => setWide(false)}>
                  {season} {year}
                </button>
                <button aria-pressed={wide} onClick={() => setWide(true)}>
                  All seasons · {year}
                </button>
              </div>
            )}
            <div className="toolbar">
              <div className="fields">
                <Facets
                  shows={shows}
                  menu={genreMenu}
                  terms={terms}
                  change={(t) => filter('genre', t.join('|'))}
                />
                <Pick
                  label="Format"
                  value={filters.format}
                  options={Array.from(new Set(shows.flatMap((s) => (s.type ? [s.type] : [])))).sort()}
                  onChange={(v) => filter('format', v)}
                />
                <Pick
                  label="Status"
                  value={filters.status}
                  options={['Airing', 'Finished', 'Not yet aired', 'Scheduled']}
                  onChange={(v) => filter('status', v)}
                />
                {!archive && (
                  <Pick
                    label="Release"
                    value={filters.release}
                    options={['Airing today', 'New releases', 'Ending today', 'Ending soon']}
                    onChange={(v) => filter('release', v)}
                  />
                )}
                {Object.values(filters).some(Boolean) && (
                  <button className="reset" onClick={() => setFilters(initialFilters)}>
                    <X size={14} />
                    Clear
                  </button>
                )}
              </div>
              <div className="sorting">
                <Pick
                  label="Sort"
                  value={sort}
                  options={['Popularity', 'Score', 'Next airing', 'Newest', 'End date', 'Title']}
                  onChange={setSort}
                />
                <div className="layoutToggle">
                  <button aria-label="Grid" aria-pressed={!list} onClick={() => setList(false)}>
                    <LayoutGrid />
                  </button>
                  <button aria-label="List" aria-pressed={list} onClick={() => setList(true)}>
                    <Rows2 />
                  </button>
                </div>
              </div>
            </div>
            {filters.genre && (
              <div className="selectedGenres">
                {filters.genre.split('|').map((g) => (
                  <button
                    key={g}
                    onClick={() =>
                      filter(
                        'genre',
                        filters.genre
                          .split('|')
                          .filter((x) => x !== g)
                          .join('|'),
                      )
                    }
                  >
                    {g.startsWith('-') ? 'Exclude ' : 'Include '}
                    {g.replace(/^-?(tag:)?/, '')}
                    <X size={12} />
                  </button>
                ))}
              </div>
            )}
            <div className="resultLabel">
              <strong aria-live="polite">
                {results.length} anime{' '}
                {filters.release === 'New releases'
                  ? '· Last 7 days'
                  : filters.release === 'Ending soon'
                    ? '· Next 7 days'
                    : ''}
              </strong>
              <button title="Refresh dataset" onClick={() => setRetry((n) => n + 1)}>
                <RefreshCw size={13} /> {archive ? 'Collected' : 'Updated'} {updated || '—'}
              </button>
            </div>
            {!results.length ? (
              <p className="empty">
                {archive && !query && !Object.values(filters).some(Boolean)
                  ? 'No archive entries for ' +
                    season +
                    ' ' +
                    year +
                    '. Historical coverage varies by season.'
                  : 'No matching titles. Try another season or clear the filters.'}
              </p>
            ) : (
              <Results shows={results.slice(0, limit)} list={list} onOpen={setDetail} />
            )}
            {results.length > limit && (
              <button className="more" onClick={() => setLimit((n) => n + 24)}>
                Load more <ChevronDown size={16} />
              </button>
            )}
          </>
        )}
        {detail && (
          <Details show={index?.lookup.get(detail.anime_id) || detail} close={() => setDetail(undefined)} />
        )}
      </main>
    </div>
  )
}
