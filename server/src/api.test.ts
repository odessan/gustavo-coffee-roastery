import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { after, before as setUp, test } from 'node:test'
import type { AdminCategory, AdminOrder, AdminProduct, StockEntry, StoreSettings } from '@/types'
import { hashPassword } from './auth.ts'
import { admins, client, sessions } from './db.ts'

const base = process.env.API_URL ?? 'http://127.0.0.1:3001/api'
const email = `smoke-${randomBytes(4).toString('hex')}@example.test`
const password = randomBytes(18).toString('base64url')
let cookie = ''

async function call<T>(path: string, method = 'GET', body?: unknown, headers: Record<string, string> = {}): Promise<{ status: number; data: T; res: Response }> {
  const res = await fetch(base + path, {
    method,
    headers: { 'content-type': 'application/json', cookie, ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  return { status: res.status, data: res.status === 204 ? (undefined as T) : await res.json(), res }
}

setUp(async () => {
  await admins.insertOne({ email, password: await hashPassword(password) })
  const signIn = await call<{ email: string }>('/admin/session', 'POST', { email, password, keep: false })
  assert.equal(signIn.status, 200)
  cookie = signIn.res.headers.get('set-cookie')!.split(';')[0]
})

after(async () => {
  await admins.deleteOne({ email })
  await sessions.deleteMany({ email })
  await client.close()
})

test('admin routes need a signed-in admin; wrong passwords are rate-limited', async () => {
  const signedOut = { cookie: '' }
  assert.equal((await call('/admin/products', 'GET', undefined, signedOut)).status, 401)
  assert.equal((await call('/admin/reset', 'POST', undefined, signedOut)).status, 401)
  assert.equal((await call('/admin/session', 'GET', undefined, signedOut)).status, 401)
  assert.deepEqual((await call('/admin/session')).data, { email })

  const stranger = `nobody-${randomBytes(4).toString('hex')}@example.test`
  for (let i = 0; i < 5; i++) assert.equal((await call('/admin/session', 'POST', { email: stranger, password: 'wrong-password' }, signedOut)).status, 401)
  assert.equal((await call('/admin/session', 'POST', { email: stranger, password: 'wrong-password' }, signedOut)).status, 429)
})

test('writes from another site are blocked', async () => {
  const res = await call('/admin/stock', 'POST', { moves: [], reason: 'x' }, { origin: 'https://evil.example' })
  assert.equal(res.status, 403)
})

test('public catalog lists only live coffees with a category', async () => {
  const { data } = await call<AdminProduct[]>('/products')
  assert.ok(data.length > 0)
  assert.ok(data.every((p) => p.status === 'live' && p.category))
  assert.ok(data.every((p) => !('_id' in p) && !('position' in p)))
})

test('product save validates, keeps order, rejects a taken web address', async () => {
  const before = (await call<AdminProduct[]>('/admin/products')).data
  const copy = { ...before[0], slug: 'smoke-test-coffee', name: 'Smoke test', status: 'draft' }

  assert.equal((await call('/admin/products', 'POST', { product: { ...copy, sizes: 'nope' } })).status, 400)
  assert.equal((await call('/admin/products', 'POST', { product: { ...copy, status: 'live', category: '' } })).status, 400)
  assert.equal((await call('/admin/products', 'POST', { product: { ...copy, slug: before[1].slug } })).status, 409)

  const created = await call<AdminProduct[]>('/admin/products', 'POST', { product: copy, at: 1 })
  assert.equal(created.status, 201)
  assert.equal(created.data[1].slug, 'smoke-test-coffee')

  const renamed = await call<AdminProduct[]>('/admin/products/smoke-test-coffee', 'PUT', { product: { ...copy, slug: 'smoke-test-2' } })
  assert.equal(renamed.data[1].slug, 'smoke-test-2')

  const after = await call<AdminProduct[]>('/admin/products/smoke-test-2', 'DELETE')
  assert.deepEqual(after.data.map((p) => p.slug), before.map((p) => p.slug))
})

test('stock refuses to go below zero, records moves, and undo restores them', async () => {
  const [p] = (await call<AdminProduct[]>('/admin/products')).data.filter((x) => x.sizes['200g'].stock !== undefined)
  const onHand = p.sizes['200g'].stock!

  const tooMany = await call<{ error: string }>('/admin/stock', 'POST', { moves: [{ slug: p.slug, size: '200g', delta: -(onHand + 1) }], reason: 'test' })
  assert.equal(tooMany.status, 400)
  assert.match(tooMany.data.error, new RegExp(`Only ${onHand} bags`))

  const added = await call<{ products: AdminProduct[]; history: StockEntry[]; ids: string[] }>('/admin/stock', 'POST', {
    moves: [{ slug: p.slug, size: '200g', delta: 3 }],
    reason: 'Smoke test',
  })
  assert.equal(added.data.products.find((x) => x.slug === p.slug)!.sizes['200g'].stock, onHand + 3)
  assert.equal(added.data.history[0].id, added.data.ids[0])

  const undone = await call<{ products: AdminProduct[]; history: StockEntry[] }>('/admin/stock/undo', 'POST', { ids: added.data.ids })
  assert.equal(undone.data.products.find((x) => x.slug === p.slug)!.sizes['200g'].stock, onHand)
  assert.ok(!undone.data.history.some((e) => added.data.ids.includes(e.id)))
})

test('categories cannot drop one that still has coffees', async () => {
  const cats = (await call<AdminCategory[]>('/admin/categories')).data
  assert.equal((await call('/admin/categories', 'PUT', { categories: cats.slice(1) })).status, 400)
  assert.deepEqual((await call('/admin/categories', 'PUT', { categories: cats })).data, cats)
})

test('settings reject a bad email and trim what they save', async () => {
  const saved = (await call<StoreSettings>('/admin/settings')).data
  const bad = await call<{ error: string }>('/admin/settings', 'PUT', { settings: { ...saved, email: 'not-an-email' } })
  assert.equal(bad.status, 400)
  assert.equal((await call('/admin/settings', 'PUT', { settings: { ...saved, notices: 'nope' } })).status, 400)
  assert.deepEqual((await call('/admin/settings')).data, saved)

  const trimmed = await call<StoreSettings>('/admin/settings', 'PUT', { settings: { ...saved, name: `  ${saved.name}  ` } })
  assert.equal(trimmed.status, 200)
  assert.equal(trimmed.data.name, saved.name)
  assert.deepEqual((await call('/admin/settings')).data, saved)
})

test('packing an order takes its stock and logs it; moving it back to paid returns it', async () => {
  const products = (await call<AdminProduct[]>('/admin/products')).data
  const counted = (o: AdminOrder) => o.lines.every((l) => products.find((p) => p.slug === l.slug)?.sizes[l.size].stock !== undefined)
  const order = (await call<AdminOrder[]>('/admin/orders')).data.find((o) => o.status === 'paid' && counted(o))
  assert.ok(order, 'needs a paid sample order')
  const [line] = order.lines
  const qty = order.lines.filter((l) => l.slug === line.slug && l.size === line.size).reduce((n, l) => n + l.qty, 0)
  const onHand = async () => (await call<AdminProduct[]>('/admin/products')).data.find((p) => p.slug === line.slug)!.sizes[line.size].stock
  const before = await onHand()
  const start = new Date().toISOString()
  const status = (status: string) => call<AdminOrder[]>('/admin/orders/status', 'POST', { changes: [{ id: order.id, status }] })

  try {
    assert.equal((await status('lost')).status, 400)
    assert.equal((await call('/admin/orders/status', 'POST', { changes: [{ id: 'GCR-nope', status: 'packed' }] })).status, 404)

    const packed = await status('packed')
    assert.equal(packed.data.find((o) => o.id === order.id)!.status, 'packed')
    assert.equal(await onHand(), before! - qty)
    const log = (await call<StockEntry[]>('/admin/stock')).data
    assert.ok(log.some((e) => e.slug === line.slug && e.size === line.size && e.delta === -line.qty && e.reason === `Order ${order.id} packed`))

    const back = await status('paid')
    assert.deepEqual(back.data.find((o) => o.id === order.id), order)
    assert.equal(await onHand(), before)
    assert.ok((await call<StockEntry[]>('/admin/stock')).data.some((e) => e.reason === `Order ${order.id} moved back to paid`))
  } finally {
    await status('paid')
    const ids = (await call<StockEntry[]>('/admin/stock')).data.filter((e) => e.at >= start && e.reason.startsWith(`Order ${order.id} `)).map((e) => e.id)
    if (ids.length) await call('/admin/stock/undo', 'POST', { ids })
  }
  assert.equal(await onHand(), before)
})

test('unknown routes and broken JSON get JSON errors', async () => {
  assert.equal((await call('/nope')).status, 404)
  const res = await fetch(base + '/admin/stock', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{' })
  assert.equal(res.status, 400)
})

test('signing out ends the session', async () => {
  const signIn = await call('/admin/session', 'POST', { email, password, keep: true })
  const other = signIn.res.headers.get('set-cookie')!
  assert.match(other, /HttpOnly/i)
  assert.match(other, /SameSite=Strict/i)
  const second = { cookie: other.split(';')[0] }
  assert.equal((await call('/admin/session', 'DELETE', undefined, second)).status, 204)
  assert.equal((await call('/admin/products', 'GET', undefined, second)).status, 401)
  assert.equal((await call('/admin/products')).status, 200)
})
