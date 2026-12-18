import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { getCoffees } from '@/api'
import { Ph } from '@/components/common/ph'
import { PREVIEW } from '@/lib/preview'
import type { Coffee } from '@/types'


const wrap = 'mx-auto w-full max-w-[1360px] px-6 md:px-14'
const section = 'pt-18 md:pt-[clamp(56px,6vw,96px)]'
const lead = 'font-heading text-[22px] leading-[1.3] font-medium tracking-[-0.01em]'
const body = 'leading-[1.65] md:text-[17px] md:leading-[1.75]'
const button = 'flex h-[52px] items-center justify-center rounded-lg px-[26px] font-medium md:h-[54px]'

export function AboutPage() {
  const [coffees, setCoffees] = useState<Coffee[]>([])
  useEffect(() => {
    getCoffees().then(setCoffees)
  }, [])
  const indonesian = coffees.filter((c) => c.country === 'Indonesia').length

  return (
    <>
      <section className={`${wrap} flex flex-col gap-[26px] pt-10 md:gap-6 md:pt-[clamp(56px,7vw,112px)]`}>
        <span className="label">Our story</span>
        <h1 className="max-w-[1000px] text-[44px] leading-none tracking-[-0.03em] md:text-[clamp(46px,6.4vw,96px)] md:leading-[0.96] md:tracking-[-0.035em]">
          A bridge between coffee and people.
        </h1>
      </section>
      <div className="pt-7 md:mx-auto md:max-w-[1360px] md:px-14 md:pt-[clamp(28px,3vw,48px)]">
        <span className="grain block h-64 md:aspect-[21/8] md:h-auto md:rounded-lg">
          <img
            src="/images/roastery-bags-tray.webp"
            alt="Three bags of Gustavo coffee lying on roasted beans in the cooling tray"
            fetchPriority="high"
            className="photo absolute inset-0 size-full object-cover"
          />
        </span>
      </div>

      <section className={`${wrap} ${section}`}>
        <div className="md:grid md:grid-cols-[repeat(auto-fit,minmax(340px,1fr))] md:overflow-hidden md:rounded-lg md:bg-sand">
          <span className="grain hidden min-h-105 rounded-none md:block">
            <img
              src="/images/roastery-brew-bar.webp"
              alt="Two people tasting coffee at the roastery's brew bar"
              className="photo absolute inset-0 size-full object-cover"
            />
          </span>
          <div className="flex flex-col justify-between gap-8 md:p-[clamp(32px,4vw,64px)]">
            <div className="flex flex-col gap-6 md:gap-5">
              <span className="label">Who we are</span>
              <p className={`${lead} md:text-[clamp(24px,2.4vw,34px)] md:leading-[1.2] md:tracking-[-0.015em]`}>
                Gustavo is a coffee roastery that sources, processes and roasts local and imported beans for coffee
                shops and homes across Indonesia.
              </p>
              <p className={`${body} text-ink-2`}>
                Every batch carries the care of our founder, Albert Gustavo. And because great coffee starts with the
                right partnership, we work closely with the cafés and businesses we roast for.
              </p>
            </div>
            <dl className="hidden grid-cols-3 gap-3 border-t border-line-strong pt-5 md:grid">
              {[
                ['Origins', coffees.length ? `${indonesian} of ${coffees.length}` : '–', 'coffees are Indonesian'],
                ['Roasting', 'Cropster', 'logs every batch'],
                ['Open', 'Mon–Sat', 'roasting & shipping'],
              ].map(([term, value, note]) => (
                <div key={term} className="flex flex-col gap-1.5">
                  <dt className="label">{term}</dt>
                  <dd className="font-heading text-[clamp(22px,2vw,30px)] font-semibold">{value}</dd>
                  <dd className="text-[13px] text-ink-2">{note}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {PREVIEW && <section className="pt-12 md:pt-[clamp(56px,6vw,96px)]">
        <figure className="room flex flex-col items-center gap-5 px-6 pt-24 pb-20 text-center text-ink/90 [--lamp:var(--light-lamp)] md:gap-7 md:px-14 md:pt-[clamp(120px,12vw,180px)] md:pb-[clamp(96px,10vw,150px)]">
          <span aria-hidden className="h-px w-24 bg-cherry" />
          <blockquote className="max-w-[900px] font-heading text-[26px] leading-[1.25] font-medium text-balance text-ink md:text-[clamp(30px,3.4vw,48px)] md:leading-[1.15]">
            “[In Albert's own words: the moment he decided to start roasting. Two or three sentences.]”
          </blockquote>
          <figcaption className="label text-cherry">Why Gustavo exists, by Albert Gustavo, founder</figcaption>
        </figure>
      </section>}

      <section className={`${wrap} flex flex-col gap-[22px] pt-12 md:gap-7 md:pt-[clamp(56px,6vw,96px)]`}>
        <div className="flex flex-col gap-2.5 md:flex-row md:flex-wrap md:items-end md:justify-between md:gap-6">
          <div className="flex flex-col gap-2.5 md:gap-3">
            <span className="label">Our roastery</span>
            <h2 className="text-[28px] leading-[1.1] tracking-[-0.015em] md:text-[clamp(28px,3vw,44px)] md:leading-[1.05] md:tracking-[-0.02em]">
              {PREVIEW ? '[City], Indonesia' : 'Where the coffee gets roasted'}
            </h2>
          </div>
          <p className="order-last text-[15px] leading-[1.65] text-ink-2 md:order-none">
            <Ph text="Open Monday to Saturday. [Visiting hours / address, if the roastery welcomes visitors.]" />
          </p>
        </div>
        <div className="grid grid-cols-2 auto-rows-[107px] gap-1.5 md:grid-cols-4 md:auto-rows-[220px] md:gap-2.5">
          <span className="grain row-span-2 rounded-lg md:col-span-2">
            <img
              src="/images/roastery-roaster.webp"
              alt="Freshly roasted beans dropping into the roaster's cooling tray"
              className="photo absolute inset-0 size-full object-cover"
            />
          </span>
          <span className="grain rounded-lg md:col-span-2">
            <img
              src="/images/roastery-hopper.webp"
              alt="Green coffee in the roaster's hopper"
              className="photo absolute inset-0 size-full object-cover"
            />
          </span>
          <span className="grain rounded-lg">
            <img
              src="/images/roastery-tasting.webp"
              alt="Tasting a fresh cup at the espresso machine"
              loading="lazy"
              className="photo absolute inset-0 size-full object-cover object-[50%_60%]"
            />
          </span>
          <span className="grain rounded-lg max-md:hidden">
            <img
              src="/images/roastery-sacks.webp"
              alt="Jute sacks of green coffee"
              loading="lazy"
              className="photo absolute inset-0 size-full object-cover"
            />
          </span>
        </div>
      </section>

      <section
        className={`${wrap} ${section} grid gap-5 pb-12 md:grid-cols-[repeat(auto-fit,minmax(320px,1fr))] md:items-end md:gap-[clamp(32px,5vw,96px)] md:pb-[clamp(72px,7vw,112px)]`}
      >
        {PREVIEW && <div className="flex flex-col gap-5 md:gap-3">
          <span className="label">What's next</span>
          <p className={`${body} text-ash`}>
            [One short paragraph on where Gustavo is heading: new origins, a tasting room, workshops, or whatever is
            genuinely planned.]
          </p>
        </div>}
        <div className={`flex flex-col gap-3 pt-3 md:flex-row md:flex-wrap md:pt-0 ${PREVIEW ? 'md:justify-end' : ''}`}>
          <Link to="/expertise" className={`${button} bg-primary text-primary-foreground transition-colors duration-160 ease-out hover:bg-primary/85`}>
            See how we work
          </Link>
          <Link to="/shop" className={`${button} border border-ink`}>
            Shop coffee
          </Link>
        </div>
      </section>
    </>
  )
}
