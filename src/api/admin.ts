import { sampleAdminOrders } from '@/data/mock/admin-orders'
import { draftProducts } from '@/data/mock/admin-products'
import { coffees } from '@/data/mock/coffees'
import { ADMIN_FLOW } from '@/lib/admin'
import type { AdminOrder, AdminOrderStatus, AdminProduct, AdminSession, Coffee, Size } from '@/types'

const SESSION = 'gustavo-admin-session'
const ORDERS = 'gustavo-admin-orders'
const PRODUCTS = 'gustavo-admin-products'

export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim())

function read<T>(store: Storage, key: string): T | undefined {
  try {
    return JSON.parse(store.getItem(key) ?? 'null') ?? undefined
  } catch {
    return undefined
  }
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
  return read<AdminSession>(sessionStorage, SESSION) ?? read<AdminSession>(localStorage, SESSION)
}

export async function adminSignOut(): Promise<void> {
  try {
    sessionStorage.removeItem(SESSION)
    localStorage.removeItem(SESSION)
  } catch {
  }
}

export async function requestAdminPasswordReset(_email: string): Promise<void> {}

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
  return read<AdminOrder[]>(sessionStorage, ORDERS) ?? sampleOrders()
}

export async function updateOrderStatus(
  changes: { id: string; status: AdminOrderStatus; tracking?: string }[],
): Promise<AdminOrder[]> {
  const now = new Date().toISOString()
  const orders = (await getAdminOrders()).map((o) => {
    const c = changes.find((x) => x.id === o.id)
    if (!c) return o
    const upTo = ADMIN_FLOW.indexOf(c.status)
    const history = Object.fromEntries(ADMIN_FLOW.slice(0, upTo + 1).map((s) => [s, o.history[s] ?? now]))
    return { ...o, status: c.status, history, tracking: c.tracking ?? o.tracking }
  })
  write(sessionStorage, ORDERS, orders)
  return orders
}

const SIZES: Size[] = ['100g', '200g', '500g', '1kg']

function fromCoffee(c: Coffee): AdminProduct {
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
      SIZES.map((s) => [s, s === '200g' ? { on: true, price: c.price, oldPrice: c.compareAtPrice } : { on: c.sizes.includes(s) }]),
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
  return read<AdminProduct[]>(sessionStorage, PRODUCTS) ?? [...coffees.map(fromCoffee), ...draftProducts]
}

async function putProducts(products: AdminProduct[]) {
  sessionStorage.setItem(PRODUCTS, JSON.stringify(products))
  return products
}

export async function saveAdminProduct(product: AdminProduct, previousSlug?: string): Promise<AdminProduct[]> {
  const all = await getAdminProducts()
  if (all.some((p) => p.slug === product.slug && p.slug !== previousSlug)) throw new Error('That web address is already used by another coffee.')
  const i = all.findIndex((p) => p.slug === previousSlug)
  return putProducts(i < 0 ? [...all, product] : all.with(i, product))
}

export async function deleteAdminProduct(slug: string): Promise<AdminProduct[]> {
  return putProducts((await getAdminProducts()).filter((p) => p.slug !== slug))
}
