import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { after, before as setUp, test } from 'node:test'
import type { AdminReview, OwnReview, Review } from '@/types'
import { client } from '../config/db.ts'
import { admins, sessions } from '../models/admin.ts'
import { customerSessions, customers } from '../models/customer.ts'
import { orders } from '../models/order.ts'
import { reviews } from '../models/review.ts'
import { hashPassword } from '../utils/password.ts'

const base = process.env.API_URL ?? 'http://127.0.0.1:3001/api'
const tag = `smoke-${randomBytes(4).toString('hex')}`
const password = randomBytes(18).toString('base64url')
let admin = ''
let buyer = ''
let other = ''

async function call<T>(path: string, method = 'GET', body?: unknown, cookie = ''): Promise<{ status: number; data: T; res: Response }> {
  const res = await fetch(base + path, { method, headers: { 'content-type': 'application/json', cookie }, body: body === undefined ? undefined : JSON.stringify(body) })
  return { status: res.status, data: await res.json(), res }
}
const cookieOf = (res: Response) => res.headers.get('set-cookie')!.split(';')[0]
const signUp = async (who: string) => cookieOf((await call('/accounts', 'POST', { name: 'Test Shopper', email: `${tag}-${who}@example.test`, password })).res)
const shown = async () => (await call<Review[]>(`/reviews/${tag}`)).data
const send = (body: object, cookie: string) => call<OwnReview>('/account/reviews', 'POST', { slug: tag, rating: 4, text: ' Sweet and clean ', ...body }, cookie)

setUp(async () => {
  await admins.insertOne({ email: `${tag}@example.test`, password: await hashPassword(password) })
  admin = cookieOf((await call('/admin/session', 'POST', { email: `${tag}@example.test`, password, keep: false })).res)
  buyer = await signUp('buyer')
  other = await signUp('other')
  const account = (await customers.findOne({ email: `${tag}-buyer@example.test` }))!._id
  await orders.insertOne({
    id: tag,
    account,
    placedAt: new Date().toISOString(),
    status: 'shipped',
    customer: { name: 'Test Shopper', city: 'Testville', orderNumber: 1 },
    lines: [{ slug: tag, name: 'Test Coffee', image: '', size: '200g', grind: 'whole-bean', qty: 1, price: 1 }],
    history: {},
  })
})

after(async () => {
  const made = await customers.find({ email: { $regex: `^${tag}` } }).toArray()
  await customerSessions.deleteMany({ customer: { $in: made.map((c) => c._id) } })
  await customers.deleteMany({ email: { $regex: `^${tag}` } })
  await reviews.deleteMany({ slug: tag })
  await orders.deleteMany({ id: tag })
  await admins.deleteMany({ email: `${tag}@example.test` })
  await sessions.deleteMany({ email: `${tag}@example.test` })
  await client.close()
})

test('only a signed-in buyer with a delivered order can review', async () => {
  assert.equal((await send({}, '')).status, 401)
  assert.equal((await send({}, buyer)).status, 403, 'not delivered yet')
  await orders.updateOne({ id: tag }, { $set: { status: 'delivered' } })
  assert.equal((await send({}, other)).status, 403, 'someone else')
  for (const bad of [{ rating: 0 }, { rating: 6 }, { rating: 4.5 }, { rating: '5' }, { text: ' ' }, { text: 'x'.repeat(601) }, { slug: { $ne: '' } }])
    assert.equal((await send(bad, buyer)).status, 400, JSON.stringify(bad).slice(0, 40))
})

test('a review waits for approval, shows with a first name only, and can be hidden again', async () => {
  const sent = await send({ status: 'live' }, buyer)
  assert.equal(sent.status, 201)
  assert.deepEqual(sent.data, { slug: tag, rating: 4, text: 'Sweet and clean', live: false })
  assert.equal((await send({}, buyer)).status, 409, 'one review per coffee')
  assert.deepEqual(await shown(), [])

  const inAdmin = (await call<AdminReview[]>('/admin/reviews', 'GET', undefined, admin)).data.find((r) => r.slug === tag)!
  assert.deepEqual([inAdmin.status, inAdmin.coffee, inAdmin.order, 'account' in inAdmin], ['waiting', 'Test Coffee', tag, false])
  const path = `/admin/reviews/${inAdmin.id}`
  assert.equal((await call(path, 'PUT', { status: 'live' }, buyer)).status, 401)
  assert.equal((await call(path, 'PUT', { status: 'nope' }, admin)).status, 400)
  assert.equal((await call('/admin/reviews/gone', 'PUT', { status: 'live' }, admin)).status, 404)

  assert.equal((await call(path, 'PUT', { status: 'live' }, admin)).status, 200)
  const [review] = await shown()
  assert.deepEqual(Object.keys(review).sort(), ['at', 'id', 'name', 'rating', 'text'])
  assert.deepEqual([review.name, review.rating], ['Test', 4])
  assert.equal((await call<OwnReview[]>('/account/reviews', 'GET', undefined, buyer)).data[0].live, true)

  assert.equal((await call(path, 'PUT', { status: 'hidden' }, admin)).status, 200)
  assert.deepEqual(await shown(), [])
})
