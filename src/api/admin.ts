import { sampleCategories } from '@/data/mock/admin-categories'
import { defaultSettings } from '@/data/mock/admin-settings'
import { sampleAdminOrders } from '@/data/mock/admin-orders'
import { draftProducts } from '@/data/mock/admin-products'
import { sampleStock, sampleStockMoves } from '@/data/mock/admin-stock'
import { coffees } from '@/data/mock/coffees'
import { ApiError, http } from '@/api/http'
import { ADMIN_FLOW } from '@/lib/admin'
import type { AdminCategory, AdminEvent, AdminInquiry, AdminOrder, AdminOrderStatus, AdminProduct, AdminReview, AdminSession, CoffeeSeed, ReviewStatus, Size, StockEntry, StoreSettings } from '@/types'

export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim())

const expired = new Set<() => void>()

export function onAdminSessionExpired(listener: () => void) {
  expired.add(listener)
  return () => void expired.delete(listener)
}

const api = <T>(path: string, method?: string, body?: unknown) =>
  http<T>(`/api/admin${path}`, method, body).catch((e) => {
    if (e instanceof ApiError && e.status === 401 && path !== '/session') for (const listener of expired) listener()
    throw e
  })

export async function adminSignIn(email: string, password: string, keep: boolean): Promise<AdminSession> {
  return api('/session', 'POST', { email, password, keep })
}

export async function getAdminSession(): Promise<AdminSession | undefined> {
  return api<AdminSession>('/session').catch((e) => {
    if (e instanceof ApiError && e.status === 401) return undefined
    throw e
  })
}

export async function adminSignOut(): Promise<void> {
  await api('/session', 'DELETE')
}

export async function requestAdminPasswordReset(email: string): Promise<void> {
  await http('/api/admin/password-reset', 'POST', { email })
}

export async function setAdminPassword(token: string, password: string): Promise<void> {
  await http('/api/admin/password', 'POST', { token, password })
}

export async function resetSampleData(): Promise<void> {
  await api('/reset', 'POST')
}

function stamp(daysAgo: number, at: string) {
  const d = new Date(Date.now() - daysAgo * 86_400_000)
  const [h, m] = at.split(':').map(Number)
  d.setHours(h, m, 0, 0)
  return d.toISOString()
}

export function sampleOrders(): AdminOrder[] {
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
  return api('/orders')
}

export async function markOrderPaid(id: string): Promise<AdminOrder[]> {
  return api(`/orders/${encodeURIComponent(id)}/paid`, 'POST')
}

export async function updateOrderStatus(changes: { id: string; status: AdminOrderStatus; tracking?: string }[]): Promise<AdminOrder[]> {
  return api('/orders/status', 'POST', { changes })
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
    roastedOn: c.roastedOn,
    process: c.process,
    roast: c.roast,
    notes: c.notes,
    flavorFamilies: c.flavorFamilies,
    profile: {},
    recipes: c.recipes,
    sizes: Object.fromEntries(
      SIZES.map((s, i) => [
        s,
        { ...(s === '200g' ? { on: true, price: c.compareAtPrice ?? c.price } : { on: c.sizes.includes(s) }), stock: sampleStock[c.slug]?.[i] },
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

export const sampleProducts = (): AdminProduct[] => [...coffees.map(fromCoffee), ...draftProducts]

export async function getAdminProducts(): Promise<AdminProduct[]> {
  return api('/products')
}

export async function saveAdminProduct(product: AdminProduct, previousSlug?: string, at = Infinity): Promise<AdminProduct[]> {
  if (previousSlug) return api(`/products/${encodeURIComponent(previousSlug)}`, 'PUT', { product })
  return api('/products', 'POST', { product, at: Number.isFinite(at) ? at : undefined })
}

export async function deleteAdminProduct(slug: string): Promise<AdminProduct[]> {
  return api(`/products/${encodeURIComponent(slug)}`, 'DELETE')
}

export type StockMove = { slug: string; size: Size; delta: number }
export type StockState = { products: AdminProduct[]; history: StockEntry[] }

export function sampleHistory(): StockEntry[] {
  const name = (slug: string) => coffees.find((c) => c.slug === slug)!.name
  const manual = sampleStockMoves.map((m, i) => ({ id: `sample-${i}`, at: stamp(0, m.at), slug: m.slug, name: name(m.slug), size: m.size, delta: m.delta, reason: m.reason }))
  const packed = sampleOrders().flatMap((o) =>
    o.lines.map((l, i) => ({ id: `${o.id}-${i}`, at: o.history.packed ?? '', slug: l.slug, name: l.name, size: l.size, delta: -l.qty, reason: `Order ${o.id} packed` })),
  )
  return [...manual, ...packed.filter((e) => e.at)].sort((a, b) => b.at.localeCompare(a.at))
}

export async function getStockHistory(): Promise<StockEntry[]> {
  return api('/stock')
}

export async function adjustStock(moves: StockMove[], reason: string): Promise<StockState & { ids: string[] }> {
  return api('/stock', 'POST', { moves, reason })
}

export async function undoStock(ids: string[]): Promise<StockState> {
  return api('/stock/undo', 'POST', { ids })
}

export { sampleCategories }

export async function getCategories(): Promise<AdminCategory[]> {
  return api('/categories')
}

export async function saveCategories(categories: AdminCategory[]): Promise<AdminCategory[]> {
  return api('/categories', 'PUT', { categories })
}

export const SETTINGS_FIX = 'Fix the fields marked in red, then save again.'

export function settingsErrors(s: StoreSettings) {
  const errors: Partial<Record<string, string>> = {}
  if (!s.name.trim()) errors.name = 'Enter the store name.'
  if (!isEmail(s.email)) errors.email = 'Enter an email address like name@example.com.'
  if (s.notifyEmail.trim() && !isEmail(s.notifyEmail)) errors.notifyEmail = 'Enter an email address, or leave it empty.'
  if (!Number.isInteger(s.discount) || s.discount < 0 || s.discount > 90) errors.discount = 'Enter a whole number from 0 to 90.'
  const unnamed = s.zones.find((z) => !z.name.trim())
  if (unnamed) errors[`zone:${unnamed.id}`] = 'Name this zone, or remove it.'
  return errors
}

export { defaultSettings }

export async function getWholesaleInquiries(): Promise<AdminInquiry[]> {
  return api('/wholesale')
}

export async function getAdminReviews(): Promise<AdminReview[]> {
  return api('/reviews')
}

export async function setReviewStatus(id: string, status: ReviewStatus): Promise<AdminReview[]> {
  return api(`/reviews/${encodeURIComponent(id)}`, 'PUT', { status })
}

export async function getAdminEvents(): Promise<AdminEvent[]> {
  return api('/events')
}

export async function saveAdminEvent(event: AdminEvent): Promise<AdminEvent> {
  return event.slug ? api(`/events/${encodeURIComponent(event.slug)}`, 'PUT', { event }) : api('/events', 'POST', { event })
}

export async function deleteAdminEvent(slug: string): Promise<void> {
  await api(`/events/${encodeURIComponent(slug)}`, 'DELETE')
}

export async function uploadEventPhoto(image: string): Promise<{ id: string }> {
  return api('/event-photos', 'POST', { image })
}

export async function getSettings(): Promise<StoreSettings> {
  return api('/settings')
}

export async function saveSettings(settings: StoreSettings): Promise<StoreSettings> {
  if (Object.keys(settingsErrors(settings)).length) throw new Error(SETTINGS_FIX)
  return api('/settings', 'PUT', { settings })
}
