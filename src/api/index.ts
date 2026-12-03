import { sampleAddress, sampleContact, sampleCustomer, samplePlacedOrders } from '@/data/mock/account'
import { articles } from '@/data/mock/articles'
import { brewGuides } from '@/data/mock/brew-guides'
import { coffees } from '@/data/mock/coffees'
import { helpTopics } from '@/data/mock/help'
import { sampleSubscriptions } from '@/data/mock/subscriptions'
import { WHATSAPP_URL } from '@/lib/contact'
import { termsIn } from '@/lib/processes'
import { http, markServerDown } from '@/api/http'
import type {
  AdminCategory,
  AdminProduct,
  Article,
  BrewGuide,
  Coffee,
  Customer,
  HelpTopic,
  PlacedOrder,
  RelatedCoffee,
  SavedAddress,
  SearchResults,
  Size,
  Subscription,
  WholesaleInquiry,
} from '@/types'

const SIZE_ORDER: Size[] = ['100g', '200g', '500g', '1kg']

const shopGet = <T>(path: string) =>
  http<T>(path).catch((): Promise<T> => {
    markServerDown()
    return new Promise(() => {})
  })

const getCategories = () => shopGet<AdminCategory[]>('/api/categories')

function toCoffee(p: AdminProduct, categories: AdminCategory[]): Coffee | undefined {
  const sizes = SIZE_ORDER.filter((s) => p.sizes[s].on && p.sizes[s].price)
  const category = categories.find((c) => c.id === p.category)
  if (p.status !== 'live' || !sizes.length || !category) return undefined
  const offers = Object.fromEntries(
    sizes.map((s) => [s, { price: p.sizes[s].price!, compareAtPrice: p.sizes[s].oldPrice, soldOut: (p.sizes[s].stock ?? 1) <= 0 }]),
  ) as Coffee['offers']
  const listed = offers[p.listed] ?? offers[sizes[0]]!
  const seed = coffees.find((c) => c.slug === p.slug)
  return {
    ...seed,
    slug: p.slug,
    name: p.name,
    category: category.slug,
    categoryName: category.name,
    description: p.description.trim() || undefined,
    country: p.country,
    region: p.region,
    altitude: p.altitude,
    variety: p.variety,
    process: p.process,
    roast: p.roast,
    notes: p.notes,
    flavorFamilies: p.flavorFamilies,
    producer: p.producer.trim() || undefined,
    harvest: p.harvest.trim() || undefined,
    price: listed.price,
    compareAtPrice: listed.compareAtPrice,
    image: p.image ?? seed?.image ?? '',
    isNew: p.isNew,
    sizes,
    offers,
    soldOut: sizes.every((s) => offers[s]!.soldOut),
  }
}

export async function getCoffees(): Promise<Coffee[]> {
  const [products, categories] = await Promise.all([shopGet<AdminProduct[]>('/api/products'), getCategories()])
  return products.flatMap((p) => toCoffee(p, categories) ?? [])
}

export async function getCoffee(slug: string): Promise<Coffee | undefined> {
  return (await getCoffees()).find((c) => c.slug === slug)
}

export async function getShopCategories(): Promise<{ slug: string; name: string; label: string; description: string }[]> {
  const [categories, live] = await Promise.all([getCategories(), getCoffees()])
  return categories
    .filter((c) => c.show && live.some((coffee) => coffee.category === c.slug))
    .map((c) => ({ slug: c.slug, name: c.name, label: c.pill || c.name, description: c.description }))
}

export async function getRelatedCoffees(slug: string, limit = 4): Promise<RelatedCoffee[]> {
  const coffees = await getCoffees()
  const self = coffees.find((c) => c.slug === slug)
  if (!self) return []
  const distinctive = (c: Coffee) => termsIn(c.process).map((t) => t.term).filter((t) => t !== 'Natural')
  const rules: ((c: Coffee) => string | undefined)[] = [
    (c) => (c.process === self.process ? 'Same process' : undefined),
    (c) => {
      const term = distinctive(self).find((t) => distinctive(c).includes(t))
      return term && `Also ${term.toLowerCase()}`
    },
    (c) => (c.flavorFamilies.some((f) => self.flavorFamilies.includes(f)) ? 'Similar flavour' : undefined),
    (c) => (c.region === self.region ? `Also from ${c.region}` : undefined),
    (c) => (c.country === self.country ? `Also from ${c.country}` : undefined),
  ]
  return coffees
    .filter((c) => c.slug !== slug)
    .map((coffee) => {
      const rank = rules.findIndex((rule) => rule(coffee))
      return { coffee, rank, reason: rank === -1 ? '' : rules[rank](coffee)! }
    })
    .filter((r) => r.rank !== -1)
    .sort((a, b) => a.rank - b.rank)
    .map(({ coffee, reason }) => ({ coffee, reason }))
    .slice(0, limit)
}

export async function getArticles(): Promise<Article[]> {
  return articles
}

export async function getArticle(slug: string): Promise<Article | undefined> {
  return articles.find((a) => a.slug === slug)
}

export async function searchAll(query: string): Promise<SearchResults> {
  const q = query.trim().toLowerCase()
  if (!q) return { coffees: [], articles: [] }
  const hit = (...fields: string[]) => fields.some((f) => f.toLowerCase().includes(q))
  return {
    coffees: (await getCoffees()).filter((c) => hit(c.name, c.country, c.region, c.process, c.variety, ...c.notes)),
    articles: articles.filter((a) => hit(a.title, a.excerpt)),
  }
}

export async function getBrewGuide(method: string): Promise<BrewGuide | undefined> {
  return brewGuides.find((g) => g.method === method)
}

export async function getHelpTopics(): Promise<HelpTopic[]> {
  return helpTopics
}

export async function sendWholesaleInquiry(i: WholesaleInquiry): Promise<{ continueUrl?: string }> {
  const rows: [string, string | undefined][] = [
    ['Name', i.name],
    ['Company', i.company],
    ['Email', i.email],
    ['Phone', i.phone],
    ['Business', i.businessType],
    ['City', i.city],
    ['Setup', i.setup],
    ['Monthly volume', i.volume],
    ['Notes', i.notes],
  ]
  const text = ['Hi Gustavo, a wholesale inquiry:', ...rows.filter(([, v]) => v?.trim()).map(([k, v]) => `${k}: ${v!.trim()}`)]
  return { continueUrl: `${WHATSAPP_URL}?text=${encodeURIComponent(text.join('\n'))}` }
}

const SESSION = 'gustavo-customer'

export async function getCustomer(): Promise<Customer | undefined> {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(SESSION) ?? 'null')
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? (saved as Customer) : undefined
  } catch {
    return undefined
  }
}

function keep(customer: Customer) {
  try {
    sessionStorage.setItem(SESSION, JSON.stringify(customer))
  } catch {
  }
  return customer
}

export async function signIn(_email: string, _password: string): Promise<Customer> {
  return keep(sampleCustomer)
}

export async function createAccount(name: string, email: string, _password: string): Promise<Customer> {
  return keep({ name, email })
}

export async function signOut(): Promise<void> {
  try {
    sessionStorage.removeItem(SESSION)
  } catch {
  }
}

export async function getOrders(): Promise<PlacedOrder[]> {
  if (!(await getCustomer())?.sample) return []
  return [...samplePlacedOrders].sort((a, b) => b.id.localeCompare(a.id))
}

export async function getSavedAddresses(): Promise<SavedAddress[]> {
  return (await getCustomer())?.sample ? [{ ...sampleAddress, phone: sampleContact.phone }] : []
}

export async function getPlacedOrder(id: string): Promise<PlacedOrder | undefined> {
  return samplePlacedOrders.find((o) => o.id === id)
}

const phoneDigits = (s: string) => s.replace(/\D/g, '').replace(/^0/, '62')

export async function findOrder(number: string, emailOrPhone: string): Promise<PlacedOrder | undefined> {
  const id = number.trim().replace(/^#/, '').toUpperCase()
  const contact = emailOrPhone.trim().toLowerCase()
  const phone = phoneDigits(contact)
  return samplePlacedOrders.find(
    (o) =>
      o.id === id &&
      (contact.includes('@') ? o.contact.email.toLowerCase() === contact : phone.length >= 8 && phone === phoneDigits(o.contact.phone)),
  )
}

const WISHLIST = 'gustavo-wishlist'

export async function getWishlist(): Promise<string[]> {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(WISHLIST) ?? '[]')
    return Array.isArray(saved) ? saved.filter((s) => typeof s === 'string') : []
  } catch {
    return []
  }
}

export async function setSaved(slug: string, saved: boolean): Promise<string[]> {
  const list = (await getWishlist()).filter((s) => s !== slug)
  const next = saved ? [slug, ...list] : list
  try {
    localStorage.setItem(WISHLIST, JSON.stringify(next))
  } catch {
  }
  return next
}

const SUBS = 'gustavo-subscriptions'

export async function getSubscriptions(): Promise<Subscription[]> {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(SUBS) ?? 'null')
    if (Array.isArray(saved)) return saved as Subscription[]
  } catch {
  }
  return sampleSubscriptions()
}

export async function saveSubscription(sub: Subscription): Promise<Subscription[]> {
  const all = (await getSubscriptions()).map((s) => (s.id === sub.id ? sub : s))
  try {
    sessionStorage.setItem(SUBS, JSON.stringify(all))
  } catch {
  }
  return all
}
