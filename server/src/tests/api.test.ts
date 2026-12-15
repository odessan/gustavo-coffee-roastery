import assert from 'node:assert/strict'
import { createHash, createHmac, randomBytes } from 'node:crypto'
import { after, before as setUp, test } from 'node:test'
import type { AdminCategory, AdminInquiry, AdminOrder, AdminProduct, Customer, PlacedOrder, SavedAddress, ShippingArea, ShippingQuote, StockEntry, StoreSettings } from '@/types'
import { client } from '../config/db.ts'
import { admins, sessions } from '../models/admin.ts'
import { customerSessions, customers } from '../models/customer.ts'
import { inquiries } from '../models/inquiry.ts'
import { limits } from '../models/limit.ts'
import { orders } from '../models/order.ts'
import { products } from '../models/product.ts'
import { resets } from '../models/reset.ts'
import { sameOrigin } from '../middlewares/same-origin.ts'
import { api } from '../routes/index.ts'
import { hashPassword } from '../utils/password.ts'
import { lists } from '../models/list.ts'
import { claimSheetDay, sheetDue } from '../services/roast-sheet.ts'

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
  await limits.deleteMany({})
  await admins.insertOne({ email, password: await hashPassword(password) })
  const signIn = await call<{ email: string }>('/admin/session', 'POST', { email, password, keep: false })
  assert.equal(signIn.status, 200)
  cookie = signIn.res.headers.get('set-cookie')!.split(';')[0]
})

const shoppers = `shopper-${randomBytes(4).toString('hex')}`
const resetAdmin = `reset-admin-${randomBytes(4).toString('hex')}@example.test`
const placed: string[] = []

after(async () => {
  await admins.deleteOne({ email })
  await sessions.deleteMany({ email })
  const made = await customers.find({ email: { $regex: `^${shoppers}` } }).toArray()
  await customerSessions.deleteMany({ customer: { $in: made.map((c) => c._id) } })
  await customers.deleteMany({ email: { $regex: `^${shoppers}` } })
  await orders.deleteMany({ id: { $in: placed } })
  await inquiries.deleteMany({ email: { $regex: `^${shoppers}` } })
  await resets.deleteMany({ email: { $in: [email, resetAdmin] } })
  await resets.deleteMany({ email: { $regex: `^${shoppers}` } })
  await admins.deleteOne({ email: resetAdmin })
  await sessions.deleteMany({ email: resetAdmin })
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
  const stored = await limits.find({ _id: { $regex: '^admin-sign-in\\|' } }).toArray()
  assert.equal(stored.find((l) => l._id.endsWith(`|${stranger}`))?.count, 5, 'the lockout is kept in the database, so a restart keeps it')
})

test('every admin route refuses signed-out visitors and customers', async () => {
  const open = ['/admin/session', '/admin/password-reset', '/admin/password']
  const routes: { method: string; path: string }[] = []
  const walk = (stack: { route?: { path: string; methods: Record<string, boolean> }; handle?: { stack?: unknown[] } }[]) => {
    for (const layer of stack) {
      if (layer.route) for (const method of Object.keys(layer.route.methods)) routes.push({ method: method.toUpperCase(), path: layer.route.path })
      else if (layer.handle?.stack) walk(layer.handle.stack as typeof stack)
    }
  }
  walk(api.stack as Parameters<typeof walk>[0])
  const guarded = routes.filter((r) => r.path.startsWith('/admin/') && !open.includes(r.path))
  assert.ok(guarded.length >= 15, `found only ${guarded.length} admin routes`)

  const signUp = await call('/accounts', 'POST', { name: 'Not Admin', email: `${shoppers}-not-admin@example.test`, password: 'customer-password' }, { cookie: '' })
  assert.equal(signUp.status, 201)
  const customer = signUp.res.headers.get('set-cookie')!.split(';')[0]

  for (const who of ['', customer]) {
    for (const r of guarded) {
      const { status } = await call(r.path.replace(/:\w+/g, 'x'), r.method, r.method === 'GET' ? undefined : {}, { cookie: who })
      assert.equal(status, 401, `${r.method} ${r.path} as ${who ? 'customer' : 'signed out'}`)
    }
  }
})

test('writes from another site are blocked', async () => {
  const res = await call('/admin/stock', 'POST', { moves: [], reason: 'x' }, { origin: 'https://evil.example' })
  assert.equal(res.status, 403)
})

const adminSite = process.env.ADMIN_URL ? new URL(process.env.ADMIN_URL).origin : undefined
const needsAdminUrl = { skip: adminSite ? false : 'set ADMIN_URL (same as the API) to test the admin site origin' }

test('the admin site can write to the admin API', needsAdminUrl, async () => {
  const res = await call('/admin/stock', 'POST', { moves: [], reason: 'x' }, { origin: adminSite! })
  assert.notEqual(res.status, 403)
})

test('in production the admin API refuses every origin but the admin site', needsAdminUrl, () => {
  const status = (path: string, origin?: string, method = 'GET') => {
    const req = { method, path, get: (name: string) => (name === 'origin' ? origin : '127.0.0.1:3001') }
    try {
      sameOrigin(req as never, {} as never, () => {})
      return 200
    } catch (err) {
      return (err as { status: number }).status
    }
  }
  const was = process.env.NODE_ENV
  process.env.NODE_ENV = 'production'
  try {
    assert.equal(status('/admin/orders', 'https://shop.example'), 403)
    assert.equal(status('/ADMIN/orders', 'https://shop.example'), 403)
    assert.equal(status('/admin/session', 'https://evil.example', 'POST'), 403)
    assert.equal(status('/admin/orders', adminSite), 200)
    assert.equal(status('/admin/stock', adminSite, 'POST'), 200)
    assert.equal(status('/admin/orders'), 200)
    assert.equal(status('/products', 'https://shop.example'), 200)
  } finally {
    if (was === undefined) delete process.env.NODE_ENV
    else process.env.NODE_ENV = was
  }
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

test('product save checks brew recipes and keeps only filled-in values', async () => {
  const copy = { ...(await call<AdminProduct[]>('/admin/products')).data[0], slug: 'smoke-recipes', name: 'Smoke recipes', status: 'draft' }
  assert.equal((await call('/admin/products', 'POST', { product: { ...copy, recipes: { Espresso: { dose: '18 g' } } } })).status, 400)
  assert.equal((await call('/admin/products', 'POST', { product: { ...copy, recipes: { V60: { dose: 18 } } } })).status, 400)
  assert.equal((await call('/admin/products', 'POST', { product: { ...copy, roastedOn: 5 } })).status, 400)

  const recipes = { V60: { dose: ' 15 g ', water: '' }, Kalita: { time: '  ' } }
  const saved = await call<AdminProduct[]>('/admin/products', 'POST', { product: { ...copy, roastedOn: ' test date ', recipes } })
  assert.equal(saved.status, 201)
  const p = saved.data.find((x) => x.slug === 'smoke-recipes')!
  assert.equal(p.roastedOn, 'test date')
  assert.deepEqual(p.recipes, { V60: { dose: '15 g' } })
  await call('/admin/products/smoke-recipes', 'DELETE')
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
  assert.equal(undone.data.history.find((e) => e.id === added.data.ids[0])!.undone, true)
  assert.ok(undone.data.history.some((e) => e.reason === 'Undo: Smoke test' && e.delta === -3))
  const again = await call<{ products: AdminProduct[] }>('/admin/stock/undo', 'POST', { ids: added.data.ids })
  assert.equal(again.data.products.find((x) => x.slug === p.slug)!.sizes['200g'].stock, onHand)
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

test('the public store contact follows Settings and shows nothing else', async () => {
  const saved = (await call<StoreSettings>('/admin/settings')).data
  try {
    await call('/admin/settings', 'PUT', { settings: { ...saved, whatsapp: '0812 0000 0000' } })
    const { status, data } = await call<Record<string, unknown>>('/store')
    assert.equal(status, 200)
    const { name, email, days, shipOffFrom, shipOff } = saved
    const hasEvents = (await call<unknown[]>('/events')).data.length > 0
    assert.deepEqual(data, JSON.parse(JSON.stringify({ name, email, whatsapp: '0812 0000 0000', days, shipOffFrom, shipOff, hasEvents })))
  } finally {
    await call('/admin/settings', 'PUT', { settings: saved })
  }
})

test('the store discount, or a coffee\'s own, prices the shop, struck through from the regular price', async () => {
  const saved = (await call<StoreSettings>('/admin/settings')).data
  const admin = (await call<AdminProduct[]>('/admin/products')).data.find((x) => x.status === 'live' && x.sizes['200g'].on && (x.sizes['200g'].price ?? 0) > 0)!
  const regular = admin.sizes['200g'].price!
  const shop = async () => (await call<AdminProduct[]>('/products')).data.find((x) => x.slug === admin.slug)!.sizes['200g']
  try {
    assert.equal((await call('/admin/settings', 'PUT', { settings: { ...saved, discount: 91 } })).status, 400)
    await call('/admin/settings', 'PUT', { settings: { ...saved, discount: 10 } })
    assert.deepEqual([(await shop()).price, (await shop()).oldPrice], [Math.round(regular * 0.9), regular])
    await call('/admin/settings', 'PUT', { settings: { ...saved, discount: 0 } })
    assert.deepEqual([(await shop()).price, (await shop()).oldPrice], [regular, undefined])
    const own = (discount?: number) => call(`/admin/products/${admin.slug}`, 'PUT', { product: { ...admin, discount } })
    assert.equal((await own(91)).status, 400)
    await own(20)
    assert.deepEqual([(await shop()).price, (await shop()).oldPrice], [Math.round(regular * 0.8), regular])
    await call('/admin/settings', 'PUT', { settings: { ...saved, discount: 10 } })
    await own(0)
    assert.deepEqual([(await shop()).price, (await shop()).oldPrice], [regular, undefined])
  } finally {
    await call(`/admin/products/${admin.slug}`, 'PUT', { product: admin })
    await call('/admin/settings', 'PUT', { settings: saved })
  }
})

test('every API answer carries the security headers and is never cached', async () => {
  for (const path of ['/health', '/products', '/admin/products', '/nope']) {
    const { res } = await call(path, 'GET', undefined, { cookie: '' })
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff')
    assert.equal(res.headers.get('x-frame-options'), 'DENY')
    assert.match(res.headers.get('content-security-policy') ?? '', /frame-ancestors 'none'/)
    assert.equal(res.headers.get('cache-control'), 'no-store')
  }
})

test('unknown routes and broken JSON get JSON errors', async () => {
  assert.equal((await call('/nope')).status, 404)
  const res = await fetch(base + '/admin/stock', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{' })
  assert.equal(res.status, 400)
})

test('wholesale inquiries save from the shop, are validated, and list for admin only', async () => {
  const signedOut = { cookie: '' }
  const from = `${shoppers}-wholesale@example.test`
  assert.equal((await call('/wholesale', 'POST', { name: ' ', email: from }, signedOut)).status, 400)
  assert.equal((await call('/wholesale', 'POST', { name: 'Rani', email: 'not-an-email' }, signedOut)).status, 400)
  assert.equal((await call('/wholesale', 'POST', { name: 'Rani', email: from, notes: 5 }, signedOut)).status, 400)
  assert.equal((await call('/wholesale', 'POST', { name: 'Rani', email: from, city: 'x'.repeat(201) }, signedOut)).status, 400)
  const sent = { name: ' Rani ', company: 'Kopi Satu', email: from, phone: '0812 3456 789', city: 'Jakarta', volume: '10–30 kg', notes: 'Opening in March' }
  assert.equal((await call('/wholesale', 'POST', sent, signedOut)).status, 204)

  assert.equal((await call('/admin/wholesale', 'GET', undefined, signedOut)).status, 401)
  const { data } = await call<AdminInquiry[]>('/admin/wholesale')
  const mine = data.find((i) => i.email === from)
  assert.ok(mine?.id && !Number.isNaN(Date.parse(mine.at)))
  assert.equal(mine.name, 'Rani')
  assert.equal(mine.businessType, undefined)
  assert.equal(mine.notes, 'Opening in March')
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

let area: ShippingArea
let option = ''

const form = (slug: string, extra: Record<string, unknown> = {}) => ({
  lines: [{ slug, size: '200g', grind: 'whole-bean', qty: 2, price: 1 }],
  contact: { email: `${shoppers}-guest@example.test`, phone: '0812 3456 7890' },
  address: { name: 'Test Shopper', street: 'Jl. Test 1', city: 'Testville', postal: '12345', area },
  option,
  ...extra,
})

test('shipping searches areas, quotes couriers for the cart and charges the pick with the order', async () => {
  const p = await forSale()
  assert.equal((await call('/shipping/areas?q=ab')).status, 400)
  const areas = await call<ShippingArea[]>('/shipping/areas?q=11460')
  assert.equal(areas.status, 200)
  area = areas.data[0]
  assert.ok(area && area.id > 0 && area.label)
  const lines = form(p.slug).lines
  assert.equal((await call('/shipping/quote', 'POST', { lines, area: { id: 0, label: 'x' } })).status, 400)
  const q = await call<ShippingQuote>('/shipping/quote', 'POST', { lines, area })
  assert.equal(q.status, 200)
  assert.ok(q.data.options.length && q.data.options.every((o) => o.cost > 0))
  const pick = q.data.options[0]
  option = pick.id

  assert.equal((await call('/orders', 'POST', form(p.slug, { option: 'nope:NONE' }), as(''))).status, 409)
  assert.equal((await call('/orders', 'POST', form(p.slug, { option: undefined }), as(''))).status, 400)
  const res = await call<PlacedOrder>('/orders', 'POST', form(p.slug), as(''))
  assert.equal(res.status, 201)
  placed.push(res.data.id)
  const off = Math.min(q.data.off, pick.cost)
  assert.equal(res.data.shipping, pick.cost - off)
  assert.equal(res.data.total, res.data.subtotal + pick.cost - off)
  assert.deepEqual(res.data.address.area, area)
})

test('customers sign up, sign in and out; sessions never cross with admin', async () => {
  const up = await signUp('a')
  assert.equal(up.status, 201)
  assert.deepEqual(up.data, { name: 'Test Shopper', email: up.who.email, verified: false })
  assert.match(up.res.headers.get('set-cookie')!, /HttpOnly/i)
  assert.deepEqual((await call('/session', 'GET', undefined, as(up.cookie))).data, up.data)
  assert.equal((await call('/admin/products', 'GET', undefined, as(up.cookie))).status, 401)
  assert.equal((await call('/session')).data, null)

  assert.equal((await signUp('a')).status, 409)
  assert.equal((await signUp('short', { password: 'short' })).status, 400)
  assert.equal((await signUp('bad', { email: 'not-an-email' })).status, 400)

  assert.equal((await call('/session', 'DELETE', undefined, as(up.cookie))).status, 204)
  assert.equal((await call('/session', 'GET', undefined, as(up.cookie))).data, null)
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
  assert.equal(res.data.subtotal, p.sizes['200g'].price! * 2)
  assert.equal(res.data.total, res.data.subtotal + res.data.shipping!)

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
    { name: 'Test Shopper', street: 'Jl. Test 1', city: 'Testville', postal: '12345', area, phone: '0812 1111 2222' },
  ])
  assert.equal((await call(`/orders/${mine.data.id}/cancel`, 'POST', undefined, as(up.cookie))).status, 200)
  assert.deepEqual((await call<PlacedOrder[]>('/account/orders', 'GET', undefined, as(up.cookie))).data, [])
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

  const found = (await track(` #${order.id.toLowerCase()} `, `${shoppers}-GUEST@example.test`)).data
  assert.equal(found.id, order.id)
  assert.ok(!('contact' in found) && !('address' in found), 'tracking never shows contact or address')
  assert.equal((await track(order.id, '+62 812-3456-7890')).data.id, order.id)
  const wrongContact = await track(order.id, `${shoppers}-other@example.test`)
  const wrongNumber = await track('GCR-99999999', `${shoppers}-guest@example.test`)
  assert.equal(wrongContact.status, 404)
  assert.deepEqual(wrongContact.data, wrongNumber.data)

  const stranger = `${shoppers}-${randomBytes(3).toString('hex')}@example.test`
  for (let i = 0; i < 10; i++) assert.equal((await track(`GCR-${randomBytes(3).toString('hex')}`, stranger)).status, 404)
  assert.equal((await track(order.id, stranger)).status, 429)
})

const sigKey = process.env.MIDTRANS_SIGNATURE_KEY || process.env.MIDTRANS_SERVER_KEY
const needsKey = { skip: sigKey ? false : 'set MIDTRANS_SIGNATURE_KEY (same as the API) to test payments' }

function notify(id: string, gross: number, transaction_status: string, extra: Record<string, string> = {}) {
  const n = { order_id: id, status_code: '200', gross_amount: `${gross}.00`, transaction_status, payment_type: 'qris', fraud_status: 'accept', ...extra }
  const signature_key = createHash('sha512').update(`${n.order_id}${n.status_code}${n.gross_amount}${sigKey}`).digest('hex')
  return call<{ ok?: boolean; error?: string }>('/payments/midtrans/notification', 'POST', { ...n, signature_key }, as(''))
}

async function stocked() {
  const p = (await call<AdminProduct[]>('/products')).data.find((x) => x.sizes['200g'].on && x.sizes['200g'].price && (x.sizes['200g'].stock ?? 0) > 2)
  assert.ok(p, 'needs a live coffee with counted 200g stock')
  const onHand = async () => (await call<AdminProduct[]>('/admin/products')).data.find((x) => x.slug === p.slug)!.sizes['200g'].stock
  return { p, onHand }
}

async function newOrder(slug: string) {
  const res = await call<PlacedOrder>('/orders', 'POST', form(slug), as(''))
  placed.push(res.data.id)
  return { order: res.data, guest: cookieOf(res.res, 'gcr_guest') }
}

const adminOrder = async (id: string) => (await call<AdminOrder[]>('/admin/orders')).data.find((o) => o.id === id)!
const setStatus = (id: string, status: string) => call<AdminOrder[]>('/admin/orders/status', 'POST', { changes: [{ id, status }] })

async function undoOrderStock(start: string) {
  const ids = (await call<StockEntry[]>('/admin/stock')).data.filter((e) => e.at >= start && placed.some((id) => e.reason.startsWith(`Order ${id} `))).map((e) => e.id)
  if (ids.length) await call('/admin/stock/undo', 'POST', { ids })
}

test('Midtrans notifications need a valid signature and a matching amount', needsKey, async () => {
  const { p } = await stocked()
  const { order } = await newOrder(p.slug)
  const forged = await call('/payments/midtrans/notification', 'POST', {
    order_id: order.id, status_code: '200', gross_amount: `${order.total}.00`, transaction_status: 'settlement', signature_key: 'ab'.repeat(64),
  }, as(''))
  assert.equal(forged.status, 403)
  assert.equal((await call('/payments/midtrans/notification', 'POST', { order_id: order.id }, as(''))).status, 403)
  assert.equal((await notify(order.id, order.total + 1, 'settlement')).status, 409)
  assert.equal((await notify('GCR-99999999', order.total, 'settlement')).status, 404)
  assert.equal((await adminOrder(order.id)).status, 'pending')
})

test('a settled payment marks the order paid and takes stock once; packing and cancelling move it right', needsKey, async () => {
  const { p, onHand } = await stocked()
  const start = new Date().toISOString()
  const before = await onHand()
  const { order } = await newOrder(p.slug)
  try {
    assert.equal((await notify(order.id, order.total, 'pending')).status, 200)
    assert.equal((await adminOrder(order.id)).status, 'pending')

    assert.equal((await notify(order.id, order.total, 'settlement')).status, 200)
    const paid = await adminOrder(order.id)
    assert.equal(paid.status, 'paid')
    assert.deepEqual(paid.payment, { by: 'midtrans', method: 'qris' })
    assert.ok(paid.history.pending && paid.history.paid)
    assert.ok(!('snap' in paid))
    assert.equal(await onHand(), before! - 2)
    assert.ok((await call<StockEntry[]>('/admin/stock')).data.some((e) => e.slug === p.slug && e.delta === -2 && e.reason === `Order ${order.id} paid`))

    assert.equal((await notify(order.id, order.total, 'settlement')).status, 200)
    assert.equal((await notify(order.id, order.total, 'expire')).status, 200)
    assert.equal((await adminOrder(order.id)).status, 'paid')
    assert.equal(await onHand(), before! - 2)

    assert.equal((await setStatus(order.id, 'packed')).status, 200)
    assert.equal(await onHand(), before! - 2)
    assert.equal((await setStatus(order.id, 'paid')).status, 200)
    assert.equal(await onHand(), before! - 2)
    assert.equal((await setStatus(order.id, 'pending')).status, 409)

    assert.equal((await setStatus(order.id, 'cancelled')).status, 200)
    assert.equal(await onHand(), before)
    assert.ok((await call<StockEntry[]>('/admin/stock')).data.some((e) => e.slug === p.slug && e.delta === 2 && e.reason === `Order ${order.id} cancelled`))
  } finally {
    await undoOrderStock(start)
  }
  assert.equal(await onHand(), before)
})

test('failed payments cancel an unpaid order; a challenged card is not paid', needsKey, async () => {
  const { p, onHand } = await stocked()
  const before = await onHand()
  const { order } = await newOrder(p.slug)
  assert.equal((await notify(order.id, order.total, 'capture', { fraud_status: 'challenge', payment_type: 'credit_card' })).status, 200)
  assert.equal((await adminOrder(order.id)).status, 'pending')
  assert.equal((await notify(order.id, order.total, 'expire')).status, 200)
  assert.equal((await adminOrder(order.id)).status, 'cancelled')
  assert.equal(await onHand(), before)
})

test('admin can mark an unpaid order paid by hand, once, then ship it with tracking', async () => {
  const { p, onHand } = await stocked()
  const start = new Date().toISOString()
  const before = await onHand()
  const { order, guest } = await newOrder(p.slug)
  try {
    assert.equal((await setStatus(order.id, 'paid')).status, 409)
    assert.equal((await call(`/admin/orders/${order.id}/paid`, 'POST', undefined, as(''))).status, 401)
    assert.equal((await call('/admin/orders/GCR-99999999/paid', 'POST')).status, 404)

    const marked = await call<AdminOrder[]>(`/admin/orders/${order.id}/paid`, 'POST')
    assert.equal(marked.status, 200)
    const paid = marked.data.find((o) => o.id === order.id)!
    assert.equal(paid.status, 'paid')
    assert.deepEqual(paid.payment, { by: 'admin', email })
    assert.equal(await onHand(), before! - 2)
    assert.equal((await call(`/admin/orders/${order.id}/paid`, 'POST')).status, 409)
    assert.equal((await call<PlacedOrder>(`/orders/${order.id}`, 'GET', undefined, as(guest))).data.status, 'paid')

    const ship = (tracking?: string) => call<AdminOrder[]>('/admin/orders/status', 'POST', { changes: [{ id: order.id, status: 'shipped', tracking }] })
    assert.equal((await ship('JNE-TEST-1')).status, 200)
    assert.equal((await ship()).status, 200)
    assert.equal((await ship('JNE-TEST-2')).data.find((o) => o.id === order.id)!.tracking, 'JNE-TEST-2')
    assert.equal((await call<PlacedOrder>(`/orders/${order.id}`, 'GET', undefined, as(guest))).data.tracking, 'JNE-TEST-2')
  } finally {
    await setStatus(order.id, 'cancelled')
    await undoOrderStock(start)
  }
  assert.equal(await onHand(), before)
})

test('only the buyer can pay, check or cancel an unpaid order', async () => {
  const p = await forSale()
  const { order, guest } = await newOrder(p.slug)
  for (const action of ['pay', 'check', 'cancel']) assert.equal((await call(`/orders/${order.id}/${action}`, 'POST', undefined, as('gcr_guest=someone-else'))).status, 404)
  assert.equal((await call<PlacedOrder>(`/orders/${order.id}/check`, 'POST', undefined, as(guest))).data.status, 'pending')
  assert.equal((await call<PlacedOrder>(`/orders/${order.id}/cancel`, 'POST', undefined, as(guest))).data.status, 'cancelled')
  assert.equal((await call(`/orders/${order.id}/pay`, 'POST', undefined, as(guest))).status, 409)
})

const linkSecret = process.env.LINK_SECRET
const needsLinkSecret = { skip: linkSecret ? false : 'set LINK_SECRET (same as the API) to test signed order links' }
const linkKey = (id: string) => createHmac('sha256', linkSecret!).update(`order:${id}`).digest('base64url')

test('a signed email link opens its own order and nothing else', needsLinkSecret, async () => {
  const p = await forSale()
  const a = await newOrder(p.slug)
  const b = await newOrder(p.slug)
  const key = encodeURIComponent(linkKey(a.order.id))
  assert.equal((await call<PlacedOrder>(`/orders/${a.order.id}?key=${key}`, 'GET', undefined, as(''))).data.id, a.order.id)
  assert.equal((await call(`/orders/${b.order.id}?key=${key}`, 'GET', undefined, as(''))).status, 404)
  assert.equal((await call(`/orders/${a.order.id}?key=not-the-key`, 'GET', undefined, as(''))).status, 404)
  assert.equal((await call<PlacedOrder>(`/orders/${a.order.id}/check?key=${key}`, 'POST', undefined, as(''))).data.status, 'pending')
})

const resetToken = async (kind: 'admin' | 'customer' | 'verify', who: string) => {
  const token = randomBytes(32).toString('base64url')
  await resets.insertOne({ _id: createHash('sha256').update(token).digest('base64url'), kind, email: who, expiresAt: new Date(Date.now() + 60_000) })
  return token
}

test('customers reset a forgotten password once with an emailed token, and old sessions end', async () => {
  const up = await signUp('reset')
  assert.equal((await call('/password-reset', 'POST', { email: `${shoppers}-nobody@example.test` }, as(''))).status, 204)
  assert.equal((await call('/password-reset', 'POST', { email: up.who.email.toUpperCase() }, as(''))).status, 204)
  assert.ok(await resets.findOne({ kind: 'customer', email: up.who.email }))
  assert.equal((await call('/password-reset', 'POST', { email: 'not-an-email' }, as(''))).status, 400)

  const token = await resetToken('customer', up.who.email)
  assert.equal((await call('/password', 'POST', { token, password: 'short' }, as(''))).status, 400)
  assert.equal((await call('/password', 'POST', { token: 'wrong-token', password: 'a brand new password' }, as(''))).status, 400)
  assert.equal((await call('/password', 'POST', { token, password: 'a brand new password' }, as(''))).status, 204)
  assert.equal((await call('/password', 'POST', { token, password: 'another new password' }, as(''))).status, 400)
  assert.equal(await resets.countDocuments({ kind: 'customer', email: up.who.email }), 0)

  assert.equal((await call('/session', 'GET', undefined, as(up.cookie))).data, null)
  assert.equal((await call('/session', 'POST', { email: up.who.email, password: up.who.password }, as(''))).status, 401)
  assert.equal((await call('/session', 'POST', { email: up.who.email, password: 'a brand new password' }, as(''))).status, 200)
})

test('admins reset their password with an admin token only, and a customer token never works there', async () => {
  const old = 'the old admin password'
  await admins.insertOne({ email: resetAdmin, password: await hashPassword(old) })
  const signedIn = await call('/admin/session', 'POST', { email: resetAdmin, password: old }, as(''))
  const adminCookie = cookieOf(signedIn.res, 'gcr_admin')
  assert.equal((await call('/admin/password-reset', 'POST', { email: resetAdmin }, as(''))).status, 204)
  assert.ok(await resets.findOne({ kind: 'admin', email: resetAdmin }))

  const customerToken = await resetToken('customer', resetAdmin)
  assert.equal((await call('/admin/password', 'POST', { token: customerToken, password: 'twelve chars plus' }, as(''))).status, 400)
  const token = await resetToken('admin', resetAdmin)
  assert.equal((await call('/admin/password', 'POST', { token, password: 'too short' }, as(''))).status, 400)
  assert.equal((await call('/admin/password', 'POST', { token, password: 'twelve chars plus' }, as(''))).status, 204)

  assert.equal((await call('/admin/session', 'GET', undefined, as(adminCookie))).status, 401)
  assert.equal((await call('/admin/session', 'POST', { email: resetAdmin, password: 'twelve chars plus' }, as(''))).status, 200)
})

test('new customers confirm their email once with an emailed token; a reset token never confirms', async () => {
  const up = await signUp('verify')
  assert.ok(await resets.findOne({ kind: 'verify', email: up.who.email }))
  assert.equal((await call('/account/verify-email', 'POST', undefined, as(''))).status, 401)
  assert.equal((await call('/account/verify-email', 'POST', undefined, as(up.cookie))).status, 204)

  assert.equal((await call('/verify-email', 'POST', { token: await resetToken('customer', up.who.email) }, as(''))).status, 400)
  assert.equal((await call('/verify-email', 'POST', { token: 'wrong-token' }, as(''))).status, 400)
  const token = await resetToken('verify', up.who.email)
  assert.equal((await call('/verify-email', 'POST', { token }, as(''))).status, 204)
  assert.equal((await call('/verify-email', 'POST', { token }, as(''))).status, 400)
  assert.equal(await resets.countDocuments({ kind: 'verify', email: up.who.email }), 0)
  assert.equal((await call<Customer>('/session', 'GET', undefined, as(up.cookie))).data.verified, true)
  assert.equal((await call('/account/verify-email', 'POST', undefined, as(up.cookie))).status, 204)
  assert.equal(await resets.countDocuments({ kind: 'verify', email: up.who.email }), 0)
})

test('the morning roast sheet goes out once, Monday to Saturday from 7 am Jakarta time', async () => {
  assert.equal(sheetDue(new Date('2026-12-07T00:00:00Z')), '2026-12-07')
  assert.equal(sheetDue(new Date('2026-12-06T23:59:00Z')), undefined)
  assert.equal(sheetDue(new Date('2026-12-07T05:00:00Z')), undefined)
  assert.equal(sheetDue(new Date('2026-12-13T01:00:00Z')), undefined)
  assert.equal(sheetDue(new Date('2026-12-12T01:00:00Z')), '2026-12-12')
  const before = await lists.findOne({ _id: 'roast-sheet' })
  try {
    assert.equal(await claimSheetDay('2000-01-03'), true)
    assert.equal(await claimSheetDay('2000-01-03'), false)
    assert.equal(await claimSheetDay('2000-01-04'), true)
  } finally {
    if (before) await lists.replaceOne({ _id: 'roast-sheet' }, before)
    else await lists.deleteOne({ _id: 'roast-sheet' })
  }
})

