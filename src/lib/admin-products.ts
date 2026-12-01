import type { AdminProduct, ProductStatus, Size } from '@/types'

export const SIZES: Size[] = ['100g', '200g', '500g', '1kg']

export const BASES = ['Washed', 'Fullwashed', 'Natural', 'Classic natural', 'Honey', 'Anaerobic natural']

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

export const origin = (p: AdminProduct) => [p.region, p.country].filter(Boolean).join(' · ')

export const slugify = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

export function filterProducts(products: AdminProduct[], params: URLSearchParams) {
  const q = (params.get('q') ?? '').trim().toLowerCase()
  const category = params.get('category') ?? 'all'
  const status = params.get('status') ?? 'all'
  const sort = params.get('sort') ?? 'name'
  const rows = products.filter(
    (p) =>
      (category === 'all' || p.category === category) &&
      (status === 'all' || p.status === status) &&
      (!q || [p.name, p.region, p.country, p.process, ...p.notes].join(' ').toLowerCase().includes(q)),
  )
  const byName = (a: AdminProduct, b: AdminProduct) => +a.name.startsWith('[') - +b.name.startsWith('[') || a.name.localeCompare(b.name)
  const price = (p: AdminProduct) => listedPrice(p) ?? Infinity
  return rows.sort((a, b) => (sort === 'price' && price(a) !== price(b) ? price(a) - price(b) : byName(a, b)))
}
