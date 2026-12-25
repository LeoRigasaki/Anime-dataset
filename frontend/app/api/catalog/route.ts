import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import type { Snapshot, Title } from '../../chart/model'
import { FEATURED_START_YEAR } from '@/lib/dataset-window'

type Airing = {
  anime_id: number
  episode: number
  total_episodes: number | null
  airing_at: string
  title: string
  cover_image: string
  score?: number
}

export const dynamic = 'force-dynamic'

async function activeVersion() {
  const { data, error } = await supabase
    .from('dataset_versions')
    .select('id,activated_at')
    .eq('status', 'active')
    .single()
  if (error || !data) throw error || new Error('No active version')
  return data
}

async function read<T>(
  table: string,
  columns: string,
  order: string,
  versionId: number,
  year: string | null,
) {
  const rows: T[] = []
  let expected: number | null = null
  do {
    const query = supabase
      .from(table)
      .select(columns, rows.length ? {} : { count: 'exact' })
      .not('is_adult', 'is', true)
    const { data, error, count } = await (
      year ? query.eq('season_year', Number(year)) : query.eq('dataset_version_id', versionId)
    )
      .order(order)
      .range(rows.length, rows.length + 999)
    if (error) throw error
    if (!rows.length) expected = count
    if (!data.length) break
    rows.push(...(data as unknown as T[]))
  } while (expected !== null && rows.length < expected)
  return rows.length === expected ? rows : null
}

async function loadSnapshot(year: string | null) {
  // Cleanup can delete the previous version between pages. Discard the entire
  // attempt on rollover, even when the old pages weren't completely empty.
  for (let attempt = 0; attempt < 2; attempt++) {
    const version = await activeVersion()
    const [titles, events] = await Promise.all([
      read<Title>(
        year ? 'animes_active' : 'animes',
        'anime_id,title,english_title,type,episodes,status,season,season_year,genres,score,popularity,cover_image_large,start_date,end_date,main_studios,synopsis,tags,trailer_site,trailer_id,duration,japanese_title,synonyms,mal_id,collected_at',
        'anime_id',
        version.id,
        year,
      ),
      year
        ? []
        : read<Airing>(
            'airing_schedule',
            'anime_id,episode,total_episodes,airing_at,title,cover_image,score',
            'id',
            version.id,
            null,
          ),
    ])
    if (!titles || !events || (!year && (!titles.length || !events.length))) continue
    if ((await activeVersion()).id === version.id) return { version, titles, events }
  }
  throw new Error('Incomplete or changing catalog snapshot')
}

export async function GET(request: Request) {
  try {
    const year = new URL(request.url).searchParams.get('year')
    if (
      year !== null &&
      (!/^\d{4}$/.test(year) || Number(year) < 1970 || Number(year) >= FEATURED_START_YEAR)
    )
      return NextResponse.json({ error: 'Invalid archive year' }, { status: 400 })
    const { version, titles, events } = await loadSnapshot(year)
    const ids = new Set(titles.map((row) => row.anime_id))
    const extra = new Map<number, Title>()
    const times: Snapshot['times'] = events.map((row) => {
      if (!ids.has(row.anime_id))
        extra.set(row.anime_id, {
          anime_id: row.anime_id,
          title: row.title || 'Unknown',
          cover_image_large: row.cover_image,
          episodes: row.total_episodes ?? undefined,
          score: row.score,
          scheduleOnly: true,
        })
      return [row.anime_id, row.episode, Date.parse(row.airing_at), row.total_episodes]
    })
    return NextResponse.json(
      {
        updated: year
          ? titles
              .map((t) => t.collected_at)
              .sort()
              .pop() || null
          : version.activated_at,
        titles: titles.concat(Array.from(extra.values())),
        times,
      },
      { headers: { 'Cache-Control': 'private, no-store' } },
    )
  } catch (error) {
    console.error('Catalog unavailable', error)
    return NextResponse.json(
      { error: 'Unable to read the active schedule' },
      { status: 503, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }
}
