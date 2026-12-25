// Run from frontend after npm run build: node --test tests/catalog.test.mjs
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import test from 'node:test'
import next from 'next'

async function listen(server) {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return 'http://127.0.0.1:' + server.address().port
}

test('production catalog stays consistent across daily syncs', async (t) => {
  let active = 1
  let scenario = 'normal'
  const db = createServer((req, res) => {
    const { pathname, searchParams } = new URL(req.url, 'http://localhost')
    res.setHeader('Content-Type', 'application/json')
    if (pathname.endsWith('/dataset_versions')) {
      res.end(JSON.stringify({ id: active, activated_at: 'version-' + active }))
      return
    }
    const id = Number(searchParams.get('dataset_version_id')?.slice(3))
    const offset = Number(searchParams.get('offset'))
    let rows = [{ anime_id: id, title: 'Title ' + id }]
    let count = 1
    if (pathname.endsWith('/airing_schedule')) {
      rows = [{ anime_id: id, episode: 1, airing_at: '2026-12-26T08:00:00Z', total_episodes: 1 }]
      if (scenario === 'rollover') {
        active++
        scenario = 'normal'
      } else if (scenario === 'prune') {
        count = 2
        active++
        scenario = 'normal'
      } else if (scenario === 'empty' || id !== active) {
        rows = []
        count = 0
      }
    } else if (pathname.endsWith('/animes_active')) {
      rows = []
      count = 0
    }
    res.setHeader('Content-Range', (rows.length ? offset + '-' + offset : '*') + '/' + count)
    res.end(JSON.stringify(rows))
  })
  process.env.SUPABASE_URL = await listen(db)
  process.env.SUPABASE_SERVICE_KEY = 'local-fixture'
  const app = next({ dev: false })
  t.after(async () => {
    db.close()
    await app.close()
  })
  await app.prepare()
  const server = createServer(app.getRequestHandler())
  const url = (await listen(server)) + '/api/catalog'
  t.after(() => server.close())

  async function check(expected) {
    const res = await fetch(url)
    assert.equal(res.status, 200)
    assert.match(res.headers.get('cache-control'), /no-store/)
    const body = await res.json()
    assert.equal(body.updated, 'version-' + expected)
    assert.deepEqual(body.titles.map(row => row.anime_id), [expected])
    assert.deepEqual(body.times.map(row => row[0]), [expected])
  }
  await check(1)
  active = 2
  await check(2)
  scenario = 'rollover'
  await check(3)
  scenario = 'prune'
  await check(4)
  scenario = 'empty'
  assert.equal((await fetch(url)).status, 503)
  const archive = await fetch(url + '?year=2001')
  assert.equal(archive.status, 200)
  assert.deepEqual((await archive.json()).times, [])
})
