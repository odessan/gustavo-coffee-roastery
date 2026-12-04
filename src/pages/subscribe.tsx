import { ArrowRight } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { getCoffees } from '@/api'
import { Radio } from '@/components/common/choice'
import { Ph } from '@/components/common/ph'
import { ChangePlate, ChoosePlate, RhythmPlate } from '@/components/subscription/diagrams'
import { BlankLotCard } from '@/components/subscription/plan-fields'
import { Button, buttonVariants } from '@/components/ui/button'
import { spillFor } from '@/lib/flavors'
import { formatIDR } from '@/lib/format'
import { FREQUENCIES, ROASTERS_CHOICE, dayKey, deliveryDates, formatDay, nextShipDay } from '@/lib/subscription'
import type { Coffee, Frequency } from '@/types'

const wrap = 'mx-auto w-full max-w-[1360px] px-6 md:px-14'
const gap = 'pt-[88px] md:pt-[clamp(96px,10vw,160px)]'
const h2 = 'text-[30px] leading-[1.05] tracking-[-0.025em] text-balance md:text-[clamp(32px,3.4vw,48px)]'

const SHELF_NOTE =
  'Example: three coffees, swapped between deliveries. Dates count from the next roasting day; order cut-off [to confirm].'

const SHELF = ['peach-jelly', 'sweet-iced-tea', 'blackcurrant-candy']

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
  useEffect(() => {
    getCoffees().then(setCoffees)
  }, [])
  const build = `/subscribe/build?every=${every}`

  return (
    <div className="pb-14 md:pb-[clamp(96px,10vw,160px)]">
      <section
        aria-labelledby="subscribe-title"
        className={`${wrap} grid gap-5 pt-6 md:gap-8 md:pt-[clamp(48px,6vw,96px)] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:gap-[clamp(32px,5vw,88px)]`}
      >
        <div className="flex flex-col gap-4 md:gap-6 lg:gap-7">
          <h1
            id="subscribe-title"
            className="text-[40px] leading-[0.96] tracking-[-0.035em] text-balance md:text-[clamp(56px,6.2vw,96px)]"
          >
            Coffee that keeps arriving
          </h1>
          <p className="max-w-[44ch] text-base leading-[1.55] text-ink-2 md:text-[19px] md:leading-[1.6]">
            Choose a coffee, or let Gustavo choose. Set the bag size, the grind and how often. Skip, pause or change it
            whenever you like.
          </p>
          <fieldset className="flex flex-col gap-2.5">
            <legend className="label mb-2 text-ink">How often</legend>
            <div className="grid grid-cols-3 overflow-hidden rounded-lg border border-ink">
              {FREQUENCIES.map((f) => (
                <Radio key={f.id} name="rhythm" checked={every === f.id} onChange={() => setEvery(f.id)} segment>
                  <span className="px-1 text-center text-sm leading-tight md:text-[15px]">{f.short}</span>
                </Radio>
              ))}
            </div>
          </fieldset>
          <div className="hidden flex-wrap items-center gap-x-6 gap-y-3 lg:flex">
            <Cta to={build} />
            <ManageLink />
          </div>
        </div>

        <Shelf coffees={coffees} every={every} />

        <div className="flex flex-col gap-1 md:flex-row md:items-center md:gap-6 lg:hidden">
          <Cta to={build} />
          <ManageLink />
        </div>
        <p className="text-[13px] leading-[1.5] text-ash lg:hidden">{SHELF_NOTE}</p>
      </section>

      <section aria-labelledby="how" className={`${wrap} ${gap} flex flex-col gap-10 md:gap-14`}>
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between md:gap-10">
          <h2 id="how" className={h2}>
            How it works
          </h2>
          <p className="max-w-[46ch] text-ink-2">Three steps, then it runs on its own until you change it.</p>
        </div>
        <ol className="relative grid gap-12 lg:grid-cols-3 lg:gap-[clamp(24px,3vw,48px)]">
          <span aria-hidden className="absolute top-4 bottom-4 left-4 w-px bg-line-strong lg:hidden" />
          <span aria-hidden className="absolute top-4 right-4 left-4 hidden h-px bg-line-strong lg:block" />
          {STEPS.map(([title, text], i) => (
            <li key={title} className="relative grid grid-cols-[32px_minmax(0,1fr)] gap-x-5 lg:flex lg:flex-col lg:gap-6">
              <span className="relative z-10 grid size-8 place-items-center rounded-full border border-cherry bg-stone font-mono text-[13px] text-cherry tabular-nums">
                {i + 1}
              </span>
              <div className="flex flex-col gap-5 lg:contents">
                <div className="flex flex-col gap-2 pt-0.5 lg:order-last lg:pt-0">
                  <h3 className="text-[22px] leading-tight tracking-[-0.02em] md:text-[26px]">{title}</h3>
                  <p className="max-w-[46ch] leading-[1.65] text-ink-2">
                    <Ph text={text} />
                  </p>
                </div>
                <div className="max-w-[480px] lg:max-w-none">
                  {i === 0 ? (
                    <ChoosePlate coffee={coffees.find((c) => c.slug === 'sweet-iced-tea')} />
                  ) : i === 1 ? (
                    <RhythmPlate />
                  ) : (
                    <ChangePlate swapTo={coffees.find((c) => c.slug === 'blackcurrant-candy' && !c.soldOut) ?? coffees.find((c) => !c.soldOut && c.slug !== 'sweet-iced-tea')} />
                  )}
                </div>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="coffees" className={`${gap} flex flex-col gap-7 md:mx-auto md:max-w-[1360px] md:gap-10 md:px-14`}>
        <div className="flex flex-col gap-3 px-6 md:flex-row md:items-end md:justify-between md:px-0">
          <h2 id="coffees" className={h2}>
            On the shelf now
          </h2>
          <p className="max-w-[46ch] text-ink-2">Every coffee in the shop can arrive on a rhythm. Start from one you like.</p>
        </div>
        <ul className="flex snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto px-6 pb-2 [scrollbar-width:none] md:grid md:grid-cols-[repeat(auto-fill,minmax(230px,1fr))] md:gap-x-7 md:gap-y-14 md:overflow-visible md:px-0 md:pb-0">
          <li className="w-[248px] shrink-0 snap-start md:w-auto">
            <SubscribeCard
              to={`/subscribe/build?coffee=${ROASTERS_CHOICE}&every=${every}`}
              stage={<BlankLotCard className="aspect-[4/5] w-[42%] translate-y-[6%]" caption="This delivery’s coffee" />}
              name="Roaster’s choice"
              blurb="A different coffee each delivery"
              price={<span className="font-sans text-[13px] whitespace-nowrap text-ash">[Price to confirm]</span>}
            />
          </li>
          {[...coffees].sort((a, b) => Number(a.soldOut) - Number(b.soldOut)).map((c) => (
            <li key={c.slug} className="w-[248px] shrink-0 snap-start md:w-auto">
              <SubscribeCard
                soldOut={c.soldOut}
                to={`/subscribe/build?coffee=${c.slug}&every=${every}`}
                stage={
                  <img
                    src={c.image}
                    alt={`${c.name} coffee label`}
                    loading="lazy"
                    width={512}
                    height={512}
                    className="stage-label aspect-square w-[52%] translate-y-[8%] object-contain transition-transform duration-[400ms] ease-out group-hover:translate-y-[5%] motion-reduce:transition-none motion-reduce:group-hover:translate-y-[8%]"
                  />
                }
                families={c.flavorFamilies}
                label={c.image}
                name={c.name}
                meta={c.country === 'Indonesia' ? c.region : `${c.region}, ${c.country}`}
                altitude={c.altitude}
                detail={[c.process, c.variety].filter(Boolean).join(' · ')}
                roast={c.roast}
                notes={c.notes}
                price={
                  <>
                    <span className="font-sans text-[13px] text-ash">from </span>
                    {formatIDR(c.price)}
                  </>
                }
              />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="close" className={`${wrap} ${gap}`}>
        <div className="pink-band flex flex-col gap-5 rounded-lg px-6 py-10 md:flex-row md:items-end md:justify-between md:gap-10 md:p-[clamp(32px,4.5vw,64px)]">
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

function Cta({ to }: { to: string }) {
  return (
    <Button asChild className="h-13 gap-2 px-6 text-base">
      <Link to={to}>
        Build your subscription
        <ArrowRight aria-hidden className="size-[18px]" strokeWidth={1.6} />
      </Link>
    </Button>
  )
}

function ManageLink() {
  return (
    <Link
      to="/subscribe/manage"
      className="flex min-h-11 items-center justify-center text-[15px] font-medium text-ink-2 underline-offset-4 hover:text-ink hover:underline"
    >
      Manage a subscription
    </Link>
  )
}

function Shelf({ coffees, every }: { coffees: Coffee[]; every: Frequency }) {
  const inStock = coffees.filter((c) => !c.soldOut)
  const bags = [
    ...SHELF.map((slug) => inStock.find((c) => c.slug === slug)).filter((c): c is Coffee => !!c),
    ...inStock.filter((c) => !SHELF.includes(c.slug)),
  ].slice(0, 3)
  const first = nextShipDay()
  const end = new Date(first)
  end.setMonth(end.getMonth() + 2)
  const span = end.getTime() - first.getTime()
  const at = (d: Date) => `${((d.getTime() - first.getTime()) / span) * 100}%`
  const dates = deliveryDates(first, every, 3)
  const marks = deliveryDates(first, every, 10).filter((d) => d < end)
  const weeks = Array.from({ length: 9 }, (_, i) => new Date(first.getFullYear(), first.getMonth(), first.getDate() + i * 7))
  const months = [1, 2].map((m) => new Date(first.getFullYear(), first.getMonth() + m, 1)).filter((d) => d < end)

  return (
    <figure className="flex flex-col gap-3 md:gap-4">
      <div
        className="stage light-up relative grid grid-cols-3 gap-[5%] overflow-hidden rounded-lg px-[6%] pt-[7%] pb-[6%] md:pt-[10%] md:pb-[9%]"
        style={spillFor([bags[0]?.flavorFamilies[0], bags.at(-1)?.flavorFamilies[0]].filter((f) => !!f))}
      >
        {(bags.length ? bags : [undefined, undefined, undefined]).map((c, i) => (
          <div key={i} className="flex min-w-0 flex-col items-center gap-3 md:gap-4">
            {c ? (
              <img
                src={c.image}
                alt={`Delivery ${i + 1}: ${c.name}`}
                width={512}
                height={512}
                fetchPriority={i === 0 ? 'high' : undefined}
                className="stage-label aspect-square w-full object-contain"
              />
            ) : (
              <span className="aspect-square w-full rounded-sm bg-sand" />
            )}
            <span className="flex flex-col items-center gap-0.5 text-center">
              <span className="label">Delivery {i + 1} ships</span>
              <span key={dayKey(dates[i])} className="date-in font-mono text-[13px] text-ink tabular-nums md:text-[15px]">
                {formatDay(dates[i])}
              </span>
            </span>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <span className="label">Next two months</span>
          <span key={every} className="date-in font-mono text-[13px] text-ink tabular-nums">
            {marks.length} deliveries
          </span>
        </div>
        <div aria-hidden className="relative h-7 border-b border-line-strong">
          {weeks.map((w) => (
            <span key={dayKey(w)} className="absolute bottom-0 h-2 w-px bg-line-strong" style={{ left: at(w) }} />
          ))}
          {months.map((m) => (
            <span key={dayKey(m)} className="absolute bottom-0 h-full w-px bg-ink/40" style={{ left: at(m) }} />
          ))}
          <span className="absolute -inset-x-1 bottom-0 h-4 overflow-hidden">
            <span className="absolute inset-x-1 inset-y-0">
              {marks.map((d, i) => (
                <span
                  key={i}
                  className="absolute inset-x-0 bottom-0 h-4 transition-transform duration-280 ease-out motion-reduce:transition-none"
                  style={{ transform: `translateX(${at(d)})` }}
                >
                  <span className="absolute left-0 h-full w-[3px] -translate-x-1/2 rounded-full bg-crema" />
                </span>
              ))}
            </span>
          </span>
        </div>
        <div aria-hidden className="relative h-4">
          <span className="label absolute left-0">Ships {formatDay(first)}</span>
          {months
            .filter((m) => m.getTime() - first.getTime() > span * 0.16)
            .map((m) => (
            <span key={dayKey(m)} className="label absolute -translate-x-1/2" style={{ left: at(m) }}>
              {m.toLocaleString('en-GB', { month: 'short' })}
            </span>
          ))}
        </div>
      </div>
      <figcaption className="hidden text-[13px] leading-[1.5] text-ash lg:block">{SHELF_NOTE}</figcaption>
    </figure>
  )
}

const CHIP = 'rounded-md bg-deep/80 px-2 py-1 font-mono text-[11px] leading-none backdrop-blur-sm'

function SubscribeCard({
  to,
  stage,
  families = [],
  label,
  name,
  meta,
  altitude,
  detail,
  roast,
  notes = [],
  blurb,
  price,
  soldOut = false,
}: {
  to: string
  stage: ReactNode
  families?: Coffee['flavorFamilies']
  label?: string
  name: string
  meta?: string
  altitude?: string
  detail?: string
  roast?: string
  notes?: string[]
  blurb?: string
  price: ReactNode
  soldOut?: boolean
}) {
  return (
    <article className="group @container relative flex h-full flex-col overflow-hidden rounded-xl border border-line bg-paper transition-[border-color,box-shadow] duration-300 ease-out hover:border-cherry/50 hover:shadow-[0_28px_56px_-32px_var(--brand)] has-[:focus-visible]:border-cherry/50 motion-reduce:transition-none">
      <div className="stage relative grid aspect-[4/3] place-items-center overflow-hidden" style={spillFor(families)}>
        {stage}
        {soldOut && <span className={`${CHIP} absolute top-3 left-3 font-medium tracking-[0.1em] text-ink uppercase`}>Sold out</span>}
        {roast && <span className={`${CHIP} absolute top-3 right-3 text-ink-2`}>{roast}</span>}
      </div>
      <div className="flex flex-1 flex-col gap-2.5 p-5">
        {meta && (
          <p className="flex items-baseline justify-between gap-3 font-mono text-xs leading-snug text-ash">
            <span className="min-w-0 truncate">{meta}</span>
            {altitude && <span className="shrink-0 tabular-nums">{altitude}</span>}
          </p>
        )}
        <h3 className="text-[22px] leading-[1.15] tracking-[-0.02em] text-balance transition-colors duration-200 group-hover:text-cherry">{name}</h3>
        {detail && <p className="font-mono text-xs leading-relaxed text-ash">{detail}</p>}
        {blurb && <p className="text-[15px] leading-snug text-ink-2">{blurb}</p>}
        {notes.length > 0 && (
          <ul aria-label="Tasting notes" className="mt-1.5 flex flex-wrap gap-2">
            {notes.map((n) => (
              <li key={n} className="rounded-md border border-line bg-stone px-2.5 py-1.5 text-[13px] leading-tight text-ink-2">
                {n}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-line px-5 py-4">
        <span className="min-w-0 font-mono text-[16px] tabular-nums">{price}</span>
        {soldOut ? (
          <span className="label flex min-h-11 items-center">Sold out</span>
        ) : (
          <Link
            to={to}
            viewTransition={!!label}
            state={label ? { label, families } : undefined}
            onClick={(e) => {
              const img = e.currentTarget.closest('article')?.querySelector<HTMLImageElement>('img.stage-label')
              if (img && label) img.style.viewTransitionName = 'coffee-label'
            }}
            className={buttonVariants({
              className:
                'size-11 shrink-0 gap-1.5 rounded-lg p-0 text-sm @[270px]:w-auto @[270px]:px-4 after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring',
            })}
            aria-label={`Subscribe to ${name}`}
          >
            <span className="hidden @[270px]:inline">Subscribe</span>
            <ArrowRight aria-hidden className="size-4 transition-transform duration-160 ease-out group-hover:translate-x-0.5" strokeWidth={1.8} />
          </Link>
        )}
      </div>
    </article>
  )
}
