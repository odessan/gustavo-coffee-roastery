import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { PREVIEW } from '@/lib/preview'


const wrap = 'mx-auto w-full max-w-[1360px] px-6 md:px-14'
const body = 'text-[15px] leading-[1.7] text-ink-2 md:text-[17px] md:leading-[1.75]'

type Step = { id: string; title: string; chip: string; text: string; todo?: string; extra?: ReactNode; photo?: { src: string; alt: string } }

const STEPS: Step[] = [
  {
    id: 'sourcing',
    title: 'Sourcing',
    chip: 'Sourcing',
    text: 'Local and imported lots, mostly Indonesian: Kerinci, Bali, Central Aceh, Jambi and East Java today, with Ethiopia as a guest. We name the region, altitude, variety and process on every bag.',
    photo: { src: '/images/roastery-sack-kenya.webp', alt: 'A jute sack of Kenyan specialty coffee' },
    todo: '[How lots are found: direct producer relationships, importers, competitions? Name partners only if they agree.]',
  },
  {
    id: 'green-coffee',
    title: 'Green coffee',
    chip: 'Green coffee',
    text: 'Before a coffee is roasted for sale, we judge the raw beans.',
    photo: { src: '/images/roastery-hopper.webp', alt: 'Green coffee in the roaster’s hopper' },
    todo: '[What Gustavo checks in a green sample, e.g. moisture, density, defects, sample roast.]',
  },
  {
    id: 'roasting',
    title: 'Roasting',
    chip: 'Roasting',
    text: "On a professional roaster, with every batch logged in Cropster. Each coffee has a target profile; each new batch is checked against it, so your bag tastes like the last one. Filter coffees are roasted light to medium, to keep each origin's character up front.",
    photo: { src: '/images/roastery-berto.webp', alt: 'The Berto roaster at the Gustavo roastery' },
    extra: <RoastCurve />,
  },
  {
    id: 'cupping',
    title: 'Cupping',
    chip: 'Cupping',
    text: 'Tasting every coffee side by side, the same way each time, is how the tasting notes on our labels are written.',
    photo: { src: '/images/roastery-espresso.webp', alt: 'Stirring an espresso before tasting it' },
    todo: '[Cupping routine: how often, who cups, which form.]',
  },
  {
    id: 'quality',
    title: 'Quality control',
    chip: 'Quality',
    text: 'Cropster records let us compare any batch with its profile and catch drift before a bag ships.',
    todo: '[Any further checks: colour readings, retained samples, roast-to-ship window.]',
  },
  {
    id: 'brewing',
    title: 'Brewing',
    chip: 'Brewing',
    text: 'Our brewing guides walk through every step, with fixes for sour or bitter cups. We start with the V60.',
    photo: { src: '/images/roastery-pour.webp', alt: 'Holding a Gustavo cup at the brew bar' },
    todo: '[Recipes per coffee and guides for more methods, once the roastery sends them.]',
    extra: (
      <Link to="/learn/brew/v60" className="flex min-h-11 items-center self-start font-medium link">
        Read the V60 guide
      </Link>
    ),
  },
  {
    id: 'education',
    title: 'Education',
    chip: 'Education',
    text: 'Plain-language explanations on every page, so nobody needs the jargon to choose well.',
    todo: '[Partner training, brewing calibration, workshops: list only what Gustavo actually offers.]',
  },
]

export function ExpertisePage() {
  return (
    <>
      <section
        className={`${wrap} flex flex-col gap-6 pt-10 pb-7 md:pt-[clamp(56px,7vw,112px)] md:pb-[clamp(48px,6vw,88px)]`}
      >
        <span className="label">Our expertise</span>
        <h1 className="max-w-[1000px] text-[40px] leading-[1.02] tracking-[-0.025em] md:text-[clamp(44px,5.8vw,88px)] md:leading-[0.98] md:tracking-[-0.035em]">
          Seven steps between the farm and your cup.
        </h1>
        <p className={`${body} max-w-[620px] text-base md:text-[19px]`}>
          What we actually do to every coffee before it's worth your money. No mystique, just the work.
        </p>
        <nav aria-label="Steps" className="flex flex-wrap gap-1.5 pt-1.5 md:hidden">
          {STEPS.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="flex h-11 items-center rounded-full border border-line-strong px-3 text-[13px] hover:border-ink"
            >
              {s.chip}
            </a>
          ))}
        </nav>
      </section>

      <ol className={`${wrap} border-b border-line`}>
        {STEPS.map((s, i) => (
          <li
            key={s.id}
            id={s.id}
            className="grid scroll-mt-20 grid-cols-[44px_minmax(0,1fr)] gap-x-4 gap-y-2 border-t border-line py-9 md:grid-cols-2 md:grid-rows-[auto_1fr] md:gap-x-[clamp(24px,4vw,72px)] md:gap-y-3.5 md:py-12"
          >
            <span className="row-span-2 pt-1.5 font-mono text-[13px] text-ash md:row-span-1 md:pt-0 md:text-sm">
              {String(i + 1).padStart(2, '0')}
            </span>
            <h2 className="text-2xl leading-[1.1] tracking-[-0.01em] md:col-start-1 md:row-start-2 md:text-[clamp(28px,3vw,40px)] md:leading-[1.05] md:tracking-[-0.02em]">
              {s.title}
            </h2>
            <div className="col-start-2 flex max-w-[640px] flex-col gap-3 md:row-span-2 md:row-start-1 md:gap-4">
              <p className={body}>{s.text}</p>
              {s.extra}
              {s.photo && (
                <span className="grain block aspect-[3/2] rounded-lg">
                  <img src={s.photo.src} alt={s.photo.alt} loading="lazy" className="photo absolute inset-0 size-full object-cover" />
                </span>
              )}
              {PREVIEW && s.todo && (
                <p className="rounded-lg bg-sand px-3 py-2.5 text-[13px] leading-normal text-ash md:px-3.5 md:py-3 md:text-sm">
                  {s.todo}
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>

      <section className={`${wrap} pt-10 pb-12 md:pt-[clamp(80px,9vw,144px)] md:pb-[clamp(96px,10vw,160px)]`}>
        <div className="flex flex-col gap-3 rounded-lg white-band px-6 py-10 md:flex-row md:flex-wrap md:items-center md:justify-between md:gap-7 md:p-[clamp(36px,5vw,72px)]">
          <div className="flex max-w-[620px] flex-col gap-3">
            <p className="font-heading text-2xl leading-[1.15] font-semibold md:text-[clamp(26px,2.8vw,38px)]">
              Not sure where to start? Tell us what you like.
            </p>
          </div>
          <Link
            to="/find"
            className="mt-1 flex h-[52px] items-center justify-center rounded-lg bg-stone px-7 font-semibold text-cream transition-colors duration-160 ease-out hover:bg-stone/85 md:mt-0 md:h-14"
          >
            Find your coffee
          </Link>
        </div>
      </section>
    </>
  )
}

function RoastCurve() {
  return (
    <figure className="flex flex-col gap-3.5 rounded-lg room p-4 md:gap-3 md:p-6">
      <div className="relative">
        <svg
          viewBox="0 0 300 140"
          role="img"
          aria-label="Illustration of a roast curve: bean temperature rising over about ten minutes"
          className="h-auto w-full"
        >
          <path d="M0 120 H300 M0 80 H300 M0 40 H300" className="stroke-ink/15" strokeWidth="1" />
          <path
            d="M0 30 C20 110, 40 118, 70 110 S150 70, 200 50 S270 30, 300 26"
            fill="none"
            className="stroke-crema"
            strokeWidth="2.5"
          />
          <path
            d="M0 60 C60 62, 140 66, 200 74 S270 86, 300 92"
            fill="none"
            className="stroke-ink/60"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
          <circle cx="230" cy="42" r="4" className="fill-ink" />
        </svg>
        <span aria-hidden className="absolute bottom-[82%] left-[76.7%] -translate-x-1/2 font-mono text-[11px] whitespace-nowrap text-ink/75 md:text-[13px]">
          first crack
        </span>
      </div>
      <figcaption className="flex justify-between gap-4 font-mono text-[11px] tracking-[0.06em] text-ink/70 uppercase">
        <span>Bean temp and rate of rise</span>
        <span>Illustrative</span>
      </figcaption>
    </figure>
  )
}
