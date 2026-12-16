import { format, parseISO, subDays } from 'date-fns'

export interface Title {
  anime_id: number
  title: string
  english_title?: string
  japanese_title?: string
  synonyms?: string[]
  tags?: string[]
  trailer_site?: string
  trailer_id?: string
  duration?: number
  collected_at?: string
  mal_id?: number
  season?: string
  season_year?: number
  status?: string
  cover_image_large: string
  popularity?: number
  score?: number
  genres?: string[]
  type?: string
  episodes?: number
  main_studios?: string[]
  synopsis?: string
  start_date?: string
  end_date?: string
  scheduleOnly?: boolean
}
export interface Snapshot {
  updated: string | null
  titles: Title[]
  times: [number, number, number, number | null][]
}
export type Episode = {
  id: number
  number: number
  at: number
  day: string
  premiere: boolean
  finale: boolean
  phase: 'Aired' | 'Upcoming' | 'Airing now' | 'Just aired'
}
export function countdown(at: number, now: number) {
  const minutes = Math.ceil((at - now) / 60000)
  if (minutes <= 0) return 'now'
  const hours = Math.floor(minutes / 60)
  return hours >= 24
    ? Math.floor(hours / 24) + 'd ' + (hours % 24) + 'h'
    : hours
      ? hours + 'h ' + (minutes % 60) + 'm'
      : minutes + 'm'
}
export const keyOf = (d: Date | number) => format(d, 'yyyy-MM-dd')
export const seasons = ['Winter', 'Spring', 'Summer', 'Fall']
export const seasonOf = (d: Date) => seasons[Math.floor(d.getMonth() / 3)]
export const hour = (t: number) => format(t, 'h:mm a')
export function buildIndex(data: Snapshot, now: number) {
  const titles = new Map(data.titles.map((t) => [t.anime_id, t]))
  const byTitle = new Map<number, Episode[]>()
  const events: Episode[] = []
  for (const [id, number, at, total] of [...data.times].sort((a, b) => a[2] - b[2])) {
    const duration = titles.get(id)?.duration
    const event: Episode = {
      id,
      number,
      at,
      day: keyOf(at),
      premiere: number === 1,
      finale: number === (total || titles.get(id)?.episodes),
      phase:
        at > now
          ? 'Upcoming'
          : duration && now < at + duration * 60000
            ? 'Airing now'
            : !duration && now < at + 60000
              ? 'Just aired'
              : 'Aired',
    }
    events.push(event)
    if (!byTitle.has(id)) byTitle.set(id, [])
    byTitle.get(id)!.push(event)
  }
  const today = keyOf(now)
  const weekStart = keyOf(subDays(now, 6))
  const shows = data.titles.map((t) => {
    const episodes = byTitle.get(t.anime_id) || []
    const first = episodes.find((e) => e.premiere)
    const last = episodes.find((e) => e.finale)
    const next = episodes.find((e) => e.at > now)
    const recent = episodes.filter((e) => e.at <= now).pop()
    const start = first?.day || t.start_date
    const end = last?.day || t.end_date
    const live = episodes.find((e) => e.phase === 'Airing now')
    const status = live
      ? 'Airing'
      : last && last.at <= now
        ? 'Finished'
        : first && first.at > now
          ? 'Not yet aired'
          : recent && next
            ? 'Airing'
            : t.status === 'FINISHED'
              ? 'Finished'
              : t.status === 'RELEASING' || recent
                ? 'Airing'
                : t.status === 'NOT_YET_RELEASED'
                  ? 'Not yet aired'
                  : 'Scheduled'
    const title = t.english_title || t.title
    const isNew = !!start && start >= weekStart && start <= today && status !== 'Not yet aired'
    const featured =
      live ||
      episodes.find((e) => e.day === today && (e.premiere || e.finale)) ||
      (next?.day === today ? next : recent?.day === today ? recent : next || recent)
    const label =
      featured && (featured.day === today || featured === next || featured.finale)
        ? [
            featured.premiere ? 'Premiere' : featured.finale ? 'Finale' : 'Ep ' + featured.number,
            featured.day === today ? 'Today' : format(featured.at, 'MMM d'),
            hour(featured.at),
          ].join(' · ')
        : status === 'Finished' && end
          ? 'Ended ' + format(parseISO(end), 'MMM d, yyyy')
          : status === 'Not yet aired' && start
            ? 'Starts ' + format(parseISO(start), 'MMM d, yyyy')
            : 'Next date TBA'
    return {
      ...t,
      title,
      status,
      start,
      end,
      isNew,
      episodesList: episodes,
      next,
      live,
      now,
      recent,
      featured,
      label,
      search: [title, t.title, t.japanese_title, ...(t.synonyms || []), ...(t.main_studios || [])]
        .join(' ')
        .toLowerCase(),
    }
  })
  return { shows, events, lookup: new Map(shows.map((t) => [t.anime_id, t])) }
}
export type Show = ReturnType<typeof buildIndex>['shows'][number]
export function synopsis(t: Title) {
  return t.synopsis
    ?.replace(/<[^>]*(?:>|$)/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#039;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
}
