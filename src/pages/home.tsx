import { ArrowRight } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { getCoffees, peekCoffees } from '@/api'
import { BagCarousel } from '@/components/coffee/bag-carousel'
import { bagReady } from '@/lib/bags'
import { ProductCard } from '@/components/coffee/product-card'
import { Button } from '@/components/ui/button'
import { OriginMap } from '@/components/common/origin-map'
import { BREW_METHODS, METHOD_GRIND, slugify } from '@/lib/brew'
import { flavorsIn } from '@/lib/flavors'
import { useContact } from '@/lib/nav'
import { originOf } from '@/lib/options'
import { PREVIEW } from '@/lib/preview'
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
      <div className="flex flex-col gap-26 pt-18 pb-16 md:gap-36 md:pt-28 md:pb-36">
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

function Hero({ coffees }: { coffees: Coffee[] }) {
  const ready = bagReady(coffees)
  const fresh = ready.filter((c) => c.isNew)

  return (
    <section className={`${wrap} flex flex-col items-center pt-24 text-center md:pt-30 lg:pt-28`}>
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
      <div className="mt-6 w-screen overflow-x-clip md:mt-8 md:w-full">
        <BagCarousel coffees={(fresh.length > 1 ? fresh : ready).slice(0, 6)} />
      </div>
    </section>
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
      <div className="-mt-3 flex snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto px-6 pt-3 [scrollbar-width:none] md:mt-0 md:grid md:pt-0 md:grid-cols-2 md:gap-x-7 md:gap-y-14 md:overflow-visible md:px-0 lg:grid-cols-4">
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
  const places = (list: Coffee[]) => [...new Set(list.map(originOf))]
  const regions = places(coffees.filter((c) => c.country === 'Indonesia' && c.region && !c.region.includes('&')))
  const abroad = places(coffees.filter((c) => c.country && c.country !== 'Indonesia'))
  const shopLink = (origin: string) => `/shop?origin=${encodeURIComponent(origin)}`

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
        <div className="flex flex-col gap-5 md:col-span-2 md:gap-6">
          <ul aria-label="Indonesian regions" className="flex flex-wrap gap-x-7 md:gap-x-9">
            {regions.map((region) => (
              <li key={region}>
                <Link
                  to={shopLink(region)}
                  className="flex min-h-12 items-center font-heading text-2xl font-semibold tracking-[-0.02em] decoration-1 underline-offset-[6px] hover:underline md:min-h-14 md:text-[28px]"
                >
                  {region}
                </Link>
              </li>
            ))}
          </ul>
          {abroad.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-5 text-ink/80">
              <p id="origins-abroad">And from further away:</p>
              <ul aria-labelledby="origins-abroad" className="flex flex-wrap gap-x-5">
                {abroad.map((country) => (
                  <li key={country}>
                    <Link
                      to={shopLink(country)}
                      className="flex min-h-11 items-center text-ink decoration-1 underline-offset-[5px] hover:underline"
                    >
                      {country}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

function About() {
  return (
    <section className={`${wrap} grid items-center gap-7 md:grid-cols-2 md:gap-[clamp(28px,5vw,80px)]`}>
      <span className="grain block h-65 rounded-lg md:aspect-[5/4] md:h-auto">
        <img
          src="/images/roastery-loading.webp"
          alt="Loading green coffee into the roaster at the Gustavo roastery"
          loading="lazy"
          className="photo absolute inset-0 size-full object-cover object-[50%_40%]"
        />
      </span>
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
