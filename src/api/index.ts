import { brewGuides } from '@/data/mock/brew-guides'
import { coffees } from '@/data/mock/coffees'
import { helpTopics } from '@/data/mock/help'
import { waUrl } from '@/lib/contact'
import { termsIn } from '@/lib/processes'
import { ApiError, http, markServerDown } from '@/api/http'
import type {
  AdminCategory,
  AdminProduct,
  Article,
  BrewGuide,
  CartLine,
  Coffee,
  Customer,
  HelpTopic,
  OwnReview,
  PlacedOrder,
  TrackedOrder,
  RelatedCoffee,
  Review,
  ReviewInput,
  SavedAddress,
  ShopEvent,
  SearchResults,
  StoreContact,
  ShippingArea,
  ShippingQuote,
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

let events: ShopEvent[] | undefined

export const peekEvents = () => events

export const getEvents = async () => (events = await shopGet<ShopEvent[]>('/api/events'))

export const getContact = () => shopGet<StoreContact>('/api/store')

function toCoffee(p: AdminProduct, categories: AdminCategory[]): Coffee | undefined {
  const sizes = SIZE_ORDER.filter((s) => p.sizes[s].on && p.sizes[s].price)
  const category = categories.find((c) => c.id === p.category)
  if (p.status !== 'live' || !sizes.length || !category) return undefined
  const offers = Object.fromEntries(
    sizes.map((s) => [s, { price: p.sizes[s].price!, compareAtPrice: p.sizes[s].oldPrice, soldOut: (p.sizes[s].stock ?? 1) <= 0, stock: p.sizes[s].stock }]),
  ) as Coffee['offers']
  const priceSize = offers[p.listed] ? p.listed : sizes[0]
  const listed = offers[priceSize]!
  return {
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
    profile: p.profile ?? {},
    producer: p.producer.trim() || undefined,
    harvest: p.harvest.trim() || undefined,
    roastedOn: p.roastedOn?.trim() || undefined,
    recipes: p.recipes,
    price: listed.price,
    compareAtPrice: listed.compareAtPrice,
    image: p.image ?? coffees.find((c) => c.slug === p.slug)?.image ?? '',
    isNew: p.isNew,
    sizes,
    offers,
    priceSize,
    soldOut: sizes.every((s) => offers[s]!.soldOut),
  }
}

type Catalogue = { coffees: Coffee[]; categories: AdminCategory[] }
type ShopCategory = { slug: string; name: string; label: string; description: string }

const CATALOGUE_FRESH_MS = 60_000
let catalogue: { at: number; data: Promise<Catalogue>; value?: Catalogue } | undefined

function loadCatalogue(): Promise<Catalogue> {
  if (catalogue && Date.now() - catalogue.at < CATALOGUE_FRESH_MS) return catalogue.data
  const entry: NonNullable<typeof catalogue> = {
    at: Date.now(),
    value: catalogue?.value,
    data: Promise.all([shopGet<AdminProduct[]>('/api/products'), shopGet<AdminCategory[]>('/api/categories')]).then(([products, categories]) => {
      const value = { coffees: products.flatMap((p) => toCoffee(p, categories) ?? []), categories }
      entry.value = value
      return value
    }),
  }
  catalogue = entry
  return entry.data
}

const shopCategories = ({ coffees, categories }: Catalogue): ShopCategory[] =>
  categories
    .filter((c) => c.show && coffees.some((coffee) => coffee.category === c.slug) && coffees.some((coffee) => coffee.category !== c.slug))
    .map((c) => ({ slug: c.slug, name: c.name, label: c.pill || c.name, description: c.description }))

export const peekCoffees = () => catalogue?.value?.coffees

export const peekCoffee = (slug: string) => catalogue?.value && (catalogue.value.coffees.find((c) => c.slug === slug) ?? null)

export const peekShopCategories = () => catalogue?.value && shopCategories(catalogue.value)

export async function getCoffees(): Promise<Coffee[]> {
  return (await loadCatalogue()).coffees
}

export async function getCoffee(slug: string): Promise<Coffee | undefined> {
  return (await getCoffees()).find((c) => c.slug === slug)
}

export async function getShopCategories(): Promise<ShopCategory[]> {
  return shopCategories(await loadCatalogue())
}

export async function getRelatedCoffees(slug: string, limit = 4): Promise<RelatedCoffee[]> {
  const coffees = await getCoffees()
  const self = coffees.find((c) => c.slug === slug)
  if (!self) return []
  const distinctive = (c: Coffee) => termsIn(c.process).map((t) => t.term).filter((t) => t !== 'Natural')
  const rules: ((c: Coffee) => string | undefined)[] = [
    (c) => (self.process && c.process === self.process ? 'Same process' : undefined),
    (c) => {
      const term = distinctive(self).find((t) => distinctive(c).includes(t))
      return term && `Also ${term.toLowerCase()}`
    },
    (c) => (c.flavorFamilies.some((f) => self.flavorFamilies.includes(f)) ? 'Similar flavour' : undefined),
    (c) => (self.region && c.region === self.region ? `Also from ${c.region}` : undefined),
    (c) => (self.country && c.country === self.country ? `Also from ${c.country}` : undefined),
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
  return []
}

export async function getArticle(slug: string): Promise<Article | undefined> {
  return (await getArticles()).find((a) => a.slug === slug)
}

export const searchWords = (query: string) => query.toLowerCase().split(/\s+/).filter(Boolean)

export async function searchAll(query: string): Promise<SearchResults> {
  const words = searchWords(query)
  if (!words.length) return { coffees: [], articles: [] }
  const hit = (...fields: string[]) => {
    const text = fields.join(' ').toLowerCase()
    return words.every((w) => text.includes(w))
  }
  return {
    coffees: (await getCoffees()).filter((c) => hit(c.name, c.country, c.region, c.process, c.variety, ...c.notes)),
    articles: (await getArticles()).filter((a) => hit(a.title, a.excerpt)),
  }
}

export async function getBrewGuide(method: string): Promise<BrewGuide | undefined> {
  return brewGuides.find((g) => g.method === method)
}

export async function getHelpTopics(): Promise<HelpTopic[]> {
  return helpTopics
}

export async function sendWholesaleInquiry(i: WholesaleInquiry): Promise<{ saved: boolean; continueUrl: string }> {
  const saved = await http('/api/wholesale', 'POST', i).then(
    () => true,
    () => false,
  )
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
  return { saved, continueUrl: `${waUrl((await getContact()).whatsapp)}?text=${encodeURIComponent(text.join('\n'))}` }
}

const orMissing = <T, F>(path: string, missing: number, fallback: F) =>
  http<T>(path).catch((e): F | Promise<never> => {
    if (e instanceof ApiError && e.status === missing) return fallback
    if (e instanceof ApiError && e.status === 0) {
      markServerDown()
      return new Promise(() => {})
    }
    throw e
  })

export async function getCustomer(): Promise<Customer | undefined> {
  return (await orMissing<Customer | null, undefined>('/api/session', 401, undefined)) ?? undefined
}

const WISHLIST = 'gustavo-wishlist'

function localWishlist(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(WISHLIST) ?? '[]')
    return Array.isArray(saved) ? saved.filter((s) => typeof s === 'string') : []
  } catch {
    return []
  }
}

function keepLocal(list: string[] | undefined) {
  try {
    if (list) localStorage.setItem(WISHLIST, JSON.stringify(list))
    else localStorage.removeItem(WISHLIST)
  } catch {
  }
  return list ?? []
}

async function startSession(path: string, body: Record<string, string>): Promise<Customer> {
  const customer = await http<Customer>(path, 'POST', { ...body, wishlist: localWishlist() })
  keepLocal(undefined)
  return customer
}

export async function signIn(email: string, password: string): Promise<Customer> {
  return startSession('/api/session', { email, password })
}

export async function createAccount(name: string, email: string, password: string): Promise<Customer> {
  return startSession('/api/accounts', { name, email, password })
}

export async function signOut(): Promise<void> {
  await http('/api/session', 'DELETE')
}

export async function requestPasswordReset(email: string): Promise<void> {
  await http('/api/password-reset', 'POST', { email })
}

export async function setNewPassword(token: string, password: string): Promise<void> {
  await http('/api/password', 'POST', { token, password })
}

export async function verifyEmail(token: string): Promise<void> {
  await http('/api/verify-email', 'POST', { token })
}

export async function resendVerification(): Promise<void> {
  await http('/api/account/verify-email', 'POST')
}

export async function getOrders(): Promise<PlacedOrder[]> {
  return orMissing<PlacedOrder[], PlacedOrder[]>('/api/account/orders', 401, [])
}

export async function getReviews(slug: string): Promise<Review[]> {
  return http<Review[]>(`/api/reviews/${encodeURIComponent(slug)}`).catch(() => [])
}

export async function getMyReviews(): Promise<OwnReview[]> {
  return http('/api/account/reviews')
}

export async function sendReview(review: ReviewInput): Promise<OwnReview> {
  return http('/api/account/reviews', 'POST', review)
}

export async function getSavedAddresses(): Promise<SavedAddress[]> {
  if (!(await getCustomer())) return []
  return orMissing<SavedAddress[], SavedAddress[]>('/api/account/addresses', 401, [])
}

export async function placeOrder(order: { lines: CartLine[]; contact: PlacedOrder['contact']; address: PlacedOrder['address']; option: string }): Promise<PlacedOrder> {
  return http('/api/orders', 'POST', order)
}

export async function getShippingAreas(q: string): Promise<ShippingArea[]> {
  return http(`/api/shipping/areas?q=${encodeURIComponent(q)}`)
}

export async function getShippingQuote(area: ShippingArea, lines: CartLine[]): Promise<ShippingQuote> {
  return http('/api/shipping/quote', 'POST', { area, lines })
}

export type Payment = { token: string; clientKey: string; script: string }

const orderPath = (id: string, action?: string, key?: string) =>
  `/api/orders/${encodeURIComponent(id)}${action ? `/${action}` : ''}${key ? `?key=${encodeURIComponent(key)}` : ''}`

export async function payOrder(id: string, key?: string): Promise<Payment> {
  return http(orderPath(id, 'pay', key), 'POST')
}

export async function checkPayment(id: string, key?: string): Promise<PlacedOrder> {
  return http(orderPath(id, 'check', key), 'POST')
}

export async function cancelUnpaidOrder(id: string): Promise<PlacedOrder> {
  return http(orderPath(id, 'cancel'), 'POST')
}

export async function getPlacedOrder(id: string, key?: string): Promise<PlacedOrder | undefined> {
  return orMissing<PlacedOrder, undefined>(orderPath(id, undefined, key), 404, undefined)
}

export async function findOrder(number: string, emailOrPhone: string): Promise<TrackedOrder | undefined> {
  return http<TrackedOrder>('/api/orders/track', 'POST', { number, contact: emailOrPhone }).catch((e) => {
    if (e instanceof ApiError && e.status === 404) return undefined
    throw e
  })
}

export async function getWishlist(): Promise<string[]> {
  if (!(await getCustomer())) return localWishlist()
  return orMissing<string[], undefined>('/api/account/wishlist', 401, undefined).then((list) => list ?? localWishlist())
}

export async function setSaved(slug: string, saved: boolean): Promise<string[]> {
  const local = () => {
    const list = localWishlist().filter((s) => s !== slug)
    return keepLocal(saved ? [slug, ...list] : list)
  }
  if (!(await getCustomer())) return local()
  return http<string[]>('/api/account/wishlist', 'PUT', { slug, saved }).catch((e) => {
    if (!(e instanceof ApiError && e.status === 401)) throw e
    return local()
  })
}

const SUBS = 'gustavo-subscriptions'

export async function getSubscriptions(): Promise<Subscription[]> {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(SUBS) ?? 'null')
    if (Array.isArray(saved)) return saved as Subscription[]
  } catch {
  }
  return []
}

export async function saveSubscription(sub: Subscription): Promise<Subscription[]> {
  const all = (await getSubscriptions()).map((s) => (s.id === sub.id ? sub : s))
  try {
    sessionStorage.setItem(SUBS, JSON.stringify(all))
  } catch {
  }
  return all
}
