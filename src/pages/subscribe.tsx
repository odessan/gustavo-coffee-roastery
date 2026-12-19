import { ArrowRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { getCoffees } from '@/api'
import { Bag } from '@/components/coffee/bag-carousel'
import { Radio } from '@/components/common/choice'
import { Ph } from '@/components/common/ph'
import { Button } from '@/components/ui/button'
import { bagReady } from '@/lib/bags'
import { spillFor } from '@/lib/flavors'
import { formatIDR } from '@/lib/format'
import { labelSet } from '@/lib/label-image'
import { sizeLabel } from '@/lib/options'
import { FREQUENCIES, ROASTERS_CHOICE, deliveryDates, formatDay, nextShipDay } from '@/lib/subscription'
import { cn } from '@/lib/utils'
import type { Coffee, Frequency } from '@/types'

const wrap = 'mx-auto w-full max-w-[1360px] px-6 md:px-14'
const gap = 'pt-[88px] md:pt-[clamp(96px,10vw,160px)]'
const h2 = 'text-[30px] leading-[1.05] tracking-[-0.025em] text-balance md:text-[clamp(32px,3.4vw,48px)]'

const DELIVERIES: Record<Frequency, number> = { weekly: 9, biweekly: 5, monthly: 3 }
const FIRST_SHOWN = 8

const STEPS: [string, string][] = [
  [
    'Choose the coffee',
    'Any coffee on the shelf, or Roaster’s choice: Gustavo picks a different one for each delivery. [Roaster’s choice to confirm.]',
  ],
  ['Set the rhythm', 'Bag size, whole bean or ground, how many bags, and every week, two weeks or month.'],
  ['Change it when you like', 'Skip a delivery, pause, swap the coffee or cancel from your subscription page.'],
]

export function SubscribePage() {
  const [coffees, setCoffees] = useState<Coffee[]>([])
  const [every, setEvery] = useState<Frequency>('biweekly')
  const [all, setAll] = useState(false)
  useEffect(() => {
    getCoffees().then(setCoffees)
  }, [])
  const build = `/subscribe/build?every=${every}`
  const bags = bagReady(coffees)
  const shelf = [...coffees].sort((a, b) => Number(a.soldOut) - Number(b.soldOut))

  return (
    <div className="pb-14 md:pb-[clamp(96px,10vw,160px)]">
      <section aria-labelledby="subscribe-title" className={`${wrap} flex flex-col gap-8 pt-8 md:gap-12 md:pt-[clamp(40px,4.5vw,72px)]`}>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-16">
          <h1
            id="subscribe-title"
            className="max-w-[11ch] text-[44px] leading-[0.98] tracking-[-0.035em] md:text-[clamp(60px,6.6vw,96px)]"
          >
            Coffee that keeps arriving
          </h1>
          <div className="flex flex-col gap-6 lg:max-w-[440px]">
            <p className="max-w-[46ch] text-base leading-[1.6] text-ink-2 md:text-[18px]">
              Choose a coffee, or let Gustavo choose. Set the bag size, the grind and how often. Skip, pause or change it
              whenever you like.
            </p>
            <div className="flex flex-col gap-1 md:flex-row md:items-center md:gap-6">
              <Button asChild className="h-13 gap-2 px-6 text-base">
                <Link to={build}>
                  Build your subscription
                  <ArrowRight aria-hidden className="size-[18px]" strokeWidth={1.6} />
                </Link>
              </Button>
              <Link
                to="/subscribe/manage"
                className="flex min-h-11 items-center justify-center text-[15px] font-medium text-ink-2 underline-offset-4 hover:text-ink hover:underline"
              >
                Manage a subscription
              </Link>
            </div>
          </div>
        </div>
        <Timeline coffees={bags} every={every} onChange={setEvery} />
      </section>

      <section aria-labelledby="how" className={`${wrap} ${gap} grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-[clamp(48px,7vw,112px)]`}>
        <span className="grain relative block aspect-[4/3] overflow-hidden rounded-lg lg:aspect-auto lg:min-h-[520px]">
          <img
            src="/images/roastery-pour.webp"
            alt="Holding a Gustavo cup at the brew bar"
            loading="lazy"
            className="photo absolute inset-0 size-full object-cover"
          />
        </span>
        <div className="flex flex-col justify-center">
          <h2 id="how" className={h2}>
            Three steps, then it runs on its own
          </h2>
          <ol className="mt-8 md:mt-12">
            {STEPS.map(([title, text], i) => (
              <li key={title} className="grid grid-cols-[28px_minmax(0,1fr)] gap-x-3 border-t border-line-strong py-6 md:grid-cols-[48px_minmax(0,1fr)] md:py-8">
                <span aria-hidden className="pt-[3px] text-[15px] text-ash tabular-nums md:pt-1.5">
                  {i + 1}
                </span>
                <div className="flex flex-col gap-2">
                  <h3 className="text-[22px] leading-tight tracking-[-0.02em] md:text-[28px]">{title}</h3>
                  <p className="max-w-[48ch] leading-[1.6] text-ink-2">
                    <Ph text={text} />
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="coffees" className={`${wrap} ${gap}`}>
        <h2 id="coffees" className={h2}>
          Start from a coffee you like
        </h2>
        <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-9 md:mt-12 md:grid-cols-4 md:gap-x-5 md:gap-y-12 lg:grid-cols-5">
          <li className="col-span-2">
            <Link
              to={`/subscribe/build?coffee=${ROASTERS_CHOICE}&every=${every}`}
              className="group flex h-full min-h-[300px] flex-col justify-between gap-6 overflow-hidden rounded-lg border border-line-strong bg-paper p-5 transition-colors duration-200 hover:border-ink md:p-6"
            >
              <span aria-hidden className="flex flex-1 items-center justify-center">
                {bags.slice(0, 4).map((c, i) => (
                  <img
                    key={c.slug}
                    src={c.image}
                    srcSet={labelSet(c.image)}
                    sizes="auto, (min-width: 768px) 13vw, 30vw"
                    alt=""
                    loading="lazy"
                    className="-mx-[5%] aspect-square w-[32%] object-contain shadow-[0_10px_20px_rgb(0_0_0/0.45)] transition-transform duration-300 ease-out group-hover:-translate-y-1 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0"
                    style={{ rotate: `${(i - 1.5) * 5}deg` }}
                  />
                ))}
              </span>
              <span className="flex items-end justify-between gap-4">
                <span className="flex flex-col gap-1">
                  <span className="font-heading text-[24px] leading-tight font-semibold tracking-[-0.02em] md:text-[28px]">Roaster’s choice</span>
                  <span className="text-[15px] text-ink-2">A different coffee each delivery</span>
                  <span className="text-[15px] text-ash">
                    <Ph text="[Price to confirm]" />
                  </span>
                </span>
                <ArrowRight aria-hidden className="mb-1 size-5 shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-1 motion-reduce:transition-none" strokeWidth={1.6} />
              </span>
            </Link>
          </li>
          {(all ? shelf : shelf.slice(0, FIRST_SHOWN)).map((c, i) => (
            <li key={c.slug} className={!all && i >= 6 ? 'md:max-lg:hidden' : undefined}>
              <CoffeeTile coffee={c} every={every} />
            </li>
          ))}
        </ul>
        {!all && shelf.length > FIRST_SHOWN && (
          <Button variant="outline" onClick={() => setAll(true)} className="mt-10 h-13 w-full px-6 text-base md:mt-14 md:w-auto">
            Show all {shelf.length} coffees
          </Button>
        )}
      </section>

      <section aria-labelledby="close" className={`${wrap} ${gap}`}>
        <div className="white-band flex flex-col gap-5 rounded-lg px-6 py-10 md:flex-row md:items-end md:justify-between md:gap-10 md:p-[clamp(32px,4.5vw,64px)]">
          <div className="flex flex-col gap-3">
            <h2 id="close" className="max-w-[16ch] text-[32px] leading-[1.02] tracking-[-0.03em] md:text-[clamp(36px,4vw,60px)]">
              Set it once. We keep the shelf full.
            </h2>
            <p className="max-w-[44ch] leading-[1.6]">Nothing is charged yet. Subscriptions open when payments are connected.</p>
          </div>
          <Link
            to={build}
            className="flex h-13 flex-none items-center justify-center gap-2 rounded-lg bg-stone px-6 text-base font-semibold text-cream transition-colors duration-160 ease-out hover:bg-stone/85"
          >
            Build your subscription
            <ArrowRight aria-hidden className="size-[18px]" strokeWidth={1.6} />
          </Link>
        </div>
      </section>
    </div>
  )
}

function Timeline({ coffees, every, onChange }: { coffees: Coffee[]; every: Frequency; onChange: (f: Frequency) => void }) {
  const first = nextShipDay()
  const dates = deliveryDates(first, every, DELIVERIES.weekly)
  const count = DELIVERIES[every]
  const span = dates[count - 1].getTime() - first.getTime()

  return (
    <div
      className="stage light-up overflow-hidden rounded-lg p-5 md:p-8"
      style={spillFor([coffees[0]?.flavorFamilies[0], coffees[2]?.flavorFamilies[0]].filter((f) => !!f))}
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <fieldset className="md:w-[400px]">
          <legend className="sr-only">How often</legend>
          <div className="grid grid-cols-3 overflow-hidden rounded-lg border border-line-strong bg-stone/60">
            {FREQUENCIES.map((f) => (
              <Radio key={f.id} name="rhythm" checked={every === f.id} onChange={() => onChange(f.id)} segment>
                <span className="px-1 text-center text-sm leading-tight md:text-[15px]">{f.short}</span>
              </Radio>
            ))}
          </div>
        </fieldset>
        <p aria-live="polite" className="text-[15px] text-ink-2 tabular-nums md:text-[17px]">
          <span className="font-semibold text-ink">{count} deliveries</span> in two months
        </p>
      </div>

      <div className="@container mt-8 [--bag:92px] md:mt-12 md:[--bag:clamp(130px,15vw,204px)]">
        <ol aria-label="Example delivery dates" className="relative h-[calc(var(--bag)*1.52+44px)]">
          {dates.map((d, i) => {
            const on = i < count
            const c = coffees.length ? coffees[i % Math.min(coffees.length, 5)] : undefined
            return (
              <li
                key={i}
                aria-hidden={!on || undefined}
                className={cn(
                  'absolute top-0 left-0 w-(--bag) transition-[translate,opacity] duration-600 ease-[cubic-bezier(0.2,0.7,0.3,1)] motion-reduce:transition-none',
                  !on && 'opacity-0',
                )}
                style={{ translate: `calc((100cqw - var(--bag)) * ${Math.min(1, (d.getTime() - first.getTime()) / span)})` }}
              >
                <span className="block aspect-[552/823]">
                  {c ? <Bag coffee={c} /> : <img src="/images/bag.webp" alt="" width={552} height={823} className="size-full" />}
                </span>
                <span className={cn('mt-4 block text-[13px] whitespace-nowrap text-ink tabular-nums md:text-[15px]', every === 'weekly' && i % 3 !== 0 && 'max-md:sr-only')}>
                  {formatDay(d)}
                </span>
              </li>
            )
          })}
        </ol>
      </div>
      <p className="mt-5 border-t border-ink/15 pt-4 text-[13px] leading-[1.5] text-ink-2">
        <Ph text="Subscriptions aren’t open yet: you can try the steps and nothing is charged. These dates are an example, counted from the next roasting day. [Order cut-off to confirm.]" />
      </p>
    </div>
  )
}

function CoffeeTile({ coffee: c, every }: { coffee: Coffee; every: Frequency }) {
  const body = (
    <>
      <img
        src={c.image}
        srcSet={labelSet(c.image)}
        sizes="auto, (min-width: 768px) 25vw, 50vw"
        alt=""
        loading="lazy"
        width={512}
        height={512}
        className="aspect-square w-full rounded-lg object-contain transition-opacity duration-200 group-hover:opacity-85"
      />
      <span className="mt-3.5 block font-heading text-[17px] leading-tight font-semibold underline-offset-4 group-hover:underline md:text-[19px]">{c.name}</span>
      <span className="mt-1.5 line-clamp-2 text-[14px] leading-snug text-ink-2 md:text-[15px]">{c.notes.join(', ')}</span>
      <span className="mt-1.5 block text-[14px] text-ink tabular-nums md:text-[15px]">
        {c.soldOut ? 'Sold out' : `${formatIDR(c.price)} / ${sizeLabel(c.priceSize)}`}
      </span>
    </>
  )
  if (c.soldOut) return <div className="opacity-60">{body}</div>
  return (
    <Link
      to={`/subscribe/build?coffee=${c.slug}&every=${every}`}
      viewTransition
      state={{ label: c.image, families: c.flavorFamilies }}
      onClick={(e) => {
        const img = e.currentTarget.querySelector('img')
        if (img) img.style.viewTransitionName = 'coffee-label'
      }}
      className="group block rounded-lg"
    >
      <span className="sr-only">Subscribe to </span>
      {body}
    </Link>
  )
}
