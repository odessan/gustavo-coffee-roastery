import { cn } from '@/lib/utils'
import type { AdminOrder, AdminOrderStatus, Grind } from '@/types'

export const ADMIN_FLOW: AdminOrderStatus[] = ['paid', 'packed', 'shipped', 'delivered']

export const STATUS_LABEL: Record<AdminOrderStatus, string> = {
  paid: 'Paid · to pack',
  packed: 'Packed',
  shipped: 'Shipped',
  delivered: 'Delivered',
}

export const nextStatus = (s: AdminOrderStatus) => ADMIN_FLOW[ADMIN_FLOW.indexOf(s) + 1] as AdminOrderStatus | undefined

export const bagCount = (o: AdminOrder) => o.lines.reduce((n, l) => n + l.qty, 0)
export const itemsTotal = (o: AdminOrder) => o.lines.reduce((n, l) => n + l.price * l.qty, 0)

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
export function ordinal(n: number) {
  if (n === 1) return 'First order'
  const teen = n % 100 >= 11 && n % 100 <= 13
  return `${n}${(!teen && ['th', 'st', 'nd', 'rd'][n % 10]) || 'th'} order`
}

const dayKey = (d: Date) => d.toDateString()
const time = (d: Date) => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
const shortDate = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

export const isToday = (iso: string) => dayKey(new Date(iso)) === dayKey(new Date())

export function whenPlaced(iso: string) {
  const d = new Date(iso)
  const yesterday = new Date(Date.now() - 86_400_000)
  if (isToday(iso)) return `Today ${time(d)}`
  if (dayKey(d) === dayKey(yesterday)) return `Yesterday ${time(d)}`
  return shortDate(d)
}

export const stepStamp = (iso: string) => (isToday(iso) ? time(new Date(iso)) : shortDate(new Date(iso)))

export const grindShort = (g: Grind) => (g === 'whole-bean' ? 'Whole bean' : g[0].toUpperCase() + g.slice(1))

export const fieldClass =
  'h-12 rounded-[4px] border-line-strong bg-paper px-3.5 text-base text-ink md:text-base focus-visible:ring-0 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink aria-invalid:border-2 aria-invalid:border-cherry aria-invalid:ring-0'

const DAY = 86_400_000

export function filterOrders(orders: AdminOrder[], params: URLSearchParams) {
  const status = params.get('status') ?? 'all'
  const q = (params.get('q') ?? '').trim().toLowerCase()
  const today = params.get('placed') === 'today'
  return orders.filter(
    (o) =>
      (status === 'all' || o.status === status) &&
      (today ? isToday(o.placedAt) : Date.now() - Date.parse(o.placedAt) < 30 * DAY) &&
      (!q || `${o.id} ${o.customer.name} ${o.customer.city}`.toLowerCase().includes(q)),
  )
}

export const untickedCount = (o: AdminOrder, ticks: Record<string, boolean>) => o.lines.filter((_, i) => !ticks[`${o.id}:${i}`]).length

export const actionBtn = (blocked: boolean) =>
  cn(
    'flex min-h-13 w-full items-center justify-center rounded-[4px] border font-semibold transition-colors duration-150',
    blocked ? 'border-dashed border-line-strong bg-transparent text-ink-2' : 'border-ink bg-ink text-stone hover:bg-ink-2',
  )

export const packLabel = (left: number) => (left ? `Tick ${plural(left, 'more line')} to mark packed` : 'Mark packed')
