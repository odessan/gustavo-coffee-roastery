import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { after, before as setUp, test } from 'node:test'
import type { AdminCategory, AdminOrder, AdminProduct, Customer, PlacedOrder, SavedAddress, StockEntry, StoreSettings } from '@/types'
import { hashPassword } from './auth.ts'
import { admins, client, customerSessions, customers, orders, products, sessions } from './db.ts'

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

const shoppers = `shopper-${randomBytes(4).toString('hex')}`
const placed: string[] = []

after(async () => {
  await admins.deleteOne({ email })
  await sessions.deleteMany({ email })
  const made = await customers.find({ email: { $regex: `^${shoppers}` } }).toArray()
  await customerSessions.deleteMany({ customer: { $in: made.map((c) => c._id) } })
  await customers.deleteMany({ email: { $regex: `^${shoppers}` } })
  await orders.deleteMany({ id: { $in: placed } })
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

const as = (c: string) => ({ cookie: c })
const cookieOf = (res: Response, name: string) => res.headers.getSetCookie().find((c) => c.startsWith(`${name}=`))?.split(';')[0] ?? ''

async function signUp(tag: string, body: Record<string, unknown> = {}) {
  const who = { name: 'Test Shopper', email: `${shoppers}-${tag}@example.test`, password: 'long enough password', ...body }
  const res = await call<Customer>('/accounts', 'POST', who, as(''))
  return { ...res, who, cookie: cookieOf(res.res, 'gcr_customer') }
}

async function forSale() {
  const p = (await call<AdminProduct[]>('/products')).data.find((x) => x.sizes['200g'].on && x.sizes['200g'].price && (x.sizes['200g'].stock ?? 1) > 2)
  assert.ok(p, 'needs a live coffee with 200g in stock')
  return p
}

const form = (slug: string, extra: Record<string, unknown> = {}) => ({
  lines: [{ slug, size: '200g', grind: 'whole-bean', qty: 2, price: 1 }],
  contact: { email: `${shoppers}-guest@example.test`, phone: '0812 3456 7890' },
  address: { name: 'Test Shopper', street: 'Jl. Test 1', city: 'Testville', postal: '12345' },
  ...extra,
})

test('customers sign up, sign in and out; sessions never cross with admin', async () => {
  const up = await signUp('a')
  assert.equal(up.status, 201)
  assert.deepEqual(up.data, { name: 'Test Shopper', email: up.who.email })
  assert.match(up.res.headers.get('set-cookie')!, /HttpOnly/i)
  assert.deepEqual((await call('/session', 'GET', undefined, as(up.cookie))).data, up.data)
  assert.equal((await call('/admin/products', 'GET', undefined, as(up.cookie))).status, 401)
  assert.equal((await call('/session')).status, 401)

  assert.equal((await signUp('a')).status, 409)
  assert.equal((await signUp('short', { password: 'short' })).status, 400)
  assert.equal((await signUp('bad', { email: 'not-an-email' })).status, 400)

  assert.equal((await call('/session', 'DELETE', undefined, as(up.cookie))).status, 204)
  assert.equal((await call('/session', 'GET', undefined, as(up.cookie))).status, 401)
  assert.equal((await call('/account/orders', 'GET', undefined, as(up.cookie))).status, 401)

  const signIn = await call<Customer>('/session', 'POST', { email: up.who.email.toUpperCase(), password: up.who.password }, as(''))
  assert.equal(signIn.status, 200)
  for (let i = 0; i < 5; i++) assert.equal((await call('/session', 'POST', { email: up.who.email, password: 'wrong password' }, as(''))).status, 401)
  assert.equal((await call('/session', 'POST', { email: up.who.email, password: up.who.password }, as(''))).status, 429)
})

test('wishlist merges the signed-out list on sign-up and saves through the account', async () => {
  const up = await signUp('w', { wishlist: ['peach-jelly', 'NOT A SLUG'] })
  const c = as(up.cookie)
  assert.deepEqual((await call('/account/wishlist', 'GET', undefined, c)).data, ['peach-jelly'])
  assert.deepEqual((await call('/account/wishlist', 'PUT', { slug: 'sweet-iced-tea', saved: true }, c)).data, ['sweet-iced-tea', 'peach-jelly'])
  assert.deepEqual((await call('/account/wishlist', 'PUT', { slug: 'peach-jelly', saved: false }, c)).data, ['sweet-iced-tea'])
  assert.equal((await call('/account/wishlist', 'PUT', { slug: 'x', saved: 'yes' }, c)).status, 400)
  assert.equal((await call('/account/wishlist', 'GET', undefined, as(''))).status, 401)
})

test('checkout prices from the database, checks stock and validates the form', async () => {
  const p = await forSale()
  const res = await call<PlacedOrder>('/orders', 'POST', form(p.slug), as(''))
  assert.equal(res.status, 201)
  placed.push(res.data.id)
  assert.match(res.data.id, /^GCR-\d{4,}$/)
  assert.equal(res.data.status, 'pending')
  assert.equal(res.data.lines[0].price, p.sizes['200g'].price)
  assert.equal(res.data.total, p.sizes['200g'].price! * 2)

  assert.equal((await call('/orders', 'POST', form('no-such-coffee'), as(''))).status, 409)
  assert.equal((await call('/orders', 'POST', form(p.slug, { lines: [{ slug: p.slug, size: '200g', grind: 'whole-bean', qty: 11 }] }), as(''))).status, 400)
  assert.equal((await call('/orders', 'POST', form(p.slug, { contact: { email: 'nope', phone: '0812 3456 7890' } }), as(''))).status, 400)
  assert.equal((await call('/orders', 'POST', form(p.slug, { address: { name: 'A' } }), as(''))).status, 400)

  const was = p.sizes['200g'].stock
  await products.updateOne({ slug: p.slug }, { $set: { 'sizes.200g.stock': 1 } })
  try {
    const short = await call<{ error: string }>('/orders', 'POST', form(p.slug), as(''))
    assert.equal(short.status, 409)
    assert.match(short.data.error, /Only 1 bags/)
  } finally {
    await products.updateOne({ slug: p.slug }, was === undefined ? { $unset: { 'sizes.200g.stock': '' } } : { $set: { 'sizes.200g.stock': was } })
  }
})

test('only the buyer can open an order; signed-in orders land in the account and save the address', async () => {
  const p = await forSale()
  const guest = await call<PlacedOrder>('/orders', 'POST', form(p.slug), as(''))
  placed.push(guest.data.id)
  const guestCookie = cookieOf(guest.res, 'gcr_guest')
  assert.ok(guestCookie)
  assert.equal((await call(`/orders/${guest.data.id}`, 'GET', undefined, as(guestCookie))).status, 200)
  assert.equal((await call(`/orders/${guest.data.id}`, 'GET', undefined, as(''))).status, 404)
  assert.equal((await call(`/orders/${guest.data.id}`, 'GET', undefined, as('gcr_guest=someone-else'))).status, 404)

  const up = await signUp('o')
  const mine = await call<PlacedOrder>('/orders', 'POST', form(p.slug, { contact: { email: up.who.email, phone: '0812 1111 2222' } }), as(up.cookie))
  placed.push(mine.data.id)
  assert.equal((await call(`/orders/${mine.data.id}`, 'GET', undefined, as(up.cookie))).status, 200)
  assert.equal((await call(`/orders/${mine.data.id}`, 'GET', undefined, as((await signUp('x')).cookie))).status, 404)
  assert.deepEqual((await call<PlacedOrder[]>('/account/orders', 'GET', undefined, as(up.cookie))).data.map((o) => o.id), [mine.data.id])
  assert.deepEqual((await call<SavedAddress[]>('/account/addresses', 'GET', undefined, as(up.cookie))).data, [
    { name: 'Test Shopper', street: 'Jl. Test 1', city: 'Testville', postal: '12345', phone: '0812 1111 2222' },
  ])
})

test('unpaid orders show in admin, can only be cancelled, and reopen as awaiting payment', async () => {
  const p = await forSale()
  const order = (await call<PlacedOrder>('/orders', 'POST', form(p.slug), as(''))).data
  placed.push(order.id)
  const inAdmin = (await call<AdminOrder[]>('/admin/orders')).data.find((o) => o.id === order.id)
  assert.ok(inAdmin)
  assert.equal(inAdmin.status, 'pending')
  assert.equal(inAdmin.email, `${shoppers}-guest@example.test`)
  assert.ok(!('guest' in inAdmin) && !('account' in inAdmin))

  const status = (s: string) => call<AdminOrder[] & { error?: string }>('/admin/orders/status', 'POST', { changes: [{ id: order.id, status: s }] })
  assert.equal((await status('packed')).status, 409)
  assert.equal((await status('paid')).status, 409)
  assert.equal((await status('cancelled')).data.find((o) => o.id === order.id)!.status, 'cancelled')
  const reopened = (await status('pending')).data.find((o) => o.id === order.id)!
  assert.equal(reopened.status, 'pending')
  assert.deepEqual(Object.keys(reopened.history), ['pending'])
})

test('guest tracking answers the same for a wrong number and a wrong contact, and is rate-limited', async () => {
  const p = await forSale()
  const order = (await call<PlacedOrder>('/orders', 'POST', form(p.slug), as(''))).data
  placed.push(order.id)
  const track = (number: string, contact: string) => call<PlacedOrder & { error?: string }>('/orders/track', 'POST', { number, contact }, as(''))

  assert.equal((await track(` #${order.id.toLowerCase()} `, `${shoppers}-GUEST@example.test`)).data.id, order.id)
  assert.equal((await track(order.id, '+62 812-3456-7890')).data.id, order.id)
  const wrongContact = await track(order.id, `${shoppers}-other@example.test`)
  const wrongNumber = await track('GCR-99999999', `${shoppers}-guest@example.test`)
  assert.equal(wrongContact.status, 404)
  assert.deepEqual(wrongContact.data, wrongNumber.data)

  const stranger = `${shoppers}-${randomBytes(3).toString('hex')}@example.test`
  for (let i = 0; i < 10; i++) assert.equal((await track(`GCR-${randomBytes(3).toString('hex')}`, stranger)).status, 404)
  assert.equal((await track(order.id, stranger)).status, 429)
})
