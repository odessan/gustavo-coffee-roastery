
export type FlavorFamily = 'fruity' | 'floral' | 'bright' | 'choc' | 'clean' | 'bold'

export type RoastCategory = 'filter' | 'espresso'

export type Size = '100g' | '200g' | '500g' | '1kg'

export type Grind = 'whole-bean' | 'coarse' | 'medium' | 'fine'

export interface SizeOffer {
  price: number
  compareAtPrice?: number
  soldOut: boolean
  stock?: number
}

export interface Coffee extends Omit<CoffeeSeed, 'category'> {
  category: string
  categoryName: string
  description?: string
  profile: FlavorProfile
  offers: Partial<Record<Size, SizeOffer>>
  priceSize: Size
  soldOut: boolean
}

export interface CoffeeSeed {
  slug: string
  name: string
  category: RoastCategory
  country: string
  region: string
  altitude: string
  variety: string
  process: string
  roast: string
  notes: string[]
  flavorFamilies: FlavorFamily[]
  price: number
  compareAtPrice?: number
  image: string
  isNew: boolean
  sizes: Size[]
  producer?: string
  harvest?: string
  roastedOn?: string
  recipes?: BrewRecipes
}

export type BrewMethod = 'V60' | 'Kalita' | 'AeroPress'

export type BrewRecipes = Partial<Record<BrewMethod, BrewRecipe>>

export interface BrewRecipe {
  dose?: string
  water?: string
  ratio?: string
  grind?: string
  temperature?: string
  time?: string
}

export interface RelatedCoffee {
  coffee: Coffee
  reason: string
}

export interface CartLine {
  slug: string
  size: Size
  grind: Grind
  qty: number
}

type ArticleCategory ='coffee-knowledge' | 'brewing' | 'origins' | 'producers' | 'roasting' | 'news' | 'recipes'

export type ArticleBlock = { type: 'p' | 'h2' | 'quote'; text: string } | { type: 'coffee'; slug: string }

export interface Article {
  slug: string
  title: string
  category: ArticleCategory
  readingMinutes: number
  excerpt: string
  author?: string
  date?: string
  photo?: string
  body?: ArticleBlock[]
  coffees?: string[]
}

export interface SearchResults {
  coffees: Coffee[]
  articles: Article[]
}

export interface BrewGuide {
  method: string
  title: string
  kicker: string
  intro: string
  photo: string
  recipe: { label: string; value: string; note?: string }[]
  equipment: string[]
  steps: { at: string; title: string; text: string }[]
  fixes: { title: string; intro?: string; tips: string[]; tone: 'sour' | 'bitter' | 'plain' }[]
  suits:{ category: RoastCategory; flavors: FlavorFamily[] }
  next?: { method: string; name: string; text: string; image: string; alt: string }
}

export interface EventPhoto {
  id: string
  alt?: string
}

export interface ShopEvent {
  slug: string
  title: string
  startsOn: string
  endsOn?: string
  time?: string
  place: string
  mapUrl?: string
  summary: string
  body?: string
  cover?: EventPhoto
  photos: EventPhoto[]
}

export interface AdminEvent extends ShopEvent {
  status: 'live' | 'draft'
}

export interface WholesaleInquiry {
  name: string
  company: string
  email: string
  phone: string
  businessType?: string
  city: string
  setup?: string
  volume?: string
  notes: string
}

export interface AdminInquiry extends WholesaleInquiry {
  id: string
  at: string
}

export interface ReviewInput {
  slug: string
  rating: number
  text: string
}

export interface OwnReview extends ReviewInput {
  live: boolean
}

export interface Review {
  id: string
  name: string
  rating: number
  text: string
  at: string
}

export type ReviewStatus = 'waiting' | 'live' | 'hidden'

export interface AdminReview extends Review {
  slug: string
  coffee: string
  order: string
  status: ReviewStatus
}

export interface Customer {
  name: string
  email: string
  verified?: boolean
  sample?: boolean
}

export type OrderStatus = 'pending' | 'paid' | 'roasting' | 'shipped' | 'delivered' | 'cancelled'

export interface Order {
  id: string
  placedAt: string
  status: OrderStatus
  lines: (CartLine & { price: number })[]
  total: number
}

export type SavedAddress = PlacedOrder['address'] & { phone: string }

export interface PlacedOrder extends Order {
  lines: (CartLine & { price: number; name: string; image: string })[]
  subtotal: number
  shipping?: number
  contact: { email: string; phone: string }
  address: { name: string; street: string; city: string; postal: string; note?: string; area?: ShippingArea }
  courier?: string
  tracking?: string
  sample?: boolean
}

export interface ShippingArea {
  id: number
  label: string
  city: string
  postal: string
}

export interface ShippingOption {
  id: string
  name: string
  service: string
  etd: string
  cost: number
}

export interface ShippingQuote {
  options: ShippingOption[]
  off: number
}

export interface OrderShipping {
  name: string
  service: string
  etd: string
  cost: number
  off: number
}

export type TrackedOrder = Omit<PlacedOrder, 'contact' | 'address'>

export interface HelpTopic {
  slug: string
  title: string
  intro: string
  layout: 'sections' | 'faq'
  items: { title: string; text: string; link?: { to: string; label: string } }[]
}

export type Frequency = 'weekly' | 'biweekly' | 'monthly'

export interface SubscriptionPlan {
  coffee: string
  size: Size
  grind: Grind
  qty: number
  every: Frequency
}

export type SubscriptionStatus = 'active' | 'paused' | 'cancelled'

export interface Subscription extends SubscriptionPlan {
  id: string
  status: SubscriptionStatus
  next: string
  skipped: string[]
  pausedUntil?: string
  sample?: boolean
}

export type AdminOrderStatus = 'pending' | 'paid' | 'packed' | 'shipped' | 'delivered' | 'cancelled'

export interface AdminOrderLine {
  slug: string
  name: string
  image: string
  size: Size
  grind: Grind
  qty: number
  price: number
}

export interface AdminOrder {
  id: string
  placedAt: string
  status: AdminOrderStatus
  customer: { name: string; city: string; orderNumber: number }
  address?: { name?: string; street: string; city: string; postal: string; note?: string; area?: ShippingArea }
  shipping?: OrderShipping
  phone?: string
  email?: string
  lines: AdminOrderLine[]
  history: Partial<Record<AdminOrderStatus, string>>
  payment?: { by: 'midtrans'; method?: string } | { by: 'admin'; email: string }
  tracking?: string
  sample?: boolean
}

export interface AdminSession {
  email: string
}

export type ProductStatus = 'live' | 'hidden' | 'draft'

export interface ProductSize {
  on: boolean
  price?: number
  oldPrice?: number
  stock?: number
}

export interface StockEntry {
  id: string
  at: string
  slug: string
  name: string
  size: Size
  delta: number
  reason: string
  undone?: boolean
}

export interface FlavorProfile {
  acidity?: number
  sweetness?: number
  body?: number
}

export interface AdminProduct {
  slug: string
  name: string
  category: string
  description: string
  country: string
  region: string
  altitude: string
  variety: string
  producer: string
  harvest: string
  roastedOn?: string
  process: string
  roast: string
  notes: string[]
  flavorFamilies: FlavorFamily[]
  profile: FlavorProfile
  recipes?: BrewRecipes
  sizes: Record<Size, ProductSize>
  discount?: number
  listed: Size
  grinds: Grind[]
  status: ProductStatus
  isNew: boolean
  lowStockEmail: boolean
  lowStockAlert?: number
  image?: string
}

export interface AdminCategory {
  id: string
  name: string
  pill: string
  slug: string
  description: string
  show: boolean
}

export type PaymentMethod = 'qris' | 'ewallet' | 'va' | 'card'
export type AdminNotice = 'low' | 'sold' | 'paid' | 'sheet'

export interface ShippingZone {
  id: string
  name: string
  rate?: number
  days: string
}

export type StoreContact = Pick<StoreSettings, 'name' | 'email' | 'whatsapp' | 'days' | 'shipOffFrom' | 'shipOff'> & { hasEvents?: boolean }

export interface StoreSettings {
  name: string
  email: string
  whatsapp: string
  days: string
  address: string
  city: string
  rates: 'flat' | 'live'
  zones: ShippingZone[]
  cutoff: string
  shipOffFrom?: number
  shipOff?: number
  discount: number
  methods: PaymentMethod[]
  notifyEmail: string
  notices: Record<AdminNotice, boolean>
}
