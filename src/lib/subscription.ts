import type { Coffee, Frequency, Grind, Size, SubscriptionPlan } from '@/types'

export const ROASTERS_CHOICE = 'roasters-choice'

export const FREQUENCIES: { id: Frequency; label: string; short: string }[] = [
  { id: 'weekly', label: 'Every week', short: 'Weekly' },
  { id: 'biweekly', label: 'Every 2 weeks', short: 'Every 2 weeks' },
  { id: 'monthly', label: 'Every month', short: 'Monthly' },
]
export const frequencyLabel = (f: Frequency) => FREQUENCIES.find((x) => x.id === f)!.label

export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const fromKey = (k: string) => {
  const [y, m, d] = k.split('-').map(Number)
  return new Date(y, m - 1, d)
}

const shipDay = (d: Date) => (d.getDay() === 0 ? new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1) : d)

export const nextShipDay = (from = new Date()) => shipDay(new Date(from.getFullYear(), from.getMonth(), from.getDate() + 1))

export function deliveryDates(first: Date, every: Frequency, count: number): Date[] {
  return Array.from({ length: count }, (_, i) => {
    const [y, m, date] = [first.getFullYear(), first.getMonth(), first.getDate()]
    if (every !== 'monthly') return shipDay(new Date(y, m, date + i * (every === 'weekly' ? 7 : 14)))
    return shipDay(new Date(y, m + i, Math.min(date, new Date(y, m + i + 1, 0).getDate())))
  })
}

const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' })
const dayLong = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
export const formatDay = (d: Date, long = false) => (long ? dayLong : day).format(d)

const SIZES: Size[] = ['100g', '200g', '500g', '1kg']
const GRIND_IDS: Grind[] = ['whole-bean', 'coarse', 'medium', 'fine']

export function planFromParams(p: URLSearchParams): SubscriptionPlan {
  const pick = <T extends string>(v: string | null, ok: readonly T[], fallback: T) =>
    ok.includes(v as T) ? (v as T) : fallback
  const qty = Number(p.get('qty'))
  return {
    coffee: p.get('coffee') ?? '',
    size: pick(p.get('size'), SIZES, '200g'),
    grind: pick(p.get('grind'), GRIND_IDS, 'whole-bean'),
    qty: Number.isInteger(qty) && qty >= 1 && qty <= 10 ? qty : 1,
    every: pick(p.get('every'), FREQUENCIES.map((f) => f.id), 'biweekly'),
  }
}

export const planToParams = (plan: SubscriptionPlan) =>
  new URLSearchParams({ ...plan, qty: String(plan.qty) }).toString()

export const planPrice = (plan: SubscriptionPlan, coffee: Coffee | undefined) => {
  const price = coffee?.offers[plan.size]?.price
  return price === undefined ? undefined : price * plan.qty
}

export const planName = (plan: SubscriptionPlan, coffee?: Coffee) =>
  coffee?.name ?? (plan.coffee === ROASTERS_CHOICE ? 'Roaster’s choice' : 'No coffee chosen')
