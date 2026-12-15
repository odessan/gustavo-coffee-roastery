import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { after, before as setUp, test } from 'node:test'
import { isPast, splitEvents } from '@/lib/events'
import type { AdminEvent, ShopEvent } from '@/types'
import { client } from '../config/db.ts'
import { admins, sessions } from '../models/admin.ts'
import { eventPhotos, events } from '../models/event.ts'
import { hashPassword } from '../utils/password.ts'

const base = process.env.API_URL ?? 'http://127.0.0.1:3001/api'
const tag = `smoke-${randomBytes(4).toString('hex')}`
const email = `${tag}@example.test`
const password = randomBytes(18).toString('base64url')
const jpeg = `data:image/jpeg;base64,${Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]).toString('base64')}`
const uploaded: string[] = []
let cookie = ''

async function call<T>(path: string, method = 'GET', body?: unknown, as = cookie): Promise<{ status: number; data: T; res: Response }> {
  const res = await fetch(base + path, { method, headers: { 'content-type': 'application/json', cookie: as }, body: body === undefined ? undefined : JSON.stringify(body) })
  return { status: res.status, data: await res.json(), res }
}

async function upload() {
  const { status, data } = await call<{ id: string }>('/admin/event-photos', 'POST', { image: jpeg })
  assert.equal(status, 201)
  uploaded.push(data.id)
  return { id: data.id }
}

const draft = (over: Partial<AdminEvent> = {}) => ({ title: tag, startsOn: '', place: '', summary: '', photos: [], status: 'draft', ...over })
const full = async (over: Partial<AdminEvent> = {}) =>
  draft({ startsOn: '2020-01-02', place: 'Test place', summary: 'Test summary', cover: await upload(), status: 'live', ...over })
const create = (event: unknown) => call<AdminEvent & { error?: string }>('/admin/events', 'POST', { event })
const shop = async () => (await call<ShopEvent[]>('/events', 'GET', undefined, '')).data.filter((e) => e.title === tag)
const photoStatus = async (id: string) => (await fetch(`${base}/event-photos/${id}`)).status

setUp(async () => {
  await admins.insertOne({ email, password: await hashPassword(password) })
  const { status, res } = await call('/admin/session', 'POST', { email, password, keep: false })
  assert.equal(status, 200)
  cookie = res.headers.get('set-cookie')!.split(';')[0]
})

after(async () => {
  await events.deleteMany({ title: tag })
  await eventPhotos.deleteMany({ _id: { $in: uploaded } })
  await admins.deleteOne({ email })
  await sessions.deleteMany({ email })
  await client.close()
})

test('event admin routes need a signed-in admin', async () => {
  for (const [path, method] of [['/admin/events', 'GET'], ['/admin/events', 'POST'], ['/admin/events/x', 'PUT'], ['/admin/events/x', 'DELETE'], ['/admin/event-photos', 'POST']])
    assert.equal((await call(path, method, method === 'GET' ? undefined : {}, '')).status, 401, `${method} ${path}`)
})

test('a draft needs only a title and never shows on the shop', async () => {
  assert.equal((await create(draft({ title: ' ' }))).status, 400)
  const { status, data } = await create(draft())
  assert.equal(status, 201)
  assert.equal(data.slug, tag)
  assert.deepEqual(await shop(), [])
  assert.equal((await create(draft())).data.slug, `${tag}-2`, 'a second event with the same title gets its own address')
})

test('publishing needs every required field, and checks dates and the map link', async () => {
  for (const missing of ['startsOn', 'place', 'summary', 'cover']) {
    const { [missing as 'place']: _, ...event } = await full()
    assert.equal((await create(event)).status, 400, missing)
  }
  assert.equal((await create(await full({ startsOn: '2020-02-31' }))).status, 400)
  assert.equal((await create(await full({ endsOn: '2020-01-01' }))).status, 400)
  assert.equal((await create(await full({ mapUrl: 'javascript:alert(1)' }))).status, 400)
})

test('photos must be real JPEGs, at most six, and still on the server', async () => {
  const send = async (image: unknown) => (await call('/admin/event-photos', 'POST', { image })).status
  assert.equal(await send('data:image/jpeg;base64,PHNjcmlwdD4='), 400)
  assert.equal(await send(jpeg.replace('jpeg', 'svg+xml')), 400)
  assert.equal(await send(undefined), 400)
  const p = await upload()
  assert.equal((await create(draft({ photos: Array(7).fill(p) }))).status, 400)
  assert.equal((await create(draft({ photos: [{ id: 'gone' }] }))).status, 400)
})

test('a live event shows on the shop; removed photos and deleted events clean up', async () => {
  const extra = await upload()
  const event = await full({ photos: [extra] })
  const { status, data: saved } = await create(event)
  assert.equal(status, 201)
  const [shown] = await shop()
  assert.equal(shown.slug, saved.slug)
  assert.equal('status' in shown, false)
  assert.equal((await call<{ hasEvents: boolean }>('/store')).data.hasEvents, true)
  assert.equal(await eventPhotos.countDocuments({ _id: { $in: [event.cover!.id, extra.id] }, expiresAt: { $exists: false } }), 2)

  const res = await fetch(`${base}/event-photos/${extra.id}`)
  assert.equal(res.headers.get('content-type'), 'image/jpeg')
  assert.match(res.headers.get('cache-control')!, /immutable/)
  assert.equal((await res.arrayBuffer()).byteLength, 8)

  const path = `/admin/events/${saved.slug}`
  const renamed = await call<AdminEvent>(path, 'PUT', { event: { ...saved, photos: [], place: 'Elsewhere' } })
  assert.deepEqual([renamed.data.slug, renamed.data.place], [saved.slug, 'Elsewhere'])
  assert.deepEqual([await photoStatus(extra.id), await photoStatus(event.cover!.id)], [404, 200])

  assert.equal((await call(path, 'DELETE')).status, 200)
  assert.deepEqual(await shop(), [])
  assert.equal(await photoStatus(event.cover!.id), 404)
  assert.equal((await call(path, 'PUT', { event: draft() })).status, 404)
})

const event = (startsOn: string, endsOn?: string): ShopEvent => ({ slug: startsOn, title: 'x', startsOn, endsOn, place: '', summary: '', photos: [] })

test('an event is past from midnight in Jakarta after its last day', () => {
  const lastMinute = new Date('2026-03-10T16:59:00Z')
  const midnight = new Date('2026-03-10T17:00:00Z')
  assert.equal(isPast(event('2026-03-10'), lastMinute), false)
  assert.equal(isPast(event('2026-03-10'), midnight), true)
  assert.equal(isPast(event('2026-03-09', '2026-03-11'), midnight), false)
})

test('upcoming events run soonest first, past ones newest first', () => {
  const list = ['2026-01-01', '2026-05-01', '2026-02-01', '2026-04-01'].map((d) => event(d))
  const { upcoming, past } = splitEvents(list, new Date('2026-03-10T00:00:00Z'))
  assert.deepEqual(upcoming.map((e) => e.slug), ['2026-04-01', '2026-05-01'])
  assert.deepEqual(past.map((e) => e.slug), ['2026-02-01', '2026-01-01'])
})
