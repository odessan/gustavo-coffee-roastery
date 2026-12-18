import type { CartLine, Coffee, Grind, OrderStatus, Size } from '@/types'

export const MAX_QTY = 10

export const GRAMS: Record<Size, number> = { '100g': 100, '200g': 200, '500g': 500, '1kg': 1000 }

export const PARCEL_GRAMS: Record<Size, number> = { '100g': 150, '200g': 250, '500g': 550, '1kg': 1050 }

export const GRINDS: { id: Exclude<Grind, 'whole-bean'>; label: string; hint: string }[] = [
  { id: 'coarse', label: 'Coarse', hint: 'French press, cold brew' },
  { id: 'medium', label: 'Medium', hint: 'V60, Kalita, drip' },
  { id: 'fine', label: 'Fine', hint: 'Espresso, moka pot' },
]

export const sizeLabel = (s: Size) => s.replace(/(\d)([a-z])/, '$1 $2')

export const priceOf = (c: Coffee, s: Size) => c.offers[s]?.price ?? c.price
export const firstInStock = (c: Coffee) => c.sizes.find((s) => !c.offers[s]?.soldOut) ?? c.sizes[0]
export const startSize = (c: Coffee) => (c.offers[c.priceSize]?.soldOut ? firstInStock(c) : c.priceSize)
export const compareSize = (c: Coffee): Size => (c.offers['200g'] && (c.soldOut || !c.offers['200g'].soldOut) ? '200g' : startSize(c))
export const comparePrice = (c: Coffee) => priceOf(c, compareSize(c))
export const pricePerGram = (c: Coffee) => comparePrice(c) / GRAMS[compareSize(c)]

export const placeOf = (c: Coffee) => [c.region, c.country].filter(Boolean).join(', ')

export const originOf = (c: Coffee) => (c.country === 'Indonesia' ? c.region.split(',').at(-1)!.trim() || c.country : c.country)

export function cartLimit(lines: CartLine[], c: Coffee, size: Size, grind: Grind) {
  const bags = lines.filter((l) => l.slug === c.slug && l.size === size)
  const stock = c.offers[size]?.stock ?? Infinity
  const inStock = Math.max(0, stock - bags.reduce((n, l) => n + l.qty, 0))
  const perLine = MAX_QTY - (bags.find((l) => l.grind === grind)?.qty ?? 0)
  return {
    room: Math.max(0, Math.min(inStock, perLine)),
    note: inStock < perLine || stock < MAX_QTY ? `Only ${stock} ${stock === 1 ? 'bag' : 'bags'} in stock` : `${MAX_QTY} bags is the most per order`,
  }
}
export const grindLabel = (g: Grind) =>
  g === 'whole-bean' ? 'Whole bean' : `${GRINDS.find((x) => x.id === g)?.label} grind`
export const itemLabel = (s: Size, g: Grind) => `${sizeLabel(s)}, ${grindLabel(g).toLowerCase()}`

export const ORDER_STEPS: { status: OrderStatus; label: string; detail: string }[] = [
  { status: 'paid', label: 'Paid', detail: '' },
  { status: 'roasting', label: 'Roasting', detail: 'Roasting and shipping happen Monday to Saturday.' },
  { status: 'shipped', label: 'Shipped', detail: 'Paid by 3 pm ships the same day, later orders by the next working day. JNE, Sentral Cargo or an instant courier.' },
  { status: 'delivered', label: 'Delivered', detail: '[Delivery time to confirm]' },
]

export const orderStatusLabel = (s: OrderStatus) =>
  ORDER_STEPS.find((x) => x.status === s)?.label ?? (s === 'pending' ? 'Awaiting payment' : 'Cancelled')

export const REVIEW_MAX = 600
