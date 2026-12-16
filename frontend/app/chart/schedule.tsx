import { useRef, useState, useEffect } from 'react'
import * as Drawer from '@radix-ui/react-dialog'
import {
  format,
  parseISO,
  startOfWeek,
  startOfMonth,
  endOfMonth,
  endOfWeek,
  eachDayOfInterval,
  addMonths,
} from 'date-fns'
import { ChevronLeft, ChevronRight, Link2, CalendarDays, List, Flag, Sparkles, X } from 'lucide-react'
import { Results } from './results'
import { EpisodeRow } from './cards'
import { MonthPicker } from './month-picker'
import { Episode, Show, keyOf } from './model'
import { FEATURED_START_YEAR, FEATURED_END_YEAR } from '@/lib/dataset-window'

export type Plan = { day: string; mode: 'calendar' | 'agenda'; filter: 'All' | 'Premieres' | 'Finales' }
export function Schedule({
  plan,
  change,
  events,
  lookup,
  onOpen,
  dark,
  now,
  query,
}: {
  plan: Plan
  change: (p: Plan) => void
  events: Episode[]
  lookup: Map<number, Show>
  onOpen: (show: Show) => void
  dark: boolean
  now: number
  query: string
}) {
  const { day, mode, filter } = plan
  const date = parseISO(day)
  const month = day.slice(0, 7)
  const today = keyOf(now)
  const days = eachDayOfInterval({ start: startOfWeek(startOfMonth(date)), end: endOfWeek(endOfMonth(date)) })
  const visible = events.filter((e) => lookup.get(e.id)?.search.includes(query))
  const monthly = visible.filter((e) => e.day.startsWith(month))
  const counts = {
    All: monthly.length,
    Premieres: monthly.filter((e) => e.premiere).length,
    Finales: monthly.filter((e) => e.finale).length,
  }
  const grouped = new Map<string, Episode[]>()
  for (const e of visible) {
    if ((filter === 'Premieres' && !e.premiere) || (filter === 'Finales' && !e.finale)) continue
    if (!grouped.has(e.day)) grouped.set(e.day, [])
    grouped.get(e.day)!.push(e)
  }
  const agenda = Array.from(grouped.keys()).filter((k) => k.startsWith(month))
  const [share, setShare] = useState<{ plan: Plan; query: string; url: string }>()
  const [small, setSmall] = useState(false)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const media = window.matchMedia('(max-width: 960px)')
    const resize = () => {
      setSmall(media.matches)
      setOpen(false)
    }
    resize()
    media.addEventListener('change', resize)
    return () => media.removeEventListener('change', resize)
  }, [])
  const [limit, setLimit] = useState(12)
  const touch = useRef<{ x: number; y: number }>()
  const matches = Array.from(new Set(agenda.flatMap((k) => grouped.get(k)!.map((e) => e.id)))).map(
    (id) => lookup.get(id)!,
  )
  const go = (day: string) => change({ ...plan, day })
  function pickDate(day: string) {
    change({ day, filter, mode: 'calendar' })
    setOpen(!query)
  }
  function jump(d: Date) {
    const first = keyOf(startOfMonth(d))
    const matching = Array.from(grouped.keys()).find((k) => k.startsWith(first.slice(0, 7)))
    go(matching || first)
  }
  function selectFilter(f: Plan['filter']) {
    const e =
      monthly.find((e) => e.day >= day && (f === 'All' || (f === 'Premieres' ? e.premiere : e.finale))) ||
      monthly.find((e) => f === 'All' || (f === 'Premieres' ? e.premiere : e.finale))
    change({ filter: f, day: e?.day || day, mode })
    setOpen(!query && !!e && f !== 'All' && mode === 'calendar')
  }
  function rows(k: string) {
    const entries = grouped.get(k) || []
    const highlight = entries.filter((e) => e.premiere || e.finale)
    const rest = entries.filter((e) => !e.premiere && !e.finale)
    const pinned = mode === 'calendar' && highlight.length > 0 && rest.length > 0
    const render = (e: Episode) => (
      <EpisodeRow key={e.id + '-' + e.number} event={e} show={lookup.get(e.id)!} onOpen={onOpen} />
    )
    const keys = Array.from(grouped.keys())
    const previous = keys.filter((d) => d < k).pop(),
      next = keys.find((d) => d > k)
    return (
      <section
        key={k}
        className="dayRows"
        onTouchStart={(ev) => {
          const p = ev.touches[0]
          touch.current = ev.touches.length === 1 ? { x: p.clientX, y: p.clientY } : undefined
        }}
        onTouchEnd={(ev) => {
          if (!touch.current || mode !== 'calendar' || !small) return
          const dx = ev.changedTouches[0].clientX - touch.current.x
          const dy = ev.changedTouches[0].clientY - touch.current.y
          touch.current = undefined
          if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.6) return
          const match = dx < 0 ? next : previous
          if (match) go(match)
        }}
      >
        <div className="dayHead">
          <h2>
            {k === today ? 'Today · ' : ''}
            {format(parseISO(k), 'EEEE, MMM d')}{' '}
            <small>
              {entries.length} {entries.length === 1 ? 'episode' : 'episodes'}
            </small>
          </h2>
          {mode === 'calendar' && (
            <div className="dayNav">
              <button
                disabled={!previous}
                aria-label="Previous matching day"
                onClick={() => previous && go(previous)}
              >
                <ChevronLeft size={17} />
              </button>
              <span>{filter === 'All' ? 'All episodes' : filter}</span>
              <button disabled={!next} aria-label="Next matching day" onClick={() => next && go(next)}>
                <ChevronRight size={17} />
              </button>
            </div>
          )}
        </div>
        {entries.length === 0 && (
          <p className="empty">
            No matching episodes on this date.{' '}
            {agenda.length > 0 && (
              <button
                className="reset"
                onClick={() => {
                  setOpen(false)
                  change({ ...plan, mode: 'agenda' })
                }}
              >
                Show all matching dates
              </button>
            )}
          </p>
        )}
        {pinned ? (
          <>
            {highlight.map(render)}
            <div className="otherEpisodes">Other episodes</div>
            {rest.map(render)}
          </>
        ) : (
          entries.map(render)
        )}
      </section>
    )
  }
  return (
    <>
      <div className="planHeader">
        <div>
          <h1>Schedule</h1>
          <p>{Intl.DateTimeFormat().resolvedOptions().timeZone} · Airing now is estimated from runtime</p>
        </div>
        <div className="controls monthControls">
          <button
            aria-label="Previous month"
            disabled={month === FEATURED_START_YEAR + '-01'}
            onClick={() => jump(addMonths(date, -1))}
          >
            <ChevronLeft />
          </button>
          <MonthPicker
            date={date}
            dark={dark}
            grouped={grouped}
            filter={filter}
            searching={!!query}
            onChoose={jump}
          />
          <button
            aria-label="Next month"
            disabled={month === FEATURED_END_YEAR + '-12'}
            onClick={() => jump(addMonths(date, 1))}
          >
            <ChevronRight />
          </button>
          <button onClick={() => pickDate(today)}>Today</button>
          <button
            aria-label="Share schedule"
            onClick={() =>
              setShare(share?.url === location.href ? undefined : { plan, query, url: location.href })
            }
          >
            <Link2 />
          </button>
        </div>
      </div>
      {share?.plan === plan && share.query === query && (
        <input
          className="shareUrl"
          aria-label="Shareable link"
          readOnly
          value={share.url}
          autoFocus
          onFocus={(e) => e.target.select()}
        />
      )}
      <div className="switches">
        <div className="categories">
          {(['All', 'Premieres', 'Finales'] as const).map((f) => (
            <button key={f} aria-pressed={filter === f} onClick={() => selectFilter(f)}>
              {f === 'Premieres' ? <Sparkles /> : f === 'Finales' ? <Flag /> : null}
              {f} <small>{counts[f]}</small>
            </button>
          ))}
        </div>
        {!query && (
          <div className="controls">
            <button aria-pressed={mode === 'calendar'} onClick={() => change({ ...plan, mode: 'calendar' })}>
              <CalendarDays />
              Calendar
            </button>
            <button aria-pressed={mode === 'agenda'} onClick={() => change({ ...plan, mode: 'agenda' })}>
              <List />
              Agenda
            </button>
          </div>
        )}
      </div>
      {month > today.slice(0, 7) && (
        <p className="hint">More episodes appear as AniList publishes airing dates.</p>
      )}
      {query ? (
        <section>
          <h2 className="matchTitle" aria-live="polite">
            {matches.length} anime · {format(date, 'MMMM yyyy')}
          </h2>
          {!matches.length ? (
            <p className="empty">No matches this month. Try another month or clear the filter.</p>
          ) : (
            <Results shows={matches.slice(0, limit)} onOpen={onOpen} />
          )}
          {matches.length > limit && (
            <button className="more" onClick={() => setLimit(limit + 12)}>
              Load more
            </button>
          )}
        </section>
      ) : mode === 'agenda' ? (
        <div className="agenda">
          {agenda.length ? agenda.map(rows) : <p className="empty">No matching dates for this month.</p>}
        </div>
      ) : (
        <div className="planner">
          <div
            className="monthGrid"
            style={
              {
                '--col': date.getDay(),
                '--row': Math.floor(days.findIndex((d) => keyOf(d) === day) / 7),
              } as React.CSSProperties
            }
          >
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((w) => (
              <b key={w}>{w}</b>
            ))}
            {days.map((d) => {
              const k = keyOf(d)
              const entries = grouped.get(k) || []
              const starts = entries.filter((e) => e.premiere).length
              const ends = entries.filter((e) => e.finale).length
              return (
                <button
                  key={k}
                  disabled={!k.startsWith(month)}
                  aria-pressed={day === k}
                  aria-label={
                    k + ', ' + entries.length + ' episodes, ' + starts + ' premieres, ' + ends + ' finales'
                  }
                  onClick={() => pickDate(k)}
                  className={k === today ? 'current' : ''}
                >
                  {d.getDate()}
                  <span>
                    {!!starts && (
                      <i className="starting">
                        {starts}
                        <Sparkles />
                      </i>
                    )}
                    {!!ends && (
                      <i className="ending">
                        {ends}
                        <Flag />
                      </i>
                    )}
                  </span>
                  <small>
                    {entries.length || '–'}
                    <em> eps</em>
                  </small>
                </button>
              )
            })}
            <div className="dayHighlight" aria-hidden="true" />
            <footer>
              <span className="starting">
                <Sparkles /> Premiere
              </span>
              <span className="ending">
                <Flag /> Finale
              </span>
            </footer>
          </div>
          {small ? (
            <Drawer.Root open={open} onOpenChange={setOpen}>
              <Drawer.Portal>
                <Drawer.Overlay className="dayScrim" />
                <Drawer.Content
                  aria-describedby={undefined}
                  className={'chart dayDrawer ' + (dark ? 'night' : '')}
                >
                  <Drawer.Title className="sr-only">Episodes for {day}</Drawer.Title>
                  <Drawer.Close className="closeDay" aria-label="Close selected day">
                    <X size={20} />
                  </Drawer.Close>
                  {rows(day)}
                </Drawer.Content>
              </Drawer.Portal>
            </Drawer.Root>
          ) : (
            <aside aria-label="Selected day">{rows(day)}</aside>
          )}
        </div>
      )}
    </>
  )
}
