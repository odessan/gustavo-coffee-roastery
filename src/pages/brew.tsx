import { useEffect, useState } from 'react'
import { Link, NavLink, useParams } from 'react-router'
import { getBrewGuide, getCoffees } from '@/api'
import { Ph } from '@/components/common/ph'
import { Button } from '@/components/ui/button'
import { BREW_METHODS, METHOD_GRIND, slugify } from '@/lib/brew'
import { labelThumb } from '@/lib/label-image'
import { PREVIEW, shown } from '@/lib/preview'
import type { BrewGuide, Coffee } from '@/types'


const wrap = 'mx-auto w-full max-w-[1360px] px-6 md:px-14'
const h2 = 'text-[26px] leading-[1.1] tracking-[-0.01em] md:text-[clamp(26px,2.6vw,36px)] md:tracking-[-0.015em]'
const section = 'pt-18 md:pt-[clamp(80px,9vw,144px)]'
const TONE = { sour: 'bg-flavor-bright', bitter: 'bg-flavor-choc', plain: 'border border-line bg-paper' }

export function BrewPage() {
  const { method = '' } = useParams()
  const [loaded, setLoaded] = useState<{ method: string; guide: BrewGuide | null }>()
  const [coffees, setCoffees] = useState<Coffee[]>([])
  const name = BREW_METHODS.find((m) => slugify(m) === method)

  useEffect(() => {
    getBrewGuide(method).then((g) => setLoaded({ method, guide: g ?? null }))
  }, [method])
  useEffect(() => {
    getCoffees().then(setCoffees)
  }, [])

  const guide = loaded?.method === method ? loaded.guide : undefined

  return (
    <>
      <nav
        aria-label="Brew methods"
        className={`${wrap} flex gap-2 overflow-x-auto border-b border-line py-3.5 [scrollbar-width:none] md:flex-wrap md:gap-2.5 md:py-6`}
      >
        <span className="label mr-2 hidden self-center md:block">Brew methods</span>
        {BREW_METHODS.map((m) => (
          <NavLink
            key={m}
            to={`/learn/brew/${slugify(m)}`}
            className="flex h-11 flex-none items-center rounded-full border border-line-strong px-3.5 text-sm whitespace-nowrap hover:border-ink aria-[current=page]:border-ink aria-[current=page]:bg-ink/14 aria-[current=page]:ring-1 aria-[current=page]:ring-ink aria-[current=page]:ring-inset md:px-[18px] md:text-[15px]"
          >
            {m}
          </NavLink>
        ))}
      </nav>

      {guide === undefined ? null : guide ? (
        <Guide guide={guide} name={name ?? guide.method} coffees={coffees} />
      ) : (
        <section className={`${wrap} flex max-w-[720px] flex-col gap-4 py-16 md:py-24`}>
          <h1 className="text-[40px] leading-[1.02] tracking-[-0.025em] md:text-6xl">
            {name ? `Grind for ${name}` : 'Guide not found'}
          </h1>
          <p className="text-[17px] leading-[1.7] text-ink-2 md:text-lg">
            {name
              ? `Use a ${METHOD_GRIND[name].toLowerCase()} grind for ${name}. No grinder at home? Pick “Ground”, then “${METHOD_GRIND[name]}” on any coffee and we grind it to order.`
              : 'We don’t have a guide for that method.'}
          </p>
          {name && PREVIEW && (
            <p className="text-ash">[Guide to write: {name} recipe, steps and tips from the roastery]</p>
          )}
          {name && (
            <div className="py-2">
              <GrindChart />
            </div>
          )}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Button asChild className="h-12 px-5 text-[15px]">
              <Link to="/shop">Shop coffee</Link>
            </Button>
            <Link to="/learn/brew/v60" className="flex min-h-11 items-center font-medium link">
              Read the V60 guide
            </Link>
          </div>
        </section>
      )}
    </>
  )
}

function GrindChart() {
  return (
    <figure className="flex max-w-[420px] flex-col gap-2">
      <img
        src="/images/grind-size-guide.webp"
        alt="Gustavo's grind size guide, in Indonesian"
        width={700}
        height={700}
        loading="lazy"
        className="w-full rounded-lg"
      />
      <figcaption className="text-[13px] leading-[1.6] text-ink-2">
        Fine (halus): espresso, moka pot, tubruk, Vietnamese drip. Medium (sedang): pour over, like V60, Kalita or
        Origami. Coarse (kasar): French press, cupping, cold drip, cold brew.
      </figcaption>
    </figure>
  )
}

function Guide({ guide: g, name, coffees }: { guide: BrewGuide; name: string; coffees: Coffee[] }) {
  const shine = coffees
    .filter((c) => c.category === g.suits.category && c.flavorFamilies.some((f) => g.suits.flavors.includes(f)))
    .slice(0, 3)
  const recipe = g.recipe.filter((r) => shown(r.value))

  return (
    <article className="pb-12 md:pb-[clamp(96px,10vw,160px)]">
      <section
        className={`grid items-center md:mx-auto md:w-full md:max-w-[1360px] md:px-14 gap-[22px] md:grid-cols-[repeat(auto-fit,minmax(340px,1fr))] md:gap-[clamp(32px,5vw,80px)] md:pt-[clamp(48px,6vw,96px)]`}
      >
        <div className="flex max-w-[560px] flex-col gap-3 px-6 pt-10 md:gap-5 md:px-0 md:pt-0">
          <span className="label">{g.kicker}</span>
          <h1 className="text-[40px] leading-[1.02] tracking-[-0.025em] md:text-[clamp(42px,5vw,72px)] md:leading-[0.98] md:tracking-[-0.03em]">
            {g.title}
          </h1>
          <p className="text-[15px] leading-[1.7] text-ink-2 md:text-lg">{g.intro}</p>
          <a
            href="#steps"
            className="mt-1 hidden h-[54px] items-center self-start rounded-lg px-6 font-medium md:flex bg-primary text-primary-foreground transition-colors duration-160 ease-out hover:bg-primary/85"
          >
            Go to the steps
          </a>
        </div>
        {PREVIEW && (
          <div className="flex h-65 items-center justify-center border-y border-dashed border-line-strong bg-sand p-4 text-center font-mono text-[11px] tracking-[0.06em] text-ash uppercase md:aspect-[4/3] md:h-auto md:rounded-lg md:border">
            {g.photo}
          </div>
        )}
      </section>

      <section className={`${wrap} flex flex-col gap-[22px] pt-10 md:gap-7 md:pt-[clamp(80px,9vw,144px)]`}>
        <h2 className={h2}>{recipe.length > 1 ? 'The recipe' : 'Grind size'}</h2>
        <dl className="grid grid-cols-2 gap-3 md:grid-cols-[repeat(auto-fit,minmax(170px,1fr))]">
          {recipe.map((r) => (
            <div
              key={r.label}
              className="flex flex-col gap-1 rounded-lg border border-line bg-paper p-3.5 md:gap-1.5 md:p-5"
            >
              <dt className="label">{r.label}</dt>
              <dd className="font-mono text-lg font-medium md:text-[22px]">
                <Ph text={r.value} />
              </dd>
              {r.note && (
                <dd className="text-xs text-ink-2 md:text-[13px]">
                  <Ph text={r.note} />
                </dd>
              )}
            </div>
          ))}
        </dl>
        <GrindChart />
      </section>

      <section
        id="steps"
        className={`${wrap} ${section} grid scroll-mt-24 gap-18 md:gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-[clamp(40px,6vw,96px)] lg:gap-y-6`}
      >
        <div className="flex flex-col gap-5 md:gap-3 md:rounded-lg md:border md:border-line md:bg-paper md:p-6 lg:col-start-2">
          <h2 className="text-[26px] leading-[1.1] tracking-[-0.01em] md:font-mono md:text-[11px] md:leading-normal md:font-normal md:tracking-[0.08em] md:uppercase">
            You'll need
          </h2>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-3 text-[15px] md:flex md:list-disc md:flex-col md:gap-1.5 md:pl-[18px]">
            {g.equipment.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>

        <div className="flex min-w-0 flex-col lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <h2 className={`${h2} mb-2.5 md:mb-5`}>Step by step</h2>
          <ol className="border-b border-line">
            {g.steps.map((s, i) => (
              <li
                key={i}
                className="grid grid-cols-[56px_minmax(0,1fr)] gap-4 border-t border-line py-6 md:grid-cols-[72px_minmax(0,1fr)] md:gap-5 md:py-[26px]"
              >
                <span className="pt-0.5 font-mono text-[13px] md:pt-[3px] md:text-sm">
                  {shown(s.at) ? <Ph text={s.at} /> : i + 1}
                </span>
                <div className="flex flex-col gap-1 md:gap-1.5">
                  <b className="font-semibold md:text-lg">
                    <Ph text={s.title} />
                  </b>
                  <span className="text-[15px] leading-[1.7] text-ink-2 md:text-base">
                    <Ph text={s.text} />
                  </span>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="flex flex-col gap-5 md:gap-3.5 lg:col-start-2">
          <h2 className={`${h2} md:text-2xl`}>Not tasting right?</h2>
          {g.fixes.map((f) => (
            <div key={f.title} className={`flex flex-col gap-3.5 rounded-lg p-[18px] md:gap-3 md:p-6 ${TONE[f.tone]}`}>
              <b className="font-heading text-lg font-semibold md:text-[19px]">{f.title}</b>
              {f.intro && <span className="text-[13px] text-ink-2 md:text-sm">{f.intro}</span>}
              <ul className="flex list-disc flex-col gap-1 pl-[18px] text-sm leading-normal md:gap-1.5 md:text-[15px]">
                {f.tips.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {shine.length > 0 && (
        <section className={`${wrap} ${section} flex flex-col gap-[22px] md:gap-7`}>
          <div className="flex flex-col gap-3">
            <span className="label">Great in a {name}</span>
            <h2 className={h2}>Coffees that shine here</h2>
          </div>
          <div className="grid gap-[22px] md:grid-cols-[repeat(auto-fit,minmax(280px,1fr))] md:gap-4">
            {shine.map((c) => (
              <Link
                key={c.slug}
                to={`/coffee/${c.slug}`}
                className="flex items-center gap-3.5 rounded-lg border border-line bg-paper p-3 transition-colors duration-160 ease-out hover:border-ink md:gap-4 md:p-3.5"
              >
                <img src={labelThumb(c.image)} alt="" className="size-16 flex-none rounded-lg object-cover md:size-20" />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5 md:gap-1">
                  <b className="font-semibold">{c.name}</b>
                  <span className="text-[13px] text-ink-2 md:text-sm">{c.notes.slice(0, 3).join(', ')}</span>
                </div>
                <span aria-hidden>→</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {PREVIEW && g.next && (
        <section
          className={`${wrap} ${section} grid items-center gap-5 md:grid-cols-[repeat(auto-fit,minmax(340px,1fr))] md:gap-[clamp(32px,5vw,80px)]`}
        >
          <span className="grain rounded-lg">
            <img src={g.next.image} alt={g.next.alt} className="photo aspect-[16/10] w-full object-cover" />
          </span>
          <div className="flex max-w-[460px] flex-col gap-3 md:gap-4">
            <span className="label">Next method</span>
            <h2 className={h2}>{g.next.name}</h2>
            <p className="text-[15px] leading-[1.7] text-ink-2 md:text-base">{g.next.text}</p>
            <Link to={`/learn/brew/${g.next.method}`} className="flex min-h-11 items-center font-medium link">
              Read the guide
            </Link>
          </div>
        </section>
      )}
    </article>
  )
}
