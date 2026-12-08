import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { getCoffees, peekCoffees } from '@/api'
import { FLAVORS } from '@/lib/flavors'
import { formatIDR } from '@/lib/format'
import type { Coffee, FlavorFamily, RoastCategory } from '@/types'
import { useContact } from '@/lib/nav'


const wrap = 'mx-auto w-full max-w-[1360px] px-6 md:px-14'

const BREWS: { id: string; label: string; category: RoastCategory }[] = [
  { id: 'filter', label: 'Pour-over / filter', category: 'filter' },
  { id: 'espresso', label: 'Espresso', category: 'espresso' },
  { id: 'milk', label: 'With milk', category: 'espresso' },
]

const sentence = (notes: string[]) => {
  const words = notes.map((n, i) => (i ? n.toLowerCase() : n))
  return `${words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words[0]}.`
}

export function FindPage() {
  const contact = useContact()
  const [params, setParams] = useSearchParams()
  const mood = (FLAVORS.find((f) => f.family === params.get('mood'))?.family ?? 'fruity') as FlavorFamily
  const brew = BREWS.find((b) => b.id === params.get('brew')) ?? BREWS[0]
  const [coffees, setCoffees] = useState<Coffee[] | null>(() => peekCoffees() ?? null)

  useEffect(() => {
    getCoffees().then(setCoffees)
  }, [])

  const pick = (key: 'mood' | 'brew', value: string) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.set(key, value)
        return next
      },
      { replace: true, preventScrollReset: true },
    )

  const inCategory = coffees?.filter((c) => c.category === brew.category) ?? []
  const matches = inCategory
    .filter((c) => c.flavorFamilies.includes(mood))
    .sort((a, b) => Number(a.soldOut) - Number(b.soldOut) || a.flavorFamilies.indexOf(mood) - b.flavorFamilies.indexOf(mood))
  const emptyNote = inCategory.length
    ? 'Our current lineup leans fruity and floral. Message us and we’ll suggest the closest one.'
    : 'Every coffee in the shop today is a filter roast. Espresso roasts will show here as soon as they are listed.'

  return (
    <div
      className={`${wrap} flex flex-wrap items-start gap-7 pt-10 pb-24 md:gap-[clamp(40px,6vw,96px)] md:pt-[clamp(48px,6vw,96px)] md:pb-[clamp(96px,10vw,160px)]`}
    >
      <div className="flex min-w-0 flex-[1_1_520px] flex-col gap-7 md:gap-12">
        <div className="flex max-w-[620px] flex-col gap-3.5 md:gap-4">
          <span className="label hidden md:block">Find your coffee</span>
          <h1 className="text-[34px] leading-[1.05] tracking-[-0.02em] md:text-[clamp(40px,4.6vw,64px)] md:leading-none md:tracking-[-0.03em]">
            What are you in the mood for?
          </h1>
          <p className="text-[15px] leading-[1.6] text-ink-2 md:text-lg md:leading-[1.7]">
            Two quick questions. No coffee vocabulary required.
          </p>
        </div>

        <fieldset>
          <legend className="label mb-3 md:mb-[18px] md:text-ink">1. Flavour</legend>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-[repeat(auto-fill,minmax(200px,1fr))]">
            {FLAVORS.map((f) => (
              <button
                key={f.family}
                type="button"
                aria-pressed={f.family === mood}
                onClick={() => pick('mood', f.family)}
                className={`flex min-h-28 flex-col items-start justify-between gap-2.5 rounded-lg border-2 border-transparent p-[18px] text-left text-ink transition-transform duration-160 ease-out active:scale-[.98] aria-pressed:border-ink aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-cream aria-pressed:focus-visible:outline-ring md:min-h-33 md:gap-3 md:p-5 md:hover:-translate-y-0.5 motion-reduce:transition-none ${f.bg}`}
              >
                <b className="font-heading text-[17px] leading-tight font-semibold md:text-[21px]">{f.label}</b>
                <span className="text-xs text-ink-2 md:text-sm">{f.hint}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="label mb-3 md:mb-[18px] md:text-ink">2. How do you drink it?</legend>
          <div className="flex flex-wrap gap-2 md:gap-2.5">
            {BREWS.map((b) => (
              <button
                key={b.id}
                type="button"
                aria-pressed={b.id === brew.id}
                onClick={() => pick('brew', b.id)}
                className="h-11 rounded-full border border-line-strong px-4 text-sm hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-stone md:h-12 md:px-5 md:text-[15px]"
              >
                {b.label}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <section
        aria-live="polite"
        className="flex w-full min-w-0 flex-[1_1_380px] flex-col gap-5 border-t border-ink pt-5 md:max-w-[520px] md:gap-4 md:border-t-[1.5px] md:pt-6"
      >
        <div className="flex items-baseline justify-between">
          <h2 className="text-[22px] md:text-[28px]">Your matches</h2>
          {coffees && (
            <span className="label">
              {matches.length} {matches.length === 1 ? 'coffee' : 'coffees'}
            </span>
          )}
        </div>

        {coffees &&
          (matches.length ? (
            <>
              {matches.map((c) => (
                <Link
                  key={c.slug}
                  to={`/coffee/${c.slug}`}
                  className="flex gap-3.5 rounded-lg border border-line bg-paper p-3.5 transition-colors duration-160 ease-out hover:border-ink md:gap-5 md:p-[18px]"
                >
                  <img
                    src={c.image}
                    alt=""
                    className="size-22 flex-none rounded-lg object-cover md:size-30"
                  />
                  <div className="flex min-w-0 flex-col gap-1.5 md:gap-2">
                    <span className="label">
                      {c.region}, {c.country}
                    </span>
                    <span className="font-heading text-lg leading-tight font-semibold md:text-[21px]">{c.name}</span>
                    <span className="text-[13px] leading-[1.45] text-ink-2 md:text-[15px] md:leading-normal">
                      {sentence(c.notes)}
                    </span>
                    <span className="font-mono text-[13px] md:text-sm">from {formatIDR(c.price)}</span>
                  </div>
                </Link>
              ))}
              <Link
                to={`/shop?category=${brew.category}&flavor=${mood}`}
                className="mt-2 flex h-13 items-center justify-center rounded-lg font-medium md:h-[54px] bg-primary text-primary-foreground transition-colors duration-160 ease-out hover:bg-primary/85"
              >
                See all matches in the shop
              </Link>
            </>
          ) : (
            <div className="flex flex-col gap-3 rounded-lg border border-dashed border-line-strong p-5 md:p-7">
              <span className="font-heading text-lg font-semibold md:text-[21px]">
                Nothing on the shelf for this right now.
              </span>
              <span className="text-sm leading-[1.55] text-ink-2 md:text-[15px] md:leading-[1.6]">{emptyNote}</span>
              <a href={contact.wa} className="flex min-h-11 items-center font-medium text-cherry">
                Ask us on WhatsApp
              </a>
            </div>
          ))}

        <p className="text-[13px] leading-[1.55] text-ash md:mt-2 md:text-sm md:leading-[1.6]">
          Matches use each coffee's tasting notes. Not sure?{' '}
          <a href={contact.wa} className="text-cherry">
            Message us on WhatsApp
          </a>{' '}
          and we'll pick with you.
        </p>
      </section>
    </div>
  )
}
