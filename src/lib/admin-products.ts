import type { AdminCategory, AdminProduct, ProductStatus, Size } from '@/types'

export const SIZES: Size[] = ['100g', '200g', '500g', '1kg']

export const BASES = ['Washed', 'Fullwashed', 'Natural', 'Classic natural', 'Honey', 'Anaerobic natural', 'Carbonic maceration natural', 'Carbonic maceration washed', 'Hermetically sealed natural']

export const ROASTS = ['Light', 'Light to medium', 'Medium', 'Medium to dark', 'Dark']
export const ROAST_SHORT = ['Light', 'Light–med', 'Medium', 'Med–dark', 'Dark']
export const ROAST_TONE = ['bg-line', 'bg-line-strong', 'bg-ash', 'bg-ink-2', 'bg-roast']

export type ProcessParts = { base: string; coferment: boolean; infused: boolean }

export function parseProcess(label: string): ProcessParts {
  const infused = label.startsWith('Infused + ')
  const coferment = label.endsWith(' + co-ferment')
  const core = label.replace(/^Infused \+ /, '').replace(/ \+ co-ferment$/, '')
  return { base: BASES.find((b) => b.toLowerCase() === core.toLowerCase()) ?? '', coferment, infused }
}

export function composeProcess({ base, coferment, infused }: ProcessParts) {
  if (!base) return ''
  return (infused ? `Infused + ${base.toLowerCase()}` : base) + (coferment ? ' + co-ferment' : '')
}

export const STATUS_TEXT: Record<ProductStatus, string> = { live: 'Live', hidden: 'Hidden', draft: 'Draft' }

export const STATUS_HINT: Record<ProductStatus, string> = {
  live: 'Visible on the shop and in search.',
  hidden: 'Reachable by direct link only. Not listed or searchable.',
  draft: 'Only admins can see it.',
}

export const listedPrice = (p: AdminProduct) => p.sizes[p.listed].price

export function stockTotal(p: AdminProduct) {
  const counts = SIZES.map((s) => p.sizes[s].stock).filter((n) => n !== undefined)
  return counts.length ? counts.reduce((a, b) => a + b, 0) : undefined
}

export type StockLevel = 'in' | 'low' | 'out'

export function stockLevel(p: AdminProduct): StockLevel | undefined {
  const n = stockTotal(p)
  if (n === undefined) return undefined
  return n <= 0 ? 'out' : n <= (p.lowStockAlert ?? 10) ? 'low' : 'in'
}

export const STOCK_LEVEL: Record<StockLevel, { label: string; pill: string }> = {
  in: { label: 'In stock', pill: 'border-sand bg-sand text-ink' },
  low: { label: 'Low stock', pill: 'border-cherry bg-paper text-cherry' },
  out: { label: 'Sold out', pill: 'border-ink bg-ink text-paper' },
}

export const stockPill = 'rounded-full border px-[9px] py-[3px] font-mono text-[11px] tracking-[0.06em] whitespace-nowrap uppercase'

export function shelfLabel(products: AdminProduct[] | undefined, slug: string, size: Size) {
  const p = products?.find((x) => x.slug === slug)
  const n = p?.sizes[size].stock
  if (!p || n === undefined) return '[Stock count]'
  if (n < 0) return `${size}: ${n} (short)`
  if (n === 0) return `${size}: 0 (empty)`
  const level = stockLevel(p)
  return level === 'low' || level === 'out' ? `${size}: ${n} (low)` : `${size}: ${n}`
}

export const restockIntent: { slug?: string } = {}

export const tracked = (products: AdminProduct[]) => products.filter((p) => p.status !== 'draft')

export const origin = (p: AdminProduct) => [p.region, p.country].filter(Boolean).join(', ')

export const slugify = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

export const categorySlug = (c: AdminCategory) => slugify(c.slug || c.name)

export function categoryProblem(c: AdminCategory, all: AdminCategory[]): 'name' | 'slug' | undefined {
  if (!c.name.trim()) return 'name'
  const slug = categorySlug(c)
  if (slug === 'new' || all.some((x) => x.id !== c.id && categorySlug(x) === slug)) return 'slug'
}

export function filterProducts(products: AdminProduct[], params: URLSearchParams) {
  const q = (params.get('q') ?? '').trim().toLowerCase()
  const category = params.get('category') ?? 'all'
  const status = params.get('status') ?? 'all'
  const stock = params.get('stock') ?? 'all'
  const sort = params.get('sort') ?? 'name'
  const rows = products.filter(
    (p) =>
      (category === 'all' || p.category === category) &&
      (status === 'all' || p.status === status) &&
      (stock === 'all' || stockLevel(p) === stock) &&
      (!q || [p.name, p.region, p.country, p.process, ...p.notes].join(' ').toLowerCase().includes(q)),
  )
  const byName = (a: AdminProduct, b: AdminProduct) => +a.name.startsWith('[') - +b.name.startsWith('[') || a.name.localeCompare(b.name)
  const by = (p: AdminProduct) => (sort === 'price' ? listedPrice(p) : sort === 'stock' ? stockTotal(p) : undefined) ?? Infinity
  return rows.sort((a, b) => by(a) - by(b) || byName(a, b))
}
