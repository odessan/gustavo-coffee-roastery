import { Pause, Play } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { spillFor } from '@/lib/flavors'
import { formatIDR } from '@/lib/format'
import { labelThumb } from '@/lib/label-image'
import { placeOf, sizeLabel, startSize } from '@/lib/options'
import { useMedia } from '@/lib/use-media'
import { cn } from '@/lib/utils'
import type { Coffee } from '@/types'

const EVERY = 5000

const GLIDE = 'duration-1100 ease-[cubic-bezier(0.45,0,0.15,1)] motion-reduce:transition-none'

const SPOTS: Record<number, string> = {
  0: 'z-20',
  1: 'z-10 translate-x-[74%] scale-[0.72] brightness-50 md:translate-x-[96%]',
  [-1]: 'z-10 -translate-x-[74%] scale-[0.72] brightness-50 md:-translate-x-[96%]',
}

export function BagCarousel({ coffees }: { coffees: Coffee[] }) {
  const reduced = useMedia('(prefers-reduced-motion: reduce)')
  const [active, setActive] = useState(0)
  const [choice, setChoice] = useState<boolean>()
  const [held, setHeld] = useState(false)
  const startX = useRef(0)
  const n = coffees.length
  const playing = choice ?? !reduced
  const current = coffees[active % n]

  useEffect(() => {
    if (!playing || held || n < 2) return
    const t = setTimeout(() => setActive((a) => (a + 1) % n), EVERY)
    return () => clearTimeout(t)
  }, [playing, held, n, active])

  const offset = (i: number) => {
    const d = (i - active + n) % n
    return d > n / 2 ? d - n : d
  }

  return (
    <section
      aria-roledescription="carousel"
      aria-label="New coffees"
      className="flex w-full flex-col items-center"
      onFocus={(e) => setHeld(e.target.matches(':focus-visible'))}
      onBlur={() => setHeld(false)}
    >
      <div
        className="relative flex w-full touch-pan-y justify-center pt-6 pb-14"
        onTouchStart={(e) => (startX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          const moved = e.changedTouches[0].clientX - startX.current
          if (Math.abs(moved) > 40) setActive((a) => (a + (moved < 0 ? 1 : n - 1)) % n)
        }}
      >
        {(n ? coffees : [undefined]).map((c) => (
          <div
            key={c?.slug ?? 'empty'}
            aria-hidden
            style={spillFor(c?.flavorFamilies ?? [])}
            className={cn(
              'absolute inset-0 transition-opacity',
              GLIDE,
              c !== current && 'opacity-0',
              'bg-[radial-gradient(ellipse_44%_50%_at_50%_45%,var(--light-catch),transparent_72%),radial-gradient(ellipse_30%_22%_at_42%_78%,var(--spill-a),transparent_74%),radial-gradient(ellipse_30%_22%_at_58%_78%,var(--spill-b),transparent_74%)]',
            )}
          />
        ))}
        <div className="relative aspect-[552/823] w-[250px] md:w-[min(340px,40svh)]">
          {n === 0 && <img src="/images/bag.webp" alt="" width={552} height={823} className="size-full" />}
          {coffees.map((c, i) => {
            const at = offset(i)
            return (
              <Link
                key={c.slug}
                to={`/coffee/${c.slug}`}
                state={{ label: c.image, families: c.flavorFamilies, size: startSize(c) }}
                aria-label={`See ${c.name}`}
                aria-hidden={at !== 0 || undefined}
                tabIndex={at === 0 ? undefined : -1}
                onClick={(e) => {
                  if (at === 0) return
                  e.preventDefault()
                  setActive(i)
                }}
                className={cn(
                  'absolute inset-0 rounded-lg transition-[translate,scale,opacity,filter]',
                  GLIDE,
                  SPOTS[at] ?? 'pointer-events-none scale-[0.5] opacity-0 brightness-50',
                )}
              >
                <Bag coffee={c} />
              </Link>
            )
          })}
        </div>
      </div>

      <div className="grid min-h-19 text-center" aria-live={playing ? 'off' : 'polite'}>
        {coffees.map((c) => (
          <div
            key={c.slug}
            className={cn(
              'col-start-1 row-start-1 flex flex-col items-center gap-1 transition-[opacity,visibility] ease-out motion-reduce:transition-none',
              c === current ? 'delay-400 duration-600' : 'invisible opacity-0 duration-400',
            )}
          >
            <Link to={`/coffee/${c.slug}`} className="hit font-heading text-[22px] leading-tight font-semibold underline decoration-ink/40 decoration-1 underline-offset-[6px] hover:decoration-ink md:text-2xl">
              {c.name}
            </Link>
            <p className="mt-1.5 text-[15px] text-ink-2">{c.notes.join(', ')}</p>
            <p className="text-[15px] text-ink-2 tabular-nums">
              {formatIDR(c.offers[startSize(c)]?.price ?? c.price)} for {sizeLabel(startSize(c))}
            </p>
          </div>
        ))}
      </div>

      {n > 1 && (
        <div className="mt-2 flex items-center">
          <button type="button" aria-label={playing ? 'Pause rotation' : 'Play rotation'} onClick={() => setChoice(!playing)} className="grid size-11 place-items-center text-ink-2 hover:text-ink">
            {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
          </button>
          {coffees.map((c, i) => (
            <button
              key={c.slug}
              type="button"
              aria-label={`Show ${c.name}`}
              aria-current={i === active || undefined}
              onClick={() => setActive(i)}
              className="group grid size-11 place-items-center"
            >
              <span className={cn('h-1 w-5 rounded-full transition-colors duration-500', i === active ? 'bg-ink' : 'bg-ink/30 group-hover:bg-ink/60')} />
            </button>
          ))}
        </div>
      )}
    </section>
  )
}

export function Bag({ coffee: c }: { coffee: Coffee }) {
  const facts = [
    ['Origin', placeOf(c)],
    ['Variety', c.variety],
    ['Altitude', c.altitude],
    ['Process', c.process],
  ].filter(([, v]) => v)
  return (
    <span aria-hidden className="relative block size-full drop-shadow-[0_24px_24px_rgb(0_0_0/0.7)]">
      <img src="/images/bag.webp" alt="" width={552} height={823} className="size-full" />
      <span className="@container absolute top-0 left-[14.4%] h-[62.2%] w-[42.6%] overflow-hidden text-left text-cream shadow-[2px_3px_4px_rgb(0_0_0/0.6)]">
        <img src={labelThumb(c.image)} alt="" className="absolute -inset-[25%] size-[150%] max-w-none object-fill blur-[14px]" />
        <span className="relative flex h-full flex-col px-[7cqw] pt-[34cqw] pb-[8cqw] text-[6.4cqw] leading-[1.25]">
          <span className="flex flex-col items-center gap-[5.5cqw] text-center">
            {c.notes.slice(0, 4).map((note) => (
              <span key={note}>{note}</span>
            ))}
          </span>
          <span className="mt-[11cqw] grid grid-cols-2 gap-x-[4cqw] gap-y-[5cqw] text-[5cqw]">
            {facts.map(([term, value]) => (
              <span key={term}>
                <span className="block text-[6cqw] font-semibold">{term}</span>
                <span className="line-clamp-2">{value}</span>
              </span>
            ))}
          </span>
          <span className="mt-auto text-[12cqw] leading-[1.2] font-medium uppercase italic">{c.name}</span>
          <span className="self-end text-[7cqw]">{c.categoryName.split(' ')[0]}</span>
        </span>
      </span>
    </span>
  )
}
