import { sampleAdminOrders } from '@/data/mock/admin-orders'
import { coffees } from '@/data/mock/coffees'
import { ADMIN_FLOW } from '@/lib/admin'
import type { AdminOrder, AdminOrderStatus, AdminSession } from '@/types'

const SESSION = 'gustavo-admin-session'
const ORDERS = 'gustavo-admin-orders'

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
