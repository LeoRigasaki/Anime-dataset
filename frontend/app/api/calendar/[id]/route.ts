import { supabase } from '@/lib/supabase'
import { calendar } from '@/lib/calendar'

export const dynamic = 'force-dynamic'
export async function GET(request: Request, { params }: { params: { id: string } }) {
  const episode = new URL(request.url).searchParams.get('episode')
  if (!/^[1-9]\d{0,8}$/.test(params.id) || (episode !== null && !/^\d{1,6}$/.test(episode)))
    return new Response(null, { status: 400 })
  const id = Number(params.id)
  try {
    const { data: v, error } = await supabase
      .from('dataset_versions')
      .select('id,activated_at')
      .eq('status', 'active')
      .single()
    if (error || !v) throw error
    const [profile, slots] = await Promise.all([
      supabase
        .from('animes')
        .select('duration,title,english_title')
        .eq('dataset_version_id', v.id)
        .eq('anime_id', id)
        .not('is_adult', 'is', true)
        .maybeSingle(),
      supabase
        .from('airing_schedule')
        .select('episode,airing_at,title')
        .eq('dataset_version_id', v.id)
        .eq('anime_id', id)
        .not('is_adult', 'is', true)
        .order('airing_at'),
    ])
    if (slots.error || profile.error) throw slots.error || profile.error
    const events = slots.data
      .filter((s) => episode === null || s.episode === Number(episode))
      .map((s) => ({
        id,
        number: s.episode,
        at: Date.parse(s.airing_at),
        title: profile.data?.english_title || profile.data?.title || s.title || 'Anime',
        duration: profile.data?.duration,
      }))
    if (!events.length) return new Response(null, { status: 404 })
    return new Response(calendar(events, Date.parse(v.activated_at)), {
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': 'attachment; filename="anime-' + id + (episode ? '-' + episode : '') + '.ics"',
        'Cache-Control': 'public, max-age=300',
      },
    })
  } catch {
    return new Response('Calendar unavailable', { status: 503 })
  }
}
