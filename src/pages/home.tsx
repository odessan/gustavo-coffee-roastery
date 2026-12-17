import { ArrowRight } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { getCoffees, peekCoffees } from '@/api'
import { CoffeeBag } from '@/components/coffee/coffee-bag'
import { ProductCard } from '@/components/coffee/product-card'
import { PhotoPlaceholder } from '@/components/common/photo-placeholder'
import { Button } from '@/components/ui/button'
import { OriginMap } from '@/components/common/origin-map'
import { BREW_METHODS, METHOD_GRIND, slugify } from '@/lib/brew'
import { flavorsIn, spillFor } from '@/lib/flavors'
import { formatIDR } from '@/lib/format'
import { useContact } from '@/lib/nav'
import { originOf, placeOf, sizeLabel, startSize } from '@/lib/options'
import { PREVIEW } from '@/lib/preview'
import { cn } from '@/lib/utils'
import type { Coffee } from '@/types'

const wrap = 'mx-auto w-full max-w-[1360px] px-6 md:px-14'

export function HomePage() {
  const [coffees, setCoffees] = useState<Coffee[]>(() => peekCoffees() ?? [])

  useEffect(() => {
    getCoffees().then(setCoffees)
  }, [])

  return (
    <>
      <Hero coffees={coffees} />
      <div className="flex flex-col gap-26 pt-6 pb-16 md:gap-36 md:pt-12 md:pb-36">
        <LatestReleases coffees={coffees.filter((c) => c.isNew)} />
        <div className="flex flex-col gap-26 [contain-intrinsic-size:auto_4000px] [content-visibility:auto] md:gap-36">
        <Moods coffees={coffees} />
        <BrewMethods />
        <Origins coffees={coffees} />
        <About />
        <section className={wrap}>
          <NextLots />
        </section>
        <Wholesale />
        </div>
      </div>
    </>
  )
}

const h2 = 'text-[28px] leading-[1.1] text-balance md:text-[clamp(28px,3.2vw,44px)] md:leading-[1.05]'

function SectionHead({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <h2 className={h2}>{title}</h2>
      {children}
    </div>
  )
}

function MoreLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="hit border-b border-ink pb-px text-sm font-medium md:text-[15px]">
      {children}
    </Link>
  )
}

const BEANS = 'absolute top-[400px] w-[360px] max-w-none md:top-[300px] md:w-[560px] lg:top-[30px] lg:w-[min(42vw,600px)] xl:top-[calc(394px+var(--bag)*0.824)] xl:w-[min(36vw,860px)] xl:-translate-y-1/2'

const DETAILS = 'mx-auto w-full max-w-[440px]'

function Hero({ coffees }: { coffees: Coffee[] }) {
  const c = coffees.find((x) => x.isNew && !x.soldOut) ?? coffees.find((x) => !x.soldOut)

  return (
    <section className="relative overflow-hidden [--bag:clamp(260px,calc((100svh-430px)*0.607),380px)]">
      <div className="pointer-events-none absolute inset-0 mask-[linear-gradient(90deg,transparent_3px,black_min(11%,140px),black_calc(100%-min(11%,140px)),transparent_calc(100%-3px))]">
        <img
          src="/images/hero-beans.webp"
          alt=""
          width={1100}
          height={1100}
          className={cn(BEANS, 'left-0 -translate-x-[58%] rotate-12 lg:-translate-x-[48%]')}
        />
        <img
          src="/images/hero-beans.webp"
          alt=""
          width={1100}
          height={1100}
          className={cn(BEANS, 'right-0 translate-x-[58%] rotate-[205deg] lg:translate-x-[52%]')}
        />
      </div>
      <div
        aria-hidden
        className="light-up absolute inset-x-0 bottom-0 h-[640px] bg-[radial-gradient(ellipse_46%_46%_at_50%_42%,var(--light-pool),transparent_72%)] max-lg:hidden"
      />

      <div className={`${wrap} relative flex flex-col items-center pt-24 pb-12 text-center md:pt-30 lg:pt-28`}>
        <h1 className="max-w-[17ch] text-[clamp(34px,10.8vw,42px)] leading-[1.02] tracking-[-0.035em] text-balance md:max-w-[20ch] md:text-[clamp(52px,5vw,72px)] md:leading-[0.98]">
          Specialty coffee, carefully sourced and roasted.
        </h1>
        <div className="mt-7 flex w-full flex-wrap items-center justify-center gap-3">
          <Button asChild className="h-13 px-5 text-[15px] font-semibold max-[359px]:w-full md:px-6">
            <Link to="/shop">Shop all coffee</Link>
          </Button>
          <Button asChild variant="outline" className="h-13 border-line-strong bg-stone px-5 text-[15px] max-[359px]:w-full md:px-6">
            <Link to="/find">Find your coffee</Link>
          </Button>
        </div>

        <div className="mt-10 grid w-full lg:mt-9 lg:grid-cols-[1fr_var(--bag)_1fr] lg:grid-rows-[45fr_24fr_31fr_auto]">
          <div className="group relative mx-auto w-[250px] md:w-[320px] lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:w-full">
            {c && (
              <div
                aria-hidden
                style={spillFor(c.flavorFamilies)}
                className="light-up absolute -inset-x-[45%] -bottom-[9%] h-[34%] bg-[radial-gradient(ellipse_38%_50%_at_34%_60%,var(--spill-a),transparent_72%),radial-gradient(ellipse_38%_50%_at_66%_60%,var(--spill-b),transparent_72%)]"
              />
            )}
            <div className="relative transition-transform duration-280 ease-out group-has-[a:hover]:-translate-y-1.5 motion-reduce:transition-none">
              <CoffeeBag
                priority
                label={c?.image}
                alt={c && `${c.name} coffee label`}
                labelClassName="light-up"
                className="drop-shadow-[0_28px_28px_rgb(0_0_0/0.8)]"
              />
              {c && (
                <Link
                  to={`/coffee/${c.slug}`}
                  state={{ label: c.image, families: c.flavorFamilies, size: startSize(c) }}
                  aria-label={`See ${c.name}`}
                  className="absolute inset-0 rounded-lg"
                />
              )}
            </div>
          </div>

          <div className={cn(DETAILS, 'mt-10 flex min-h-8 flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-[15px] text-ink-2 lg:col-span-3 lg:row-start-4 lg:mt-9 lg:max-w-none lg:justify-center lg:gap-x-3')}>
            {c && (
              <>
                <Link
                  to={`/coffee/${c.slug}`}
                  className="hit font-heading text-[22px] leading-tight font-semibold text-ink underline decoration-ink/40 decoration-1 underline-offset-[6px] hover:decoration-ink lg:text-lg"
                >
                  {c.name}
                </Link>
                <span className="tabular-nums">
                  {formatIDR(c.offers[startSize(c)]?.price ?? c.price)} for {sizeLabel(startSize(c))}
                </span>
              </>
            )}
          </div>

          {c && (
            <dl className={cn(DETAILS, 'mt-5 border-b border-line lg:contents')}>
              <Fact side="right" term="Tastes like" value={c.notes.join(', ')} className="lg:row-start-1" />
              <Fact side="left" term="Grown in" value={placeOf(c)} className="lg:row-start-1" />
              <Fact side="right" term="Process" value={c.process} className="lg:row-start-2" />
              <Fact side="left" term="Altitude" value={c.altitude} className="lg:row-start-2" />
            </dl>
          )}
        </div>

      </div>
    </section>
  )
}

function Fact({ term, value, side, className }: { term: string; value: string; side: 'left' | 'right'; className: string }) {
  if (!value) return null
  const left = side === 'left'
  return (
    <div
      className={cn(
        'flex items-baseline justify-between gap-6 border-t border-line py-3.5 lg:relative lg:flex-col lg:justify-start lg:gap-1 lg:self-end lg:border-0 lg:pt-0 lg:pb-3',
        left ? 'lg:col-start-1 lg:items-end lg:pr-14' : 'lg:col-start-3 lg:items-start lg:pl-14',
        className,
      )}
    >
      <dt className="shrink-0 text-sm text-ink-2">{term}</dt>
      <dd className={cn('text-right font-heading text-base leading-snug font-semibold text-balance lg:text-[21px] xl:max-w-[calc(37vw-var(--bag)/2-78px)]', !left && 'lg:text-left')}>
        {value}
        <span
          aria-hidden
          className={cn('pointer-events-none absolute bottom-0 hidden h-px bg-ink/30 lg:block', left ? '-right-9 left-0' : 'right-0 -left-9')}
        >
          <span className={cn('absolute top-1/2 size-[7px] -translate-y-1/2 rounded-full bg-crema', left ? 'right-0' : 'left-0')} />
        </span>
      </dd>
    </div>
  )
}

function LatestReleases({ coffees }: { coffees: Coffee[] }) {
  return (
    <section className="flex flex-col gap-7 md:mx-auto md:w-full md:max-w-[1360px] md:gap-11 md:px-14">
      <div className="px-6 md:px-0">
        <SectionHead title="Latest releases">
          <MoreLink to="/shop">View all</MoreLink>
        </SectionHead>
      </div>
      <div className="flex snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto px-6 [scrollbar-width:none] md:grid md:grid-cols-2 md:gap-x-7 md:gap-y-14 md:overflow-visible md:px-0 lg:grid-cols-4">
        {coffees.map((c) => (
          <div key={c.slug} className="flex w-[264px] shrink-0 snap-start md:w-auto md:nth-[n+5]:hidden">
            <ProductCard coffee={c} />
          </div>
        ))}
      </div>
    </section>
  )
}

function Moods({ coffees }: { coffees: Coffee[] }) {
  return (
    <section
      className={`${wrap} grid items-start gap-7 lg:grid-cols-[minmax(0,440px)_1fr] md:gap-[clamp(28px,4vw,64px)]`}
    >
      <div className="flex flex-col gap-3 md:gap-3.5">
        <SectionHead title="What are you in the mood for?" />
        <p className="leading-[1.7] text-ink-2 md:text-[17px]">
          No jargon needed. Pick a feeling and we'll match it to what's on the shelf.
        </p>
        <Link to="/find" className="hidden pt-1.5 font-medium link md:block">
          Take the two-question quiz
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
        {flavorsIn(coffees).map((m) => (
          <Link
            key={m.family}
            to={`/find?mood=${m.family}`}
            className={`flex min-h-29 flex-col justify-between gap-3 rounded-lg p-[18px] text-ink transition-transform duration-160 ease-out last:odd:col-span-2 hover:-translate-y-0.5 md:min-h-35 md:p-5 xl:last:col-span-1 xl:last:nth-[3n+1]:col-span-3 xl:last:nth-[3n+2]:col-span-2 ${m.bg}`}
          >
            <b className="font-heading text-[17px] leading-tight font-semibold md:text-[22px]">{m.label}</b>
            <span className="text-xs leading-snug text-ink-2 md:text-sm">{m.hint}</span>
          </Link>
        ))}
      </div>
    </section>
  )
}

function BrewMethods() {
  return (
    <section className={`${wrap} flex flex-col gap-7 md:gap-10`}>
      <div className="flex flex-col gap-3">
        <SectionHead title="How do you brew?" />
        <p className="leading-[1.7] text-ink-2 md:text-[17px]">The right grind for your brewer, and a step-by-step V60 guide.</p>
      </div>
      <ul className="grid grid-cols-2 gap-x-6 border-b border-line md:grid-cols-4 md:gap-x-10">
        {BREW_METHODS.map((m) => (
          <li key={m} className="border-t border-line">
            <Link
              to={`/learn/brew/${slugify(m)}`}
              className="group flex h-14 items-center justify-between font-heading text-[17px] font-semibold tracking-[-0.01em] md:h-16 md:text-xl"
            >
              <span className="whitespace-nowrap decoration-1 underline-offset-[5px] group-hover:underline">{m}</span>
              <span className="ml-auto font-mono md:pr-2.5 text-[11px] font-normal tracking-normal text-ash md:text-[13px]">
                {METHOD_GRIND[m]}<span className="sr-only"> grind</span>
              </span>
              <ArrowRight
                aria-hidden
                className="size-4 flex-none text-cherry max-md:hidden transition-transform duration-160 ease-out group-hover:translate-x-0.5 motion-reduce:transition-none"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Origins({ coffees }: { coffees: Coffee[] }) {
  const regions = new Map<string, Coffee[]>()
  for (const c of [...coffees].sort((a, b) => Number(a.country !== 'Indonesia') - Number(b.country !== 'Indonesia'))) {
    if (!c.country) continue
    const key = c.country === 'Indonesia' ? c.region || c.country : placeOf(c)
    regions.set(key, [...(regions.get(key) ?? []), c])
  }

  const guests = [...regions.values()].filter(([c]) => c.country !== 'Indonesia').length

  return (
    <section className="room text-ink">
      <div
        className={`${wrap} grid gap-10 py-18 md:grid-cols-[minmax(0,400px)_1fr] md:items-center md:gap-x-[clamp(28px,5vw,80px)] md:gap-y-16 md:py-[clamp(80px,9vw,144px)]`}
      >
        <div className="flex flex-col gap-3.5 md:gap-4">
          <h2 className={h2}>
            Mostly Indonesian. Always specific.
          </h2>
          <p className="leading-[1.7] text-ink/80 md:text-[17px]">
            We name the region, the altitude and the process, so you know exactly what's in the bag.
          </p>
        </div>
        <div className="-mx-2 md:mx-0">
          <OriginMap />
        </div>
        <ol className="grid border-b border-ink/15 md:col-span-2 md:grid-cols-3 md:gap-x-10 md:border-b-0">
          {[...regions].map(([region, list]) => (
            <li key={region} className="border-t border-ink/15">
              <Link
                to={
                  list.length === 1
                    ? `/coffee/${list[0].slug}`
                    : `/shop?origin=${encodeURIComponent(originOf(list[0]))}`
                }
                className="flex items-start justify-between gap-4 py-6 md:py-5"
              >
                <span className="flex flex-col gap-1">
                  <span className="font-heading text-xl font-semibold md:text-[22px]">
                    {guests === 1 && list[0].country !== 'Indonesia' ? `And one guest: ${region}` : region}
                  </span>
                  <span className="text-sm text-ink/80">
                    {[...list.map((c) => c.name), list.every((c) => c.altitude === list[0].altitude) && list[0].altitude].filter(Boolean).join(', ')}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

function About() {
  return (
    <section className={`${wrap} grid items-center gap-7 md:grid-cols-2 md:gap-[clamp(28px,5vw,80px)]`}>
      {PREVIEW ? (
        <PhotoPlaceholder className="h-65 md:aspect-[5/4] md:h-auto">[Photo: Albert Gustavo at the roaster]</PhotoPlaceholder>
      ) : (
        <span className="grain block h-65 rounded-lg md:aspect-[5/4] md:h-auto">
          <img
            src="/images/roastery-green-beans.webp"
            alt="Green coffee going into the roaster"
            loading="lazy"
            className="photo absolute inset-0 size-full object-cover"
          />
        </span>
      )}
      <div className="flex max-w-[540px] flex-col gap-7 md:gap-5">
        <h2 className="label">About Gustavo</h2>
        <p className="font-heading text-[26px] leading-[1.2] font-medium tracking-[-0.01em] md:text-[clamp(26px,2.8vw,38px)] md:leading-[1.15] md:tracking-[-0.015em]">
          “We are a coffee roastery that focuses on becoming the bridge for coffee and people.”
        </p>
        <p className="leading-[1.7] text-ink-2 md:text-[17px]">
          Founded by Albert Gustavo, roasting local and imported coffee for cafés and homes across Indonesia.
        </p>
        {PREVIEW && <dl className="grid grid-cols-3 gap-2 md:gap-3">
          {[
            ['[Year]', 'Founded'],
            ['[Year]', 'First café partner'],
            ['Today', 'Cafés & homes'],
          ].map(([value, term]) => (
            <div key={term} className="flex flex-col-reverse gap-1 border-t border-ink pt-2.5 md:pt-3">
              <dt className="text-[13px] text-ink-2 md:text-sm">{term}</dt>
              <dd className="label text-ink">{value}</dd>
            </div>
          ))}
        </dl>}
        <Link to="/about" className="hit self-start border-b border-ink pb-px text-[15px] font-medium">
          Read our story
        </Link>
      </div>
    </section>
  )
}

function NextLots() {
  const contact = useContact()
  return (
    <div className="white-band flex flex-col gap-5 rounded-lg px-6 py-10 md:flex-row md:items-end md:justify-between md:gap-10 md:p-[clamp(32px,4.5vw,64px)]">
      <div className="flex flex-col gap-3.5">
        <h2 className={h2}>Hear about a coffee before it sells out.</h2>
        <p className="max-w-[46ch] leading-[1.7] md:text-[17px]">
          Message us on WhatsApp and ask which new and limited lots are coming up. We reply {contact.days}.
        </p>
      </div>
      <Button asChild className="h-13 flex-none bg-stone px-6 text-base text-cream hover:bg-stone/85">
        <a href={`${contact.wa}?text=${encodeURIComponent('Hi Gustavo, which new coffees are coming up?')}`} target="_blank" rel="noopener">
          Ask on WhatsApp
        </a>
      </Button>
    </div>
  )
}

function Wholesale() {
  return (
    <section className={wrap}>
      <div className="flex flex-col gap-6 border-t border-line pt-10 md:flex-row md:items-end md:justify-between md:gap-10 md:pt-14">
        <div className="flex max-w-[680px] flex-col gap-3.5">
          <h2 className={h2}>Wholesale coffee for your café, restaurant, hotel, or padel court.</h2>
          <p className="leading-[1.7] text-ink-2 md:text-[17px]">
            Partners range from cafés and hotels to barbershops, padel venues and offices.
          </p>
        </div>
        <Button asChild variant="outline" className="h-13 flex-none border-ink bg-transparent px-6 text-base">
          <Link to="/wholesale">Ask about wholesale</Link>
        </Button>
      </div>
    </section>
  )
}
