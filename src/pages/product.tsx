import { ArrowRight, Clock, Flame, Heart, Info, Minus, Plus, Truck } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { getCoffee, getRelatedCoffees, getWishlist, peekCoffee, setSaved } from '@/api'
import { useCart } from '@/cart/cart-context'
import { Choice, Radio } from '@/components/common/choice'
import { LoadFailed } from '@/components/common/load-failed'
import { Ph } from '@/components/common/ph'
import { PhotoPlaceholder } from '@/components/common/photo-placeholder'
import { StickyBar } from '@/components/common/sticky-bar'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { BagStage, LabelStage } from '@/components/coffee/label-stage'
import { ProductCard } from '@/components/coffee/product-card'
import { SizePicker } from '@/components/coffee/size-picker'
import { RECIPE_FIELDS, RECIPE_METHODS } from '@/lib/brew'
import { FLAVORS, PROFILE_AXES } from '@/lib/flavors'
import { formatIDR } from '@/lib/format'
import { useContact, useServerDown } from '@/lib/nav'
import { GRINDS, cartLimit, itemLabel, placeOf, sizeLabel, startSize } from '@/lib/options'
import { PREVIEW } from '@/lib/preview'
import { termsIn } from '@/lib/processes'
import { cn } from '@/lib/utils'
import type { Coffee, FlavorFamily, Grind, RelatedCoffee, Size } from '@/types'

const wrap = 'mx-auto w-full max-w-[1360px] px-6 md:px-14'
const h2 = 'text-[28px] leading-[1.1] md:text-[clamp(24px,2.4vw,32px)]'
const layout =
  'md:mx-auto md:max-w-[1360px] md:px-14 md:pt-5 lg:grid lg:grid-cols-2 lg:items-start lg:gap-[clamp(28px,4vw,72px)] xl:grid-cols-[minmax(0,1fr)_minmax(0,540px)]'


const SHIPPING: { icon: typeof Truck; text: string }[] = [
  { icon: Clock, text: 'Instant and same-day delivery [areas]: order by 3 pm' },
  { icon: Truck, text: 'JNE and Sentral Cargo: order by 3 pm, Monday to Saturday' },
  { icon: Flame, text: 'Roast date on the bag [confirm]' },
]

export function ProductPage() {
  const { slug = '' } = useParams()
  const [loaded, setLoaded] = useState<{ slug: string; coffee: Coffee | null }>()
  const [related, setRelated] = useState<RelatedCoffee[]>([])
  const coffee = loaded?.slug === slug ? loaded.coffee : peekCoffee(slug) || undefined
  const handoff = useLocation().state as { label?: string; families?: FlavorFamily[]; size?: Size } | null
  const down = useServerDown()

  useEffect(() => {
    getCoffee(slug).then((c) => setLoaded({ slug, coffee: c ?? null }))
    getRelatedCoffees(slug).then(setRelated)
  }, [slug])

  if (coffee === undefined && down) {
    return (
      <div className={`${wrap} py-16 md:py-24`}>
        <LoadFailed what="this coffee" />
      </div>
    )
  }

  if (coffee === undefined) {
    return (
      <div aria-busy="true" aria-label="Loading coffee" className={`${layout} min-h-[150svh] pb-16`}>
        {handoff?.label ? (
          <BagStage src={handoff.label} alt="" families={handoff.families ?? []} />
        ) : (
          <Skeleton className="aspect-square bg-sand md:rounded-lg" />
        )}
        <div className="flex flex-col gap-4 px-6 pt-[22px] md:px-0 md:pt-8 lg:pt-0">
          <Skeleton className="h-3 w-1/3 bg-sand" />
          <Skeleton className="h-10 w-3/4 bg-sand" />
          <Skeleton className="h-6 w-2/3 bg-sand" />
        </div>
      </div>
    )
  }

  if (coffee === null) {
    return (
      <section className={`${wrap} flex flex-col items-start gap-4 py-16 md:py-24`}>
        <span className="label">Not found</span>
        <h1 className="text-4xl md:text-6xl">We can’t find that coffee</h1>
        <p className="text-ink-2">It may have sold out and been taken off the shelf.</p>
        <Button asChild className="h-12 px-5 text-[15px]">
          <Link to="/shop">Browse all coffee</Link>
        </Button>
      </section>
    )
  }

  return <Product key={coffee.slug} coffee={coffee} related={related} picked={handoff?.size} />
}

function Product({ coffee: c, related, picked }: { coffee: Coffee; related: RelatedCoffee[]; picked?: Size }) {
  const { lines, add, setOpen } = useCart()
  const contact = useContact()
  const navigate = useNavigate()
  const [size, setSize] = useState<Size>(() => (picked && c.offers[picked]?.soldOut === false ? picked : startSize(c)))
  const [grind, setGrind] = useState<Grind>('whole-bean')
  const [wanted, setQty] = useState(1)
  const mainAdd = useRef<HTMLButtonElement>(null)
  const [saved, setSavedState] = useState(false)
  useEffect(() => {
    getWishlist().then((list) => setSavedState(list.includes(c.slug)))
  }, [c.slug])
  const toggleSaved = () =>
    setSaved(c.slug, !saved).then((list) => {
      const now = list.includes(c.slug)
      setSavedState(now)
      toast(now ? 'Saved to your wishlist' : 'Removed from your wishlist', {
        description: c.name,
        action: now ? { label: 'View', onClick: () => navigate('/account?tab=wishlist') } : undefined,
        duration: 3000,
      })
    }, () => toast(saved ? `${c.name} is still saved` : `${c.name} isn’t saved`, { description: 'We couldn’t reach the store. Try again.' }))

  const offer = c.offers[size]!
  const discount = offer.compareAtPrice && Math.round((1 - offer.price / offer.compareAtPrice) * 100)
  const summary = itemLabel(size, grind)
  const { room, note } = cartLimit(lines, c, size, grind)
  const qty = Math.min(wanted, Math.max(1, room))
  const instead = related.find((r) => !r.coffee.soldOut)?.coffee

  const addToCart = () => {
    if (room) {
      add({ slug: c.slug, size, grind, qty })
      return setOpen(true)
    }
    toast(note, {
      description: `${c.name}, ${sizeLabel(size)}. All in your cart already.`,
      icon: <img src={c.image} alt="" className="size-12 rounded-lg object-cover" />,
      classNames: { icon: 'size-12! mr-1! shrink-0' },
      action: { label: 'View', onClick: () => setOpen(true) },
      duration: 3000,
    })
  }

  return (
    <div className="pb-0 md:pb-36">
      <section className={layout}>
        <Gallery coffee={c} />

        <div className="flex flex-col gap-10 px-6 pt-[22px] md:gap-11 md:px-0 md:pt-8 lg:pt-0">
          <div className="flex flex-col gap-4">
            <nav aria-label="Breadcrumb" className="label">
              <Link to="/shop" className="hit hover:text-ink">
                Shop
              </Link>{' '}
              /{' '}
              <Link to={`/shop?category=${c.category}`} className="hit hover:text-ink">
                {c.categoryName}
              </Link>
            </nav>
            <h1 className="name-display">{c.name}</h1>
            <p className="text-[15px] text-ink-2 md:text-base">
              {placeOf(c)}
              {(c.soldOut || c.isNew) && (
                <span className={cn('rounded-md bg-ink/12 px-2 py-1 text-[13px] font-medium text-ink', placeOf(c) && 'ml-3')}>
                  {c.soldOut ? 'Sold out' : 'New release'}
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <p className="font-heading text-[22px] leading-[1.25] font-medium tracking-[-0.01em] md:text-[26px] md:leading-[1.2]">
              {c.notes.join(', ')}
            </p>
            {c.description ? (
              <p className="max-w-[60ch] leading-[1.65] text-ink-2">{c.description}</p>
            ) : (
              PREVIEW && <p className="leading-[1.65] text-ash">[Two-sentence description from the roastery]</p>
            )}
          </div>

          <div className="flex flex-col gap-7">
            <div className="flex items-center justify-between gap-3 border-t pt-5">
              <div className="flex flex-col gap-1">
                <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 font-mono">
                  <span className="text-[22px] md:text-2xl">{formatIDR(offer.price)}</span>
                  {offer.compareAtPrice && (
                    <>
                      <span className="text-sm text-ash line-through md:text-[15px]">{formatIDR(offer.compareAtPrice)}</span>
                      <span className="label text-cherry">−{discount}%</span>
                    </>
                  )}
                </p>
                {(c.sizes.length === 1 || c.soldOut) && <span className="text-sm text-ink-2">{sizeLabel(size)} bag{c.soldOut && ', sold out'}</span>}
              </div>
              <button
                type="button"
                aria-pressed={saved}
                aria-label={saved ? 'Saved to wishlist' : 'Save to wishlist'}
                onClick={toggleSaved}
                className="flex size-11 flex-none items-center justify-center rounded-full text-ink-2 hover:text-ink aria-pressed:text-cherry"
              >
                <Heart aria-hidden className={`size-[22px] ${saved ? 'fill-current' : ''}`} strokeWidth={1.6} />
              </button>
            </div>

            {c.soldOut ? (
              <div className="flex flex-col items-start gap-4">
                <p className="max-w-[44ch] leading-[1.65] text-ink-2">
                  {instead ? `Every bag is gone. ${instead.name} is the closest we have in stock.` : 'Every bag is gone.'}
                </p>
                <div className="flex w-full flex-wrap gap-2">
                  <Button asChild className="h-[52px] flex-[1_1_220px] px-5 text-base md:h-[54px]">
                    <Link to={instead ? `/coffee/${instead.slug}` : '/shop'}>{instead ? `See ${instead.name}` : 'See all coffee'}</Link>
                  </Button>
                  <Button asChild variant="outline" className="h-[52px] flex-[1_1_220px] border-ink bg-transparent px-5 text-base md:h-[54px]">
                    <a href={`${contact.wa}?text=${encodeURIComponent(`Hi Gustavo, will ${c.name} be back?`)}`} target="_blank" rel="noopener">
                      Ask if it’s coming back
                    </a>
                  </Button>
                </div>
              </div>
            ) : (
              <>
                {c.sizes.length > 1 && (
                  <div className="@container flex flex-col gap-3">
                    <span aria-hidden className="label text-ink">
                      Bag size
                    </span>
                    <SizePicker coffee={c} size={size} onChange={setSize} tiles />
                  </div>
                )}

                <Choice legend="Beans or ground">
                  <div className="grid grid-cols-2 overflow-hidden rounded-lg border border-ink">
                    <Radio name="form" checked={grind === 'whole-bean'} onChange={() => setGrind('whole-bean')} segment>
                      Whole bean
                    </Radio>
                    <Radio name="form" checked={grind !== 'whole-bean'} onChange={() => setGrind('medium')} segment>
                      Ground
                    </Radio>
                  </div>
                  {grind !== 'whole-bean' && (
                    <div className="flex flex-col gap-2 pt-1" role="radiogroup" aria-label="Grind size">
                      {GRINDS.map((g) => (
                        <label
                          key={g.id}
                          className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-lg border border-line-strong px-3.5 text-[15px] has-checked:border-ink has-checked:bg-sand has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"
                        >
                          <input
                            type="radio"
                            name="grind"
                            className="sr-only"
                            checked={grind === g.id}
                            onChange={() => setGrind(g.id)}
                          />
                          {g.label}
                          <span className="text-right text-[13px] text-ink-2">{g.hint}</span>
                        </label>
                      ))}
                    </div>
                  )}
                  <p className="text-[13px] text-ash">
                    Whole bean stays fresh longest. We grind to order if you don’t have a grinder.
                  </p>
                </Choice>

                <div className="flex flex-wrap gap-2 pt-1">
                  <div
                    role="group"
                    aria-label="Quantity"
                    className="flex h-[52px] items-center rounded-lg border border-line-strong md:h-[54px]"
                  >
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-11 aria-disabled:opacity-50 aria-disabled:hover:bg-transparent"
                      aria-label="Decrease quantity"
                      aria-disabled={qty <= 1 || undefined}
                      onClick={() => setQty(Math.max(1, qty - 1))}
                    >
                      <Minus className="size-[18px]" strokeWidth={1.6} />
                    </Button>
                    <span aria-live="polite" className="min-w-6 text-center font-mono text-[15px]">
                      {qty}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-11 aria-disabled:opacity-50 aria-disabled:hover:bg-transparent"
                      aria-label={qty >= room ? note : 'Increase quantity'}
                      aria-disabled={qty >= room || undefined}
                      onClick={() => qty < room && setQty(qty + 1)}
                    >
                      <Plus className="size-[18px]" strokeWidth={1.6} />
                    </Button>
                  </div>
                  <Button ref={mainAdd} className="h-[52px] flex-[1_1_160px] text-base md:h-[54px]" onClick={addToCart}>
                    Add to cart
                  </Button>
                  <Button
                    variant="outline"
                    className="h-[52px] flex-[1_1_100%] border-ink bg-transparent text-base md:h-[54px] md:flex-[1_1_140px]"
                    onClick={() => {
                      if (room) add({ slug: c.slug, size, grind, qty })
                      navigate('/checkout')
                    }}
                  >
                    Buy now
                  </Button>
                  <p role="status" className="basis-full text-[13px] text-ink-2 empty:hidden">
                    {qty >= room && (room ? `${note}.` : `${note}. All in your cart already.`)}
                  </p>
                </div>
              </>
            )}
          </div>

          {!c.soldOut && <section aria-labelledby="ships" className="flex flex-col gap-3 rounded-lg border bg-paper p-4 md:p-5">
            <h2 id="ships" className="label">
              When it ships
            </h2>
            <ul className="flex flex-col gap-2.5 text-[13px] text-ink-2 md:text-sm">
              {SHIPPING.filter((s) => PREVIEW || !s.text.includes('[confirm]')).map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-start gap-3">
                  <Icon aria-hidden className="mt-px size-[18px] flex-none text-crema" strokeWidth={1.6} />
                  <span>
                    <Ph text={text} />
                  </span>
                </li>
              ))}
            </ul>
          </section>}
        </div>
      </section>

      <section
        className={`${wrap} grid gap-18 pt-18 lg:auto-cols-fr lg:grid-flow-col lg:gap-[clamp(28px,4vw,56px)] md:pt-[clamp(80px,9vw,144px)]`}
      >
        <LotCard coffee={c} />
        <FlavourProfile coffee={c} />
        <Recipe coffee={c} />
      </section>

      {PREVIEW && c.region && (
        <section
          className={`${wrap} grid items-center gap-[22px] pt-18 md:grid-cols-2 md:gap-[clamp(28px,5vw,80px)] md:pt-[clamp(80px,9vw,144px)]`}
        >
          <PhotoPlaceholder className="h-60 md:aspect-[4/3] md:h-auto">
            [Photo: {c.producer ?? 'producer'} / {c.region}]
          </PhotoPlaceholder>
          <div className="flex max-w-[560px] flex-col gap-4">
            <h2 className={h2}>From {c.region}</h2>
            <p className="leading-[1.65] text-ash">
              [120 words from the roastery: who the producer is, the farm, how this lot reached Gustavo, why it was chosen.]
            </p>
          </div>
        </section>
      )}

      {PREVIEW && <section id="reviews" className={`${wrap} flex scroll-mt-20 flex-col gap-5 pt-18 md:pt-[clamp(80px,9vw,144px)]`}>
        <span className="label">Reviews</span>
        <div className="flex flex-col gap-2 rounded-lg border border-dashed border-line-strong p-5 md:max-w-[560px]">
          <span className="font-heading text-lg font-semibold">No reviews yet</span>
          <span className="text-sm leading-normal text-ink-2">Reviews will show here once they open.</span>
        </div>
      </section>}

      {related.length > 0 && (
        <section className="flex flex-col gap-6 pt-12 pb-10 md:mx-auto md:max-w-[1360px] md:gap-10 md:px-14 md:pt-[clamp(80px,9vw,144px)] md:pb-0">
          <h2 className={`${h2} px-6 md:px-0`}>If you enjoyed this</h2>
          <div className="flex snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto px-6 [scrollbar-width:none] md:grid md:grid-cols-2 md:gap-x-7 md:gap-y-14 md:overflow-visible md:px-0 lg:grid-cols-4">
            {related.map(({ coffee: r, reason }) => (
              <div key={r.slug} className="flex w-[264px] shrink-0 snap-start flex-col gap-3 md:w-auto [&>article]:flex-1">
                <span className="label text-cherry">{reason}</span>
                <ProductCard coffee={r} />
              </div>
            ))}
          </div>
        </section>
      )}

      {!c.soldOut && (
        <StickyBar button={mainAdd} className="lg:hidden">
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="truncate text-[13px] font-semibold">
              {qty > 1 && `${qty} × `}
              {summary}
            </span>
            <span className="font-mono text-[13px] text-ink-2">{formatIDR(offer.price * qty)}</span>
          </div>
          <Button className="h-[52px] flex-1 text-base" onClick={addToCart}>
            Add to cart
          </Button>
        </StickyBar>
      )}
    </div>
  )
}

function Gallery({ coffee: c }: { coffee: Coffee }) {
  const [active, setActive] = useState(0)
  const slides = [
    <BagStage key="bag" src={c.image} alt={`A bag of ${c.name}`} families={c.flavorFamilies} />,
    <LabelStage
      key="label"
      closeUp
      src={c.image}
      alt={`${c.name} label: ${[c.notes.join(', '), placeOf(c)].filter(Boolean).join('; ')}`}
      families={c.flavorFamilies}
    />,
    <span key="beans" className="grain block size-full md:rounded-lg">
      <img
        src="/images/roastery-cooling-tray.webp"
        alt="Fresh roasted beans in the roaster's cooling tray"
        className="photo absolute inset-0 size-full object-cover"
      />
    </span>,
  ]

  return (
    <section aria-label="Product images" className="relative lg:sticky lg:top-24">
      <div
        onScroll={(e) => setActive(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] lg:grid lg:grid-cols-2 lg:gap-3 lg:overflow-visible"
      >
        {slides.map((s, i) => (
          <div key={i} className={`aspect-square w-full shrink-0 snap-start ${i === 0 ? 'lg:col-span-2' : ''}`}>
            {s}
          </div>
        ))}
      </div>
      <div aria-hidden className="absolute inset-x-0 bottom-3.5 flex justify-center gap-1.5 lg:hidden">
        {slides.map((_, i) => (
          <span
            key={i}
            className={`h-1 rounded-full transition-colors ${i === active ? 'w-[18px] bg-ink' : 'w-1.5 bg-ink/30'}`}
          />
        ))}
      </div>
    </section>
  )
}

const isUnscored = (c: Coffee) => PROFILE_AXES.every(([k]) => c.profile[k] === undefined)
const recipesFor = (c: Coffee) => RECIPE_METHODS.filter((b) => PREVIEW || c.recipes?.[b])

function LotCard({ coffee: c }: { coffee: Coffee }) {
  const [explain, setExplain] = useState(false)
  const terms = termsIn(c.process)
  const alone = !PREVIEW && isUnscored(c) && !recipesFor(c).length
  const missing = (v: string | undefined, label: string) => v ?? (PREVIEW && <span className="text-ash">[{label}]</span>)

  const rows: [string, ReactNode][] = [
    ['Country', c.country],
    ['Region', c.region],
    ['Producer', missing(c.producer, 'Producer to confirm')],
    ['Elevation', c.altitude],
    ['Variety', c.variety],
    [
      'Process',
      c.process && <div key="process" className="flex flex-col gap-3">
        <button
          type="button"
          aria-expanded={explain}
          onClick={() => setExplain((e) => !e)}
          className="hit self-start text-left underline decoration-dotted underline-offset-[5px]"
        >
          {c.process}
          <Info aria-hidden className="ml-1.5 inline size-4 align-[-3px]" strokeWidth={1.6} />
        </button>
        {explain && (
          <p className="rounded-lg bg-ink px-3.5 py-3 text-[13px] leading-[1.55] text-stone/90">
            {terms.map((t) => (
              <span key={t.term}>
                <b className="text-stone">{t.term}:</b> {t.text}{' '}
              </span>
            ))}
          </p>
        )}
      </div>,
    ],
    ['Harvest', missing(c.harvest, 'Harvest')],
    ['Roast', c.roast],
    ['Roasted on', missing(c.roastedOn, 'Batch date')],
    [
      'Flavour',
      c.flavorFamilies.length > 0 && (
        <span key="flavour" className="flex flex-wrap gap-2">
          {FLAVORS.filter((f) => c.flavorFamilies.includes(f.family)).map((f) => (
            <Link
              key={f.family}
              to={`/shop?flavor=${f.family}`}
              aria-label={`More ${f.label.toLowerCase()} coffees`}
              className={`group inline-flex h-11 items-center gap-1.5 rounded-full px-4 font-sans text-sm font-medium text-ink ${f.bg}`}
            >
              {f.label}
              <ArrowRight
                aria-hidden
                className="size-4 transition-transform duration-160 ease-out group-hover:translate-x-0.5"
                strokeWidth={1.8}
              />
            </Link>
          ))}
        </span>
      ),
    ],
  ]

  return (
    <section aria-labelledby="lot" className="flex flex-col gap-4">
      <h2 id="lot" className={`${h2} mb-2`}>
        Coffee details
      </h2>
      <dl className={cn('border-b', alone && 'md:grid md:grid-cols-2 md:gap-x-[clamp(28px,4vw,72px)]')}>
        {rows.filter(([, value]) => value).map(([term, value]) => (
          <div
            key={term}
            className="grid grid-cols-[104px_minmax(0,1fr)] items-baseline gap-3 border-t py-3 font-mono text-[13px] leading-[1.5] tabular-nums md:grid-cols-[112px_minmax(0,1fr)] md:text-sm"
          >
            <dt className="label">{term}</dt>
            <dd className="min-w-0">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-[13px] leading-[1.6] text-ink-2">
        Every batch is logged in Cropster and checked against this coffee’s profile, so your bag matches the last one.
      </p>
    </section>
  )
}

function FlavourProfile({ coffee: c }: { coffee: Coffee }) {
  const axes = PROFILE_AXES.filter(([k]) => PREVIEW || c.profile[k] !== undefined)
  const unscored = isUnscored(c)
  if (unscored && !PREVIEW) return null
  return (
    <div className="flex flex-col gap-4">
      <h2 className={`${h2} mb-2`}>How it drinks</h2>
      {PREVIEW && unscored && (
        <p className="border-t pt-3 text-xs text-ash">[Acidity, sweetness and body from the roastery’s cupping notes]</p>
      )}
      {!unscored && axes.map(([k, axis, lo, hi]) => {
        const v = c.profile[k]
        return (
          <div key={k} className="flex flex-col gap-2">
            <div className="flex justify-between font-mono text-[13px]">
              <span className="label text-ink-2">{axis}</span>
              {v === undefined ? <span className="text-ash">[–]</span> : <span className="tabular-nums">{v} / 5</span>}
            </div>
            {v === undefined ? (
              <div className="h-px bg-line-strong" />
            ) : (
              <>
                <div aria-hidden className="h-1 rounded-full bg-line-strong">
                  <div className="h-full rounded-full bg-ink" style={{ width: `${v * 20}%` }} />
                </div>
                <div className="flex justify-between text-xs text-ash">
                  <span>{lo}</span>
                  <span>{hi}</span>
                </div>
              </>
            )}
          </div>
        )
      })}
    </div>
  )
}

function Recipe({ coffee: c }: { coffee: Coffee }) {
  const methods = recipesFor(c)
  if (!methods.length) return null
  return (
    <div className="flex flex-col gap-4">
      <h2 className={`${h2} mb-2`}>Our recipe</h2>
      <Tabs defaultValue={methods[0]} className="gap-4">
        <TabsList className="h-auto gap-1.5 bg-transparent p-0">
          {methods.map((b) => (
            <TabsTrigger
              key={b}
              value={b}
              className="h-11 flex-none rounded-full border border-line-strong px-3.5 text-sm data-[state=active]:border-ink data-[state=active]:bg-ink/14 data-[state=active]:ring-1 data-[state=active]:ring-ink data-[state=active]:ring-inset"
            >
              {b}
            </TabsTrigger>
          ))}
        </TabsList>
        {methods.map((b) => {
          const r = c.recipes?.[b]
          return (
            <TabsContent key={b} value={b} className="flex flex-col gap-4">
              {r ? (
                <dl className="grid grid-cols-2 border-b">
                  {RECIPE_FIELDS.filter(([k]) => PREVIEW || r[k]).map(([k, label]) => (
                    <div key={k} className="flex flex-col gap-1 border-t py-3 odd:pr-3 even:border-l even:pl-4">
                      <dt className="label">{label}</dt>
                      <dd className={`font-mono text-lg font-medium tabular-nums ${r[k] ? 'text-ink' : 'text-ash'}`}>
                        {r[k] ?? '[–]'}
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="border-t pt-3 text-xs text-ash">[{b} recipe for this coffee from the roastery]</p>
              )}
              {b === 'V60' && (
                <Link to="/learn/brew/v60" className="hit self-start text-[15px] font-medium link">
                  Read the V60 guide
                </Link>
              )}
            </TabsContent>
          )
        })}
      </Tabs>
    </div>
  )
}
