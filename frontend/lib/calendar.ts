// UTC times, with identity independent of the broadcast time so a reschedule keeps its UID.
export type Listing = { id: number; number: number; at: number; title: string; duration?: number }
const utc = (t: number) =>
  new Date(t)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d+Z$/, 'Z')
const summary = (e: Listing) => e.title + ' · Episode ' + e.number
const finish = (e: Listing) => e.at + (e.duration || 30) * 60000
export function googleEvent(e: Listing) {
  return (
    'https://calendar.google.com/calendar/render?' +
    new URLSearchParams({
      action: 'TEMPLATE',
      text: summary(e),
      dates: utc(e.at) + '/' + utc(finish(e)),
      details: 'https://anilist.co/anime/' + e.id,
    })
  )
}
function fold(line: string) {
  let length = 0,
    out = ''
  for (const ch of Array.from(line)) {
    const size = Buffer.byteLength(ch)
    if (length + size > 75) {
      out += '\r\n '
      length = 1
    }
    out += ch
    length += size
  }
  return out
}
export function calendar(events: Listing[], updated: number) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AnimeSchedule//Airings//EN',
    'CALSCALE:GREGORIAN',
  ]
  const seen = new Set<string>()
  for (const e of events) {
    const uid = e.id + '-' + e.number + '@anime-schedule-web-silk.vercel.app'
    if (seen.has(uid)) continue
    seen.add(uid)
    lines.push(
      'BEGIN:VEVENT',
      'UID:' + uid,
      'DTSTAMP:' + utc(updated),
      'LAST-MODIFIED:' + utc(updated),
      'DTSTART:' + utc(e.at),
      'DTEND:' + utc(finish(e)),
      'SUMMARY:' +
        summary(e)
          .replace(/([\\;,])/g, '\\$1')
          .replace(/\r\n?|\n/g, '\\n'),
      'URL:https://anilist.co/anime/' + e.id,
      'END:VEVENT',
    )
  }
  return [...lines, 'END:VCALENDAR', ''].map(fold).join('\r\n')
}
