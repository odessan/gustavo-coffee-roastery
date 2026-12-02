import { sampleCategories } from '@/data/mock/admin-categories'
import { defaultSettings } from '@/data/mock/admin-settings'
import { sampleAdminOrders } from '@/data/mock/admin-orders'
import { draftProducts } from '@/data/mock/admin-products'
import { sampleStock, sampleStockMoves } from '@/data/mock/admin-stock'
import { coffees } from '@/data/mock/coffees'
import { ADMIN_FLOW } from '@/lib/admin'
import { categoryProblem, categorySlug } from '@/lib/admin-products'
import type { AdminCategory, AdminOrder, AdminOrderStatus, AdminProduct, AdminSession, CoffeeSeed, Size, StockEntry, StoreSettings } from '@/types'

const SESSION = 'gustavo-admin-session'
const ORDERS = 'gustavo-admin-orders'
const PRODUCTS = 'gustavo-admin-products'
const STOCK = 'gustavo-admin-stock'
const CATEGORIES = 'gustavo-admin-categories'
const SETTINGS = 'gustavo-admin-settings'

export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim())

function read<T>(store: Storage, key: string): T | undefined {
  try {
    return JSON.parse(store.getItem(key) ?? 'null') ?? undefined
  } catch {
    return undefined
  }
}

function list<T>(store: Storage, key: string): T[] | undefined {
  const value = read<unknown>(store, key)
  return Array.isArray(value) ? (value as T[]) : undefined
}

function object<T>(store: Storage, key: string): T | undefined {
  const value = read<unknown>(store, key)
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as T) : undefined
}

function write(store: Storage, key: string, value: unknown) {
  try {
    store.setItem(key, JSON.stringify(value))
  } catch {
  }
}

export async function adminSignIn(email: string, password: string, keep: boolean): Promise<AdminSession> {
  if (!isEmail(email) || !password) throw new Error("That email and password don't match. Try again, or reset your password.")
  const session = { email: email.trim() }
  write(keep ? localStorage : sessionStorage, SESSION, session)
  return session
}

export async function getAdminSession(): Promise<AdminSession | undefined> {
  return object<AdminSession>(sessionStorage, SESSION) ?? object<AdminSession>(localStorage, SESSION)
}

export async function adminSignOut(): Promise<void> {
  try {
    sessionStorage.removeItem(SESSION)
    localStorage.removeItem(SESSION)
  } catch {
  }
}

export async function requestAdminPasswordReset(_email: string): Promise<void> {}

export async function resetSampleData(): Promise<void> {
  try {
    for (const key of [ORDERS, PRODUCTS, STOCK, CATEGORIES, SETTINGS]) localStorage.removeItem(key)
  } catch {
  }
}

function stamp(daysAgo: number, at: string) {
  const d = new Date(Date.now() - daysAgo * 86_400_000)
  const [h, m] = at.split(':').map(Number)
  d.setHours(h, m, 0, 0)
  return d.toISOString()
}

function sampleOrders(): AdminOrder[] {
  return sampleAdminOrders.map((o) => ({
    id: o.id,
    customer: o.customer,
    address: { street: o.street, city: o.customer.city, postal: '12345' },
    phone: o.phone,
    placedAt: stamp(o.steps[0], o.at),
    status: ADMIN_FLOW[o.steps.length - 1],
    history: Object.fromEntries(o.steps.map((d, i) => [ADMIN_FLOW[i], stamp(d, o.at)])),
    lines: o.lines.map(([slug, grind, qty]) => {
      const c = coffees.find((x) => x.slug === slug)!
      return { slug, name: c.name, image: c.image, size: '200g', grind, qty, price: c.price }
    }),
    sample: true,
  }))
}

export async function getAdminOrders(): Promise<AdminOrder[]> {
  return list<AdminOrder>(localStorage, ORDERS) ?? sampleOrders()
}

export async function updateOrderStatus(
  changes: { id: string; status: AdminOrderStatus; tracking?: string }[],
): Promise<AdminOrder[]> {
  const now = new Date().toISOString()
  const before = await getAdminOrders()
  const orders = before.map((o) => {
    const c = changes.find((x) => x.id === o.id)
    if (!c) return o
    if (c.status === 'cancelled') return { ...o, status: c.status, history: { ...o.history, cancelled: now }, tracking: undefined }
    const upTo = ADMIN_FLOW.indexOf(c.status)
    const history = Object.fromEntries(ADMIN_FLOW.slice(0, upTo + 1).map((s) => [s, o.history[s] ?? now]))
    const shipped = upTo >= ADMIN_FLOW.indexOf('shipped')
    return { ...o, status: c.status, history, tracking: shipped ? (c.tracking ?? o.tracking) : undefined }
  })
  write(localStorage, ORDERS, orders)

  const out = (s: AdminOrderStatus) => ADMIN_FLOW.indexOf(s) >= ADMIN_FLOW.indexOf('packed')
  for (const o of before) {
    const c = changes.find((x) => x.id === o.id)
    if (!c || out(o.status) === out(c.status)) continue
    const products = await getAdminProducts()
    const counted = o.lines.filter((l) => products.find((p) => p.slug === l.slug)?.sizes[l.size].stock !== undefined)
    if (counted.length)
      await recordStock(
        counted.map((l) => ({ slug: l.slug, size: l.size, delta: out(c.status) ? -l.qty : l.qty })),
        out(c.status) ? `Order ${o.id} packed` : c.status === 'cancelled' ? `Order ${o.id} cancelled` : `Order ${o.id} moved back to paid`,
      )
  }
  return orders
}

const SIZES: Size[] = ['100g', '200g', '500g', '1kg']

function fromCoffee(c: CoffeeSeed): AdminProduct {
  return {
    slug: c.slug,
    name: c.name,
    category: c.category,
    description: '',
    country: c.country,
    region: c.region,
    altitude: c.altitude,
    variety: c.variety,
    producer: c.producer ?? '',
    harvest: c.harvest ?? '',
    process: c.process,
    roast: c.roast,
    notes: c.notes,
    flavorFamilies: c.flavorFamilies,
    profile: {},
    sizes: Object.fromEntries(
      SIZES.map((s, i) => [
        s,
        { ...(s === '200g' ? { on: true, price: c.price, oldPrice: c.compareAtPrice } : { on: c.sizes.includes(s) }), stock: sampleStock[c.slug]?.[i] },
      ]),
    ) as AdminProduct['sizes'],
    listed: '200g',
    grinds: ['whole-bean', 'coarse', 'medium', 'fine'],
    status: 'live',
    isNew: c.isNew,
    lowStockEmail: true,
    lowStockAlert: 10,
    image: c.image,
  }
}

export async function getAdminProducts(): Promise<AdminProduct[]> {
  return list<AdminProduct>(localStorage, PRODUCTS) ?? [...coffees.map(fromCoffee), ...draftProducts]
}

async function putProducts(products: AdminProduct[]) {
  localStorage.setItem(PRODUCTS, JSON.stringify(products))
  return products
}

export async function saveAdminProduct(product: AdminProduct, previousSlug?: string, at = Infinity): Promise<AdminProduct[]> {
  const all = await getAdminProducts()
  if (all.some((p) => p.slug === product.slug && p.slug !== previousSlug)) throw new Error('That web address is already used by another coffee.')
  const i = all.findIndex((p) => p.slug === previousSlug)
  return putProducts(i < 0 ? all.toSpliced(Math.min(at, all.length), 0, product) : all.with(i, product))
}

export async function deleteAdminProduct(slug: string): Promise<AdminProduct[]> {
  return putProducts((await getAdminProducts()).filter((p) => p.slug !== slug))
}

export type StockMove = { slug: string; size: Size; delta: number }
export type StockState = { products: AdminProduct[]; history: StockEntry[] }

function sampleHistory(): StockEntry[] {
  const name = (slug: string) => coffees.find((c) => c.slug === slug)!.name
  const manual = sampleStockMoves.map((m, i) => ({ id: `sample-${i}`, at: stamp(0, m.at), slug: m.slug, name: name(m.slug), size: m.size, delta: m.delta, reason: m.reason }))
  const packed = sampleOrders().flatMap((o) =>
    o.lines.map((l, i) => ({ id: `${o.id}-${i}`, at: o.history.packed ?? '', slug: l.slug, name: l.name, size: l.size, delta: -l.qty, reason: `Order ${o.id} packed` })),
  )
  return [...manual, ...packed.filter((e) => e.at)].sort((a, b) => b.at.localeCompare(a.at))
}

export async function getStockHistory(): Promise<StockEntry[]> {
  return list<StockEntry>(localStorage, STOCK) ?? sampleHistory()
}

function applyMoves(products: AdminProduct[], moves: StockMove[]) {
  return products.map((p) => {
    const mine = moves.filter((m) => m.slug === p.slug)
    if (!mine.length) return p
    const sizes = { ...p.sizes }
    for (const m of mine) sizes[m.size] = { ...sizes[m.size], stock: (sizes[m.size].stock ?? 0) + m.delta }
    return { ...p, sizes }
  })
}

async function recordStock(moves: StockMove[], reason: string) {
  const [products, history] = await Promise.all([getAdminProducts(), getStockHistory()])
  const at = new Date().toISOString()
  const entries = moves.map((m) => ({ ...m, id: crypto.randomUUID(), at, name: products.find((p) => p.slug === m.slug)!.name, reason }))
  const next = { products: await putProducts(applyMoves(products, moves)), history: [...entries, ...history] }
  write(localStorage, STOCK, next.history)
  return { ...next, ids: entries.map((e) => e.id) }
}

export async function adjustStock(moves: StockMove[], reason: string): Promise<StockState & { ids: string[] }> {
  const products = await getAdminProducts()
  for (const m of moves) {
    const p = products.find((x) => x.slug === m.slug)
    if (!p || !Number.isInteger(m.delta) || m.delta === 0) throw new Error('Pick a coffee and a whole number of bags.')
    const onHand = p.sizes[m.size].stock ?? 0
    if (onHand + m.delta < 0) throw new Error(`Only ${onHand} bags of ${m.size} on hand.`)
  }
  return recordStock(moves, reason)
}

export async function undoStock(ids: string[]): Promise<StockState> {
  const [products, history] = await Promise.all([getAdminProducts(), getStockHistory()])
  const undone = history.filter((e) => ids.includes(e.id)).map((e) => ({ ...e, delta: -e.delta }))
  const next = { products: await putProducts(applyMoves(products, undone)), history: history.filter((e) => !ids.includes(e.id)) }
  write(localStorage, STOCK, next.history)
  return next
}

export async function getCategories(): Promise<AdminCategory[]> {
  return list<AdminCategory>(localStorage, CATEGORIES) ?? sampleCategories
}

export async function saveCategories(categories: AdminCategory[]): Promise<AdminCategory[]> {
  if (categories.some((c) => categoryProblem(c, categories))) throw new Error('Every category needs a name and its own web address.')
  const kept = new Set(categories.map((c) => c.id))
  if ((await getAdminProducts()).some((p) => p.category && !kept.has(p.category))) throw new Error('A deleted category still has coffees. Move them first.')
  const next = categories.map((c) => ({ ...c, name: c.name.trim(), pill: c.pill.trim(), slug: categorySlug(c), description: c.description.trim() }))
  write(localStorage, CATEGORIES, next)
  return next
}

export function settingsErrors(s: StoreSettings) {
  const errors: Partial<Record<'name' | 'email' | 'notifyEmail', string>> = {}
  if (!s.name.trim()) errors.name = 'Enter the store name.'
  if (!isEmail(s.email)) errors.email = 'Enter an email address like name@example.com.'
  if (s.notifyEmail.trim() && !isEmail(s.notifyEmail)) errors.notifyEmail = 'Enter an email address, or leave it empty.'
  return errors
}

export async function getSettings(): Promise<StoreSettings> {
  return { ...defaultSettings, ...object<StoreSettings>(localStorage, SETTINGS) }
}

export async function saveSettings(settings: StoreSettings): Promise<StoreSettings> {
  if (Object.keys(settingsErrors(settings)).length) throw new Error('Fix the fields marked in red, then save again.')
  const trim = (v: string) => v.trim()
  const next = {
    ...settings,
    name: trim(settings.name),
    email: trim(settings.email),
    whatsapp: trim(settings.whatsapp),
    days: trim(settings.days),
    address: trim(settings.address),
    city: trim(settings.city),
    notifyEmail: trim(settings.notifyEmail),
    zones: settings.zones.map((z) => ({ ...z, name: trim(z.name), days: trim(z.days) })),
  }
  write(localStorage, SETTINGS, next)
  return next
}
