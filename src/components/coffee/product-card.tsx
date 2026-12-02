import { Plus } from 'lucide-react'
import { Link, useViewTransitionState } from 'react-router'
import { useCart } from '@/cart/cart-context'
import { Button } from '@/components/ui/button'
import { spillFor } from '@/lib/flavors'
import { formatIDR } from '@/lib/format'
import { firstInStock } from '@/lib/options'
import type { Coffee } from '@/types'

export function ProductCard({ coffee }: { coffee: Coffee }) {
  const { add, setOpen } = useCart()
  const href = `/coffee/${coffee.slug}`
  const travelling = useViewTransitionState(href)
  const origin = coffee.country === 'Indonesia' ? coffee.region : `${coffee.region}, ${coffee.country}`

  return (
    <article className="group @container relative flex w-full min-w-0 flex-col">
      <div
        className="stage relative grid aspect-[5/6] place-items-center overflow-hidden rounded-lg"
        style={spillFor(coffee.flavorFamilies)}
      >
        <img
          src={coffee.image}
          alt={`${coffee.name} coffee label`}
          loading="lazy"
          width={512}
          height={512}
          style={{ viewTransitionName: travelling ? 'coffee-label' : 'none' }}
          className="stage-label aspect-square w-[80%] -translate-y-[3%] object-contain transition-transform duration-[400ms] ease-out group-hover:-translate-y-[5%] motion-reduce:transition-none motion-reduce:group-hover:-translate-y-[3%]"
        />
        {(coffee.soldOut || coffee.isNew) && (
          <span
            className={`absolute top-2.5 left-2.5 rounded-full px-2 py-1 font-mono text-[11px] leading-none font-medium tracking-[0.06em] uppercase @[220px]:top-3 @[220px]:left-3 ${coffee.soldOut ? 'bg-ink text-stone' : 'bg-cherry text-stone'}`}
          >
            {coffee.soldOut ? 'Sold out' : 'New'}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1.5 pt-3 @[220px]:gap-2 @[220px]:pt-4">
        <h3 className="text-[17px] leading-[1.15] tracking-[-0.02em] text-balance @[220px]:text-[22px]">
          <Link
            to={href}
            viewTransition
            state={{ label: coffee.image, families: coffee.flavorFamilies }}
            className="decoration-1 underline-offset-[5px] group-hover:underline after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-ring"
          >
            {coffee.name}
          </Link>
        </h3>
        <p className="text-[13px] leading-snug text-ink @[220px]:text-[15px]">
          <span className="sr-only">Tastes of </span>
          {coffee.notes.join(', ')}
        </p>
        <p className="label leading-relaxed">
          {origin}
          <span className="hidden @[220px]:inline"> · {coffee.process}</span>
        </p>
      </div>

      <div className="rule-lit mt-3 flex items-end justify-between gap-2 pt-3 @[220px]:mt-4">
        <p className="flex min-w-0 flex-col gap-0.5 font-mono tabular-nums">
          <span className="text-[13px] text-ink @[220px]:text-[15px]">
            {coffee.sizes.length > 1 && <span className="font-sans text-[12px] text-ash @[220px]:text-[13px]">from </span>}
            {formatIDR(coffee.price)}
          </span>
          {coffee.compareAtPrice && (
            <s className="text-[11px] text-ash decoration-ash @[220px]:text-xs">
              <span className="sr-only">was </span>
              {formatIDR(coffee.compareAtPrice)}
            </s>
          )}
        </p>
        {!coffee.soldOut && (
          <Button
            variant="outline"
            className="relative z-10 size-11 shrink-0 gap-1.5 rounded-lg border-cherry/60 bg-transparent p-0 text-sm text-cherry hover:border-crema hover:bg-crema hover:text-stone @[220px]:w-auto @[220px]:px-3.5"
            aria-label={`Add ${coffee.name} to cart`}
            onClick={() => {
              add({ slug: coffee.slug, size: firstInStock(coffee), grind: 'whole-bean', qty: 1 })
              setOpen(true)
            }}
          >
            <Plus className="size-[18px]" strokeWidth={1.6} />
            <span className="hidden @[220px]:inline">Add</span>
          </Button>
        )}
      </div>
    </article>
  )
}
