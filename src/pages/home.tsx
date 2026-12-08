import { ArrowRight, Search } from 'lucide-react'
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { getCoffees, peekCoffees } from '@/api'
import { ProductCard } from '@/components/coffee/product-card'
import { PhotoHero, heroPill, heroPillIcon } from '@/components/common/photo-hero'
import { PhotoPlaceholder } from '@/components/common/photo-placeholder'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { BREW_METHODS, slugify } from '@/lib/brew'
import { FLAVORS } from '@/lib/flavors'
import { OriginMap } from '@/components/common/origin-map'
import type { Coffee } from '@/types'

const wrap = 'mx-auto w-full max-w-[1360px] px-6 md:px-14'

export function HomePage() {
  const [coffees, setCoffees] = useState<Coffee[]>(() => peekCoffees() ?? [])

  useEffect(() => {
    getCoffees().then(setCoffees)
  }, [])

  return (
    <>
      <Hero />
      <div className="flex flex-col gap-26 pt-6 pb-16 md:gap-36 md:pt-12 md:pb-36">
        <LatestReleases coffees={coffees.filter((c) => c.isNew)} />
        <div className="flex flex-col gap-26 [contain-intrinsic-size:auto_4000px] [content-visibility:auto] md:gap-36">
        <Moods />
        <BrewMethods />
        <Origins coffees={coffees} />
        <section className={wrap}>
          <Wholesale />
        </section>
        <About />
        <Reviews />
        <section className={wrap}>
          <ReleaseList />
        </section>
        </div>
      </div>
    </>
  )
}

function SectionHead({ kicker, title, children }: { kicker: string; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="flex flex-col gap-2.5 md:gap-3.5">
        <span className="label">{kicker}</span>
        <h2 className="text-[28px] leading-[1.1] md:text-[clamp(28px,3.2vw,44px)] md:leading-[1.05]">{title}</h2>
      </div>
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

function Hero() {
  return (
    <PhotoHero
      image={{
        src: '/images/roastery-kalita.webp',
        srcSet: '/images/roastery-kalita-640.webp 640w, /images/roastery-kalita.webp 1024w',
        alt: 'Freshly ground coffee in a Kalita Wave dripper, seen from above',
      }}
      kicker="Specialty coffee roastery in Indonesia"
      title="Specialty coffee, carefully sourced and roasted."
      text="From Kerinci to Bali, coffees picked for one clear flavour, and roasted so every bag tastes the way we meant it to."
    >
      <Link to="/find" className={heroPill}>
        Find your coffee
        <span aria-hidden className={heroPillIcon}>
          <Search className="size-5" strokeWidth={1.6} />
        </span>
      </Link>
      <Link to="/shop" className="hit text-[15px] font-medium underline underline-offset-4">
        or shop all coffee
      </Link>
    </PhotoHero>
  )
}

function LatestReleases({ coffees }: { coffees: Coffee[] }) {
  return (
    <section className="flex flex-col gap-7 md:mx-auto md:w-full md:max-w-[1360px] md:gap-11 md:px-14">
      <div className="px-6 md:px-0">
        <SectionHead kicker="New this month" title="Latest releases">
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

function Moods() {
  return (
    <section
      className={`${wrap} grid items-start gap-7 lg:grid-cols-[minmax(0,440px)_1fr] md:gap-[clamp(28px,4vw,64px)]`}
    >
      <div className="flex flex-col gap-3 md:gap-3.5">
        <SectionHead kicker="Find your coffee" title="What are you in the mood for?" />
        <p className="leading-[1.7] text-ink-2 md:text-[17px]">
          No jargon needed. Pick a feeling and we'll match it to what's on the shelf.
        </p>
        <Link to="/find" className="hidden pt-1.5 font-medium text-cherry md:block">
          Take the two-question quiz
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
        {FLAVORS.map((m) => (
          <Link
            key={m.family}
            to={`/find?mood=${m.family}`}
            className={`flex min-h-29 flex-col justify-between gap-3 rounded-lg p-[18px] text-ink transition-transform duration-160 ease-out hover:-translate-y-0.5 md:min-h-35 md:p-5 ${m.bg}`}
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
      <SectionHead kicker="Shop by brew method" title="How do you brew?">
        <span className="hidden text-[15px] text-ink-2 md:block">
          Matching coffees, with the recipe for that method.
        </span>
      </SectionHead>
      <ul className="grid grid-cols-2 gap-x-6 border-b border-line md:grid-cols-4 md:gap-x-10">
        {BREW_METHODS.map((m) => (
          <li key={m} className="border-t border-line">
            <Link
              to={`/learn/brew/${slugify(m)}`}
              className="group flex h-14 items-center justify-between font-heading text-[17px] font-semibold tracking-[-0.01em] md:h-16 md:text-xl"
            >
              <span className="decoration-1 underline-offset-[5px] group-hover:underline">{m}</span>
              <ArrowRight
                aria-hidden
                className="size-4 text-cherry transition-transform duration-160 ease-out group-hover:translate-x-0.5 motion-reduce:transition-none"
              />
            </Link>
          </li>
        ))}
      </ul>
      <p className="text-[13px] text-ink-2 md:hidden">Each opens matching coffees with the recipe for that method.</p>
    </section>
  )
}

function Origins({ coffees }: { coffees: Coffee[] }) {
  const regions = new Map<string, Coffee[]>()
  for (const c of [...coffees].sort((a, b) => Number(a.country !== 'Indonesia') - Number(b.country !== 'Indonesia'))) {
    const key = c.country === 'Indonesia' ? c.region : `${c.region}, ${c.country}`
    regions.set(key, [...(regions.get(key) ?? []), c])
  }

  return (
    <section className="room text-ink">
      <div
        className={`${wrap} grid gap-10 py-18 md:grid-cols-[minmax(0,400px)_1fr] md:items-center md:gap-x-[clamp(28px,5vw,80px)] md:gap-y-16 md:py-[clamp(80px,9vw,144px)]`}
      >
        <div className="flex flex-col gap-3.5 md:gap-4">
          <span className="label text-ink/65">Where it comes from</span>
          <h2 className="text-[28px] leading-[1.1] md:text-[clamp(28px,3.2vw,44px)] md:leading-[1.05]">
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
                to={list.length === 1 ? `/coffee/${list[0].slug}` : '/shop'}
                className="flex items-start justify-between gap-4 py-6 md:py-5"
              >
                <span className="flex flex-col gap-1">
                  <span className="font-heading text-xl font-semibold md:text-[22px]">
                    {list[0].country === 'Indonesia' ? region : `And one guest: ${region}`}
                  </span>
                  <span className="text-sm text-ink/80">
                    {list.map((c) => c.name).join(', ')}, {list[0].altitude}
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
      <PhotoPlaceholder className="h-65 md:aspect-[5/4] md:h-auto">[Photo: Albert Gustavo at the roaster]</PhotoPlaceholder>
      <div className="flex max-w-[540px] flex-col gap-7 md:gap-5">
        <span className="label">About Gustavo</span>
        <p className="font-heading text-[26px] leading-[1.2] font-medium tracking-[-0.01em] md:text-[clamp(26px,2.8vw,38px)] md:leading-[1.15] md:tracking-[-0.015em]">
          “We are a coffee roastery that focuses on becoming the bridge for coffee and people.”
        </p>
        <p className="leading-[1.7] text-ink-2 md:text-[17px]">
          Founded by Albert Gustavo, roasting local and imported coffee for cafés and homes across Indonesia.
        </p>
        <dl className="grid grid-cols-3 gap-2 md:gap-3">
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
        </dl>
        <Link to="/about" className="hit self-start border-b border-ink pb-px text-[15px] font-medium">
          Read our story
        </Link>
      </div>
    </section>
  )
}

function Reviews() {
  return (
    <section className={`${wrap} flex flex-col gap-6 md:hidden`}>
      <span className="label">What drinkers say</span>
      <div className="flex min-h-[150px] flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-line-strong bg-sand p-4 text-center">
        <span className="label">[Real reviews only]</span>
        <span className="text-[13px] text-ash">
          Connect Plugo product reviews, or quote Tokopedia / Shopee reviews with their source shown.
        </span>
      </div>
    </section>
  )
}

function Wholesale() {
  return (
    <div className="flex flex-col gap-3.5 rounded-lg bg-cherry-deep px-6 py-10 text-ink md:gap-4 md:p-[clamp(28px,4vw,48px)]">
      <span className="label text-ink/75">Wholesale</span>
      <h2 className="text-[28px] leading-[1.1] md:text-[clamp(28px,3.2vw,44px)] md:leading-[1.05]">
        Coffee for your café, restaurant, hotel, or padel court.
      </h2>
      <p className="leading-[1.7] text-ink/85 md:text-[17px]">
        Partners range from cafés and hotels to barbershops, padel venues and offices.
      </p>
      <Link
        to="/wholesale"
        className="mt-1.5 flex h-13 items-center justify-center rounded-lg bg-ink px-6 font-semibold text-cherry-deep md:mt-2 md:self-start"
      >
        Ask about wholesale
      </Link>
    </div>
  )
}

function ReleaseList() {
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    toast('Sign-up isn’t open yet', { description: 'The release list opens soon. Follow new coffees in the shop until then.' })
  }

  return (
    <div className="pink-band flex flex-col gap-[22px] rounded-lg px-6 py-10 md:gap-4 md:p-[clamp(28px,4vw,48px)]">
      <span className="label text-stone">The release list</span>
      <h2 className="text-[28px] leading-[1.1] md:text-[clamp(28px,3.2vw,44px)] md:leading-[1.05]">
        Hear about a coffee before it sells out.
      </h2>
      <p className="max-w-[46ch] leading-[1.7] md:text-[17px]">
        New and limited lots, a brewing note with each one, and the occasional roastery event.
        <span className="md:hidden"> Around twice a month.</span>
      </p>
      <form onSubmit={onSubmit} className="mt-1 flex flex-col gap-3 md:mt-2 md:flex-row md:flex-wrap md:gap-2">
        <label htmlFor="release-list-email" className="label text-stone md:sr-only">
          Email address
        </label>
        <Input
          id="release-list-email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          className="h-13 border-stone/70 bg-transparent px-3.5 text-base text-stone placeholder:text-stone/75 md:flex-[1_1_220px]"
        />
        <Button type="submit" className="h-13 bg-stone px-6 text-base text-cream hover:bg-stone/85">
          Join the list
        </Button>
      </form>
    </div>
  )
}
