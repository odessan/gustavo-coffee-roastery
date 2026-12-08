import { Plus } from 'lucide-react'
import { Link, useViewTransitionState } from 'react-router'
import { useCart } from '@/cart/cart-context'
import { Button } from '@/components/ui/button'
import { spillFor } from '@/lib/flavors'
import { formatIDR } from '@/lib/format'
import { firstInStock, sizeLabel } from '@/lib/options'
import type { Coffee } from '@/types'

const CHIP = 'rounded-md bg-deep/80 px-2 py-1 font-mono text-[11px] leading-none backdrop-blur-sm'

export function ProductCard({ coffee }: { coffee: Coffee }) {
  const { add, setOpen } = useCart()
  const href = `/coffee/${coffee.slug}`
  const travelling = useViewTransitionState(href)
  const origin = coffee.country === 'Indonesia' ? coffee.region : `${coffee.region}, ${coffee.country}`

  return (
    <article className="group @container relative flex w-full min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-paper transition-[border-color,box-shadow] duration-300 ease-out hover:border-cherry/50 hover:shadow-[0_28px_56px_-32px_var(--brand)] has-[:focus-visible]:border-cherry/50 motion-reduce:transition-none">
      <div className="stage relative grid aspect-[4/3] place-items-center overflow-hidden" style={spillFor(coffee.flavorFamilies)}>
        <img
          src={coffee.image}
          alt={`${coffee.name} coffee label`}
          loading="lazy"
          width={512}
          height={512}
          style={{ viewTransitionName: travelling ? 'coffee-label' : 'none' }}
          className="stage-label aspect-square w-[48%] translate-y-[8%] object-contain transition-transform duration-[400ms] ease-out group-hover:translate-y-[5%] motion-reduce:transition-none motion-reduce:group-hover:translate-y-[8%] @[220px]:w-[52%]"
        />
        {(coffee.soldOut || coffee.isNew) && (
          <span
            className={`${CHIP} absolute top-2.5 left-2.5 font-medium tracking-[0.1em] uppercase @[220px]:top-3 @[220px]:left-3 ${coffee.soldOut ? 'text-ink' : 'text-cherry'}`}
          >
            {coffee.soldOut ? 'Sold out' : 'New'}
          </span>
        )}
        {coffee.roast && (
          <span className={`${CHIP} absolute top-3 right-3 hidden text-ink-2 @[220px]:block`}>{coffee.roast}</span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-3 @[220px]:gap-2.5 @[220px]:p-5">
        <p className="flex items-baseline justify-between gap-3 font-mono text-[11px] leading-snug text-ash @[220px]:text-xs">
          <span className="min-w-0 truncate">{origin}</span>
          {coffee.altitude && <span className="hidden shrink-0 tabular-nums @[260px]:inline">{coffee.altitude}</span>}
        </p>
        <h3 className="text-[17px] leading-[1.15] tracking-[-0.02em] text-balance transition-colors duration-200 group-hover:text-cherry @[220px]:text-[22px]">
          <Link
            to={href}
            viewTransition
            state={{ label: coffee.image, families: coffee.flavorFamilies }}
            className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring"
          >
            {coffee.name}
          </Link>
        </h3>
        <p className="hidden font-mono text-xs leading-relaxed text-ash @[220px]:block">
          {coffee.process}
          {coffee.variety && <>, {coffee.variety}</>}
        </p>
        <ul aria-label="Tasting notes" className="mt-1 flex flex-wrap gap-1.5 @[220px]:mt-1.5 @[220px]:gap-2">
          {coffee.notes.map((n) => (
            <li
              key={n}
              className="rounded-md border border-line bg-stone px-2 py-1 text-[12px] leading-tight text-ink-2 @[220px]:px-2.5 @[220px]:py-1.5 @[220px]:text-[13px]"
            >
              {n}
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 border-t border-line px-3 py-3 @[220px]:px-5 @[220px]:py-4">
        <p className="flex min-w-0 flex-col gap-0.5 font-mono tabular-nums">
          <span className="text-[11px] text-ash">
            {sizeLabel(coffee.priceSize)} bag{coffee.sizes.length > 1 ? ', more sizes' : ''}
          </span>
          <span className="text-[14px] text-ink @[220px]:text-[16px]">{formatIDR(coffee.price)}</span>
          {coffee.compareAtPrice && (
            <s className="text-[11px] text-ash decoration-ash @[220px]:text-xs">
              <span className="sr-only">was </span>
              {formatIDR(coffee.compareAtPrice)}
            </s>
          )}
        </p>
        {coffee.soldOut ? (
          <span className="label flex shrink-0 items-center @[220px]:min-h-11">Sold out</span>
        ) : (
          <Button
            className="relative z-10 size-11 shrink-0 gap-1.5 rounded-lg p-0 text-sm @[220px]:w-auto @[220px]:px-4"
            aria-label={`Add ${coffee.name} to cart`}
            onClick={() => {
              add({ slug: coffee.slug, size: firstInStock(coffee), grind: 'whole-bean', qty: 1 })
              setOpen(true)
            }}
          >
            <Plus className="size-[18px]" strokeWidth={1.8} />
            <span className="hidden @[220px]:inline">Add</span>
          </Button>
        )}
      </div>
    </article>
  )
}
