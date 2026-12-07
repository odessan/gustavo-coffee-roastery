import type { ChangeEvent } from 'react'
import { cn } from '@/lib/utils'
import type { AdminOrder, AdminOrderStatus, Grind, OrderShipping, Size } from '@/types'

export const ADMIN_FLOW: AdminOrderStatus[] = ['paid', 'packed', 'shipped', 'delivered']

export const STATUS_LABEL: Record<AdminOrderStatus, string> = {
  pending: 'Awaiting payment',
  paid: 'Paid, to pack',
  packed: 'Packed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

export const nextStatus = (s: AdminOrderStatus) => (s === 'cancelled' || s === 'pending' ? undefined : (ADMIN_FLOW[ADMIN_FLOW.indexOf(s) + 1] as AdminOrderStatus | undefined))
export const prevStatus = (o: AdminOrder): AdminOrderStatus | undefined =>
  o.status === 'cancelled' ? (o.history.paid ? 'paid' : 'pending') : ADMIN_FLOW[ADMIN_FLOW.indexOf(o.status) - 1]
export const canCancel = (s: AdminOrderStatus) => s === 'pending' || s === 'paid' || s === 'packed'
export const live = (orders: AdminOrder[]) => orders.filter((o) => o.status !== 'cancelled' && o.status !== 'pending')

export const bagCount = (o: AdminOrder) => o.lines.reduce((n, l) => n + l.qty, 0)
export const itemsTotal = (o: AdminOrder) => o.lines.reduce((n, l) => n + l.price * l.qty, 0)
export const orderTotal = (o: AdminOrder) => itemsTotal(o) + (o.shipping?.cost ?? 0)
export const courierLabel = (s: OrderShipping) => `${s.name} ${s.service}`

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
  const placed = params.get('placed')
  return orders.filter(
    (o) =>
      (status === 'all' ? o.status !== 'cancelled' : o.status === status) &&
      (placed === 'all' || (placed === 'today' ? isToday(o.placedAt) : Date.now() - Date.parse(o.placedAt) < 30 * DAY)) &&
      (!q || `${o.id} ${o.customer.name} ${o.customer.city} ${o.lines.map((l) => l.name).join(' ')}`.toLowerCase().includes(q)),
  )
}

export const untickedCount = (o: AdminOrder, ticks: Record<string, boolean>) => o.lines.filter((_, i) => !ticks[`${o.id}:${i}`]).length

export const pillBtn =
  'inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-line-strong bg-paper px-4 text-sm font-medium transition-colors duration-150 hover:bg-sand aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-stone'

export const btn = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-[4px] border px-[18px] text-sm font-semibold whitespace-nowrap transition-colors duration-150'
export const btnInk = cn(btn, 'border-ink bg-ink text-stone hover:bg-ink-2 disabled:border-dashed disabled:border-line-strong disabled:bg-sand disabled:text-ink-2')
export const btnGhost = cn(btn, 'border-line-strong bg-paper text-ink hover:bg-sand disabled:opacity-50')
export const btnDanger = cn(btn, 'border-cherry bg-cherry text-paper hover:border-roast hover:bg-roast')
export const btnSaved = cn(btn, 'border-success bg-success text-stone')
export const floatBar = 'bg-roast flex flex-wrap items-center gap-x-5 rounded-[4px] px-4 elevation-float md:px-5'

export const actionBtn = (blocked: boolean) =>
  cn(
    'flex min-h-13 w-full items-center justify-center rounded-[4px] border font-semibold transition-colors duration-150',
    blocked ? 'border-dashed border-line-strong bg-transparent text-ink-2' : 'border-ink bg-ink text-stone hover:bg-ink-2',
  )

export const packLabel = (left: number) => (left ? `Tick ${plural(left, 'more line')} to mark packed` : 'Mark packed')

const GRAMS: Record<Size, number> = { '100g': 100, '200g': 200, '500g': 500, '1kg': 1000 }
const GRIND_ORDER: Grind[] = ['whole-bean', 'coarse', 'medium', 'fine']

export interface RoastLine {
  slug: string
  name: string
  image: string
  size: Size
  grind: Grind
  n: number
  grams: number
  keys: string[]
  orderIds: string[]
}

export function roastSheet(orders: AdminOrder[]) {
  const paid = orders.filter((o) => o.status === 'paid')
  const agg = new Map<string, RoastLine>()
  for (const o of paid)
    o.lines.forEach((l, i) => {
      const k = `${l.slug}|${l.size}|${l.grind}`
      const row = agg.get(k) ?? { slug: l.slug, name: l.name, image: l.image, size: l.size, grind: l.grind, n: 0, grams: 0, keys: [], orderIds: [] }
      row.n += l.qty
      row.grams += GRAMS[l.size] * l.qty
      row.keys.push(`${o.id}:${i}`)
      if (!row.orderIds.includes(o.id)) row.orderIds.push(o.id)
      agg.set(k, row)
    })
  const rows = [...agg.values()].sort(
    (a, b) => a.name.localeCompare(b.name) || GRAMS[a.size] - GRAMS[b.size] || GRIND_ORDER.indexOf(a.grind) - GRIND_ORDER.indexOf(b.grind),
  )
  return {
    paid,
    orders: paid.length,
    bags: rows.reduce((n, r) => n + r.n, 0),
    grams: rows.reduce((g, r) => g + r.grams, 0),
    rows,
  }
}

export const kg = (g: number) => (g / 1000).toLocaleString('en-US', { maximumFractionDigits: 2 })
export const weight = (g: number) => (g >= 1000 ? `${kg(g)} kg` : `${g} g`)

export const moneyText = (n?: number) => (n === undefined ? '' : n.toLocaleString('id-ID'))
export const parseMoney = (s: string) => (s.replace(/\D/g, '') ? Number(s.replace(/\D/g, '')) : undefined)
const digitsOf = (s: string) => s.replace(/\D/g, '')

export function money(e: ChangeEvent<HTMLInputElement>, prev: string) {
  const el = e.target
  let digits = digitsOf(el.value)
  let caret = digitsOf(el.value.slice(0, el.selectionStart ?? el.value.length)).length
  const kind = (e.nativeEvent as InputEvent).inputType
  if (digits === digitsOf(prev) && el.value.length < prev.length) {
    if (kind === 'deleteContentBackward' && caret > 0) caret -= 1
    if (kind === 'deleteContentBackward' || kind === 'deleteContentForward') digits = digits.slice(0, caret) + digits.slice(caret + 1)
  }
  const next = moneyText(parseMoney(digits.slice(0, 12)))
  requestAnimationFrame(() => {
    let i = 0
    for (let seen = 0; i < next.length && seen < caret; i++) if (/\d/.test(next[i])) seen++
    if (document.activeElement === el) el.setSelectionRange(i, i)
  })
  return next
}
