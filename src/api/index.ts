import { sampleCustomer, sampleOrders, samplePlacedOrders } from '@/data/mock/account'
import { articles } from '@/data/mock/articles'
import { brewGuides } from '@/data/mock/brew-guides'
import { coffees } from '@/data/mock/coffees'
import { helpTopics } from '@/data/mock/help'
import { sampleSubscriptions } from '@/data/mock/subscriptions'
import { WHATSAPP_URL } from '@/lib/contact'
import { termsIn } from '@/lib/processes'
import type {
  Article,
  BrewGuide,
  Coffee,
  Customer,
  HelpTopic,
  Order,
  PlacedOrder,
  RelatedCoffee,
  SearchResults,
  Subscription,
  WholesaleInquiry,
} from '@/types'

export async function getCoffees(): Promise<Coffee[]> {
  return coffees
}

export async function getCoffee(slug: string): Promise<Coffee | undefined> {
  return coffees.find((c) => c.slug === slug)
}

export async function getRelatedCoffees(slug: string, limit = 4): Promise<RelatedCoffee[]> {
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
    coffees: coffees.filter((c) => hit(c.name, c.country, c.region, c.process, c.variety, ...c.notes)),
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

export async function getOrders(): Promise<Order[]> {
  if (!(await getCustomer())?.sample) return []
  return [
    ...samplePlacedOrders,
    ...sampleOrders.map((o) => {
      const lines = o.lines.map((l) => ({ ...l, price: coffees.find((c) => c.slug === l.slug)?.price ?? 0 }))
      return { ...o, lines, total: lines.reduce((sum, l) => sum + l.price * l.qty, 0) }
    }),
  ].sort((a, b) => b.id.localeCompare(a.id))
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
