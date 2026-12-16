import { CalendarDays, Clock3, ExternalLink, Star, Flag, Sparkles } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { useState } from 'react'
import { googleEvent } from '@/lib/calendar'
import { Show, Episode, countdown, hour, synopsis, keyOf } from './model'

type CardProps = { show: Show; onOpen: (show: Show) => void }
const date = (d?: string) => (d ? format(parseISO(d), 'MMM d') : 'TBA')
function Range({ show: s, compact }: { show: Show; compact?: boolean }) {
  const today = keyOf(new Date())
  if (compact && s.start && s.start === s.end && s.start !== today) {
    return (
      <span className="range">
        <CalendarDays size={14} />
        Single-day release
      </span>
    )
  }
  if (!s.start && !s.end) {
    return (
      <span className="range">
        <CalendarDays size={14} />
        Run dates TBA
      </span>
    )
  }
  return (
    <span className="range">
      <CalendarDays size={14} />
      {s.start === today ? 'Starts today' : date(s.start)}{' '}
      {s.end === today ? ' · Ends today' : s.start !== s.end ? ' – ' + date(s.end) : ''}
    </span>
  )
}
export function AnimeCard({ show: s, onOpen }: CardProps) {
  const event = s.featured
  const Icon = event?.premiere ? Sparkles : event?.finale ? Flag : Clock3
  return (
    <article className="showCard" data-show={s.anime_id}>
      <div className="cover">
        <img src={s.cover_image_large} alt="" loading="lazy" />
      </div>
      <div className="info">
        <div className="meta">
          <span className={'state ' + (s.status === 'Not yet aired' ? 'Upcoming' : s.status)}>
            {s.isNew && 'New · '}
            {s.status}
          </span>
          {!!s.score && (
            <span className="rating">
              <Star size={14} fill="currentColor" />
              {s.score}%
            </span>
          )}
        </div>
        <h2>
          <button title={s.title} onClick={() => onOpen(s)}>
            {s.title}
          </button>
        </h2>
        <div className="byline">
          {[
            s.main_studios?.[0],
            s.type?.replace('_', ' '),
            s.episodes ? s.episodes + ' ep' + (s.episodes === 1 ? '' : 's') : null,
          ]
            .filter(Boolean)
            .join(' · ') || 'Schedule only'}
        </div>
        <div className="tags">{s.genres?.slice(0, 2).map((g) => <span key={g}>{g}</span>)}</div>
        <p className="summary">{synopsis(s)}</p>
        <div className="dates">
          <span className={'timing ' + (event?.finale ? 'ending' : event?.premiere ? 'starting' : '')}>
            <Icon size={14} />
            {s.label}
          </span>
          <Range show={s} compact />
          <NextTime show={s} />
        </div>
      </div>
    </article>
  )
}

function NextTime({ show: s }: { show: Show }) {
  if (s.live)
    return (
      <span className="broadcast" title="Estimated from published start and runtime">
        Airing now · Ep {s.live.number}
      </span>
    )
  return s.next ? (
    <span className="countdown">
      Ep {s.next.number} in {countdown(s.next.at, s.now)}
    </span>
  ) : null
}
export function EpisodeRow({ show: s, event: e, onOpen }: CardProps & { event: Episode }) {
  return (
    <article className="episodeRow" data-phase={e.phase}>
      <img src={s.cover_image_large} alt="" loading="lazy" />
      <div>
        <h3>
          <button onClick={() => onOpen(s)}>{s.title}</button>
        </h3>
        <div className="episodeMeta">
          Ep {e.number}
          {!!s.episodes && ' / ' + s.episodes}
          {e.premiere && <b className="starting">Premiere</b>}
          {e.finale && <b className="ending">Finale</b>}
        </div>
      </div>
      <time dateTime={new Date(e.at).toISOString()}>
        {hour(e.at)}
        <small className={e.phase === 'Airing now' ? 'broadcast' : ''}>
          {e.phase === 'Upcoming' ? 'In ' + countdown(e.at, s.now) : e.phase}
        </small>
      </time>
    </article>
  )
}

function ExportCalendar({ show: s }: { show: Show }) {
  const [number, setNumber] = useState(s.next?.number ?? s.episodesList[0].number)
  const [copied, setCopied] = useState(false)
  const [fallback, setFallback] = useState('')
  const [opened, setOpened] = useState<number[]>([])
  const e = s.episodesList.find((e) => e.number === number) || s.episodesList[0]
  const feed = '/api/calendar/' + s.anime_id
  const url = location.origin + feed
  return (
    <section className="exports">
      <strong>Episode calendar</strong>
      <select
        aria-label="Export episode"
        value={e.number}
        onChange={(ev) => setNumber(Number(ev.target.value))}
      >
        {s.episodesList.map((ep) => (
          <option key={ep.number} value={ep.number}>
            Ep {ep.number} · {format(ep.at, 'MMM d, yyyy · h:mm a')}
          </option>
        ))}
      </select>
      <div>
        <a
          href={googleEvent({ ...e, title: s.title, duration: s.duration })}
          target="_blank"
          rel="noreferrer"
          onClick={() => setOpened([...opened, e.number])}
        >
          Google Calendar ↗
        </a>
        <a href={feed + '?episode=' + e.number}>Episode ICS</a>
        <a href={feed}>Series ICS</a>
      </div>
      {opened.includes(e.number) && (
        <small>Already opened for this episode. Saving it again can create a duplicate.</small>
      )}
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url)
            setCopied(true)
          } catch {
            setFallback(url)
          }
        }}
      >
        {copied ? 'Series link copied' : 'Copy series subscription link'}
      </button>
      {fallback && (
        <input readOnly aria-label="Subscription URL" value={fallback} onFocus={(e) => e.target.select()} />
      )}
      <small>
        Subscribe once via “From URL” for schedule changes. File imports and Google event links are one-time
        copies.{!s.duration && ' Unknown runtime uses a 30-minute calendar slot.'}
      </small>
    </section>
  )
}
export function Details({ show: s, close }: { show: Show; close: () => void }) {
  const [play, setPlay] = useState(false)
  const trailer =
    s.trailer_site === 'youtube' && s.trailer_id && /^[a-zA-Z0-9_-]{11}$/.test(s.trailer_id)
      ? s.trailer_id
      : null
  return (
    <Dialog open onOpenChange={(o) => !o && close()}>
      <DialogContent className="chartDetail">
        <div className="detailTop">
          <img alt="" src={s.cover_image_large} />
          <div>
            <span className={'state ' + (s.status === 'Not yet aired' ? 'Upcoming' : s.status)}>
              {s.status}
            </span>
            <DialogTitle>{s.title}</DialogTitle>
            <DialogDescription>
              {[s.main_studios?.join(', '), s.type, s.episodes ? s.episodes + ' eps' : null]
                .filter(Boolean)
                .join(' · ')}
            </DialogDescription>
            <Range show={s} />
            <NextTime show={s} />
          </div>
        </div>
        {s.scheduleOnly && <p>Schedule only. This title has no profile in the current catalogue.</p>}
        {trailer && (
          <div className="trailer">
            <button aria-expanded={play} onClick={() => setPlay(!play)}>
              {play ? 'Close trailer' : 'Watch trailer'}
            </button>
            {play && (
              <>
                <iframe
                  title={'Trailer for ' + s.title}
                  src={'https://www.youtube-nocookie.com/embed/' + trailer}
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                />
                <a href={'https://www.youtube.com/watch?v=' + trailer} target="_blank" rel="noreferrer">
                  Open on YouTube ↗
                </a>
              </>
            )}
          </div>
        )}
        <p>{synopsis(s)}</p>
        {!!s.tags?.length && <p className="detailTags">{s.tags.join(' · ')}</p>}
        {!!s.episodesList.length && <ExportCalendar show={s} />}

        {!!s.episodesList.length && (
          <div className="episodeDates">
            <strong>Published episode times · {Intl.DateTimeFormat().resolvedOptions().timeZone}</strong>
            {s.episodesList.map((e) => (
              <div key={e.at + '-' + e.number}>
                <span>
                  Ep {e.number} {e.premiere && ' · Premiere'} {e.finale && ' · Finale'}
                </span>
                <time>{format(e.at, 'MMM d, yyyy · h:mm a')}</time>
              </div>
            ))}
          </div>
        )}
        <div className="detailActions">
          {s.mal_id && (
            <a href={'https://myanimelist.net/anime/' + s.mal_id} target="_blank" rel="noreferrer">
              MyAnimeList <ExternalLink size={15} />
            </a>
          )}
          <a href={'https://anilist.co/anime/' + s.anime_id} target="_blank" rel="noreferrer">
            View on AniList <ExternalLink size={15} />
          </a>
        </div>
      </DialogContent>
    </Dialog>
  )
}
