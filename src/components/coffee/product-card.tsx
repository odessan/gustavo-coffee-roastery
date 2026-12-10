import { Minus, Plus } from 'lucide-react'
import { useRef, useState, type PointerEvent } from 'react'
import { Link, useViewTransitionState } from 'react-router'
import { useCart } from '@/cart/cart-context'
import { ROASTS } from '@/lib/admin-products'
import { spillFor } from '@/lib/flavors'
import { formatIDR } from '@/lib/format'
import { firstInStock, MAX_QTY, sizeLabel } from '@/lib/options'
import { cn } from '@/lib/utils'
import type { Coffee, Size } from '@/types'

const CHIP = 'rounded-md bg-deep/80 px-2 py-1 font-mono text-[11px] leading-none backdrop-blur-sm'
const STEP = 'grid size-11 place-items-center rounded-[10px] transition-transform active:scale-90 motion-reduce:transition-none'

export function ProductCard({ coffee }: { coffee: Coffee }) {
  const { lines, add, setQty, remove, setOpen } = useCart()
  const href = `/coffee/${coffee.slug}`
  const travelling = useViewTransitionState(href)
  const [size, setSize] = useState<Size>(() => (coffee.offers[coffee.priceSize]?.soldOut ? firstInStock(coffee) : coffee.priceSize))
  const label = useRef<HTMLImageElement>(null)

  const offer = coffee.offers[size] ?? { price: coffee.price, compareAtPrice: coffee.compareAtPrice, soldOut: coffee.soldOut }
  const off = offer.compareAtPrice ? Math.round((1 - offer.price / offer.compareAtPrice) * 100) : 0
  const index = lines.findIndex((l) => l.slug === coffee.slug && l.size === size && l.grind === 'whole-bean')
  const qty = index === -1 ? 0 : lines[index].qty

  const tilt = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches || !label.current) return
    const r = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    label.current.style.transform = `perspective(900px) translateY(-6px) rotateX(${(-y * 10).toFixed(2)}deg) rotateY(${(x * 12).toFixed(2)}deg)`
  }

  return (
    <article className="group @container relative flex w-full min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-paper transition-[border-color,box-shadow] duration-300 ease-out hover:border-cherry/50 hover:shadow-[0_28px_56px_-32px_var(--brand)] has-[:focus-visible]:border-cherry/50 motion-reduce:transition-none">
      <div
        className="stage relative grid aspect-[4/3] place-items-center overflow-hidden"
        style={spillFor(coffee.flavorFamilies)}
        onPointerMove={tilt}
        onPointerLeave={() => label.current && (label.current.style.transform = '')}
      >
        <img
          ref={label}
          src={coffee.image}
          alt={`${coffee.name} coffee label`}
          loading="lazy"
          width={512}
          height={512}
          style={{ viewTransitionName: travelling ? 'coffee-label' : 'none' }}
          className="stage-label aspect-square w-[48%] object-contain transition-transform duration-500 ease-out motion-reduce:transition-none @[300px]:w-[46%]"
        />
        {(coffee.soldOut || coffee.isNew) && (
          <span
            className={`${CHIP} absolute top-2.5 left-2.5 font-medium tracking-[0.1em] uppercase @[300px]:top-3 @[300px]:left-3 ${coffee.soldOut ? 'text-ink' : 'text-cherry'}`}
          >
            {coffee.soldOut ? 'Sold out' : 'New'}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-3 @[300px]:p-5">
        <p className="font-mono text-[11px] max-md:hidden tracking-[0.08em] text-cherry uppercase">{coffee.categoryName}</p>
        <h3 className="mt-1.5 text-[17px] max-md:mt-0 leading-[1.15] tracking-[-0.02em] text-balance transition-colors duration-200 group-hover:text-cherry @[300px]:text-[24px]">
          <Link
            to={href}
            viewTransition
            state={{ label: coffee.image, families: coffee.flavorFamilies }}
            className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring"
          >
            {coffee.name}
          </Link>
        </h3>
        {coffee.notes.length > 0 && (
          <ul
            aria-label="Tasting notes"
            className="mt-1.5 text-[15px] leading-snug text-ink max-md:hidden @[300px]:mt-2 @[300px]:text-[17px]"
          >
            {coffee.notes.map((n) => (
              <li key={n} className="inline not-last:after:mx-1.5 not-last:after:text-ash not-last:after:content-['·']">
                {n}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-1 text-[13px] max-md:hidden text-ink-2">
          {coffee.region}, {coffee.country}
        </p>

        <LotList coffee={coffee} className="mt-3.5 hidden @[300px]:grid" />

        {coffee.sizes.length > 1 && (
          <>
            <p className="mt-4 mb-2 hidden font-mono text-[11px] tracking-[0.08em] text-ash uppercase md:@[300px]:block">Bag size</p>
            <div
              role="radiogroup"
              aria-label="Bag size"
              className="relative z-10 hidden grid-cols-4 gap-1 rounded-[14px] border border-ink/6 bg-ink/4 p-1 md:@[300px]:grid"
            >
              {coffee.sizes.map((s) => (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={size === s}
                  disabled={coffee.offers[s]?.soldOut}
                  onClick={() => setSize(s)}
                  className="min-h-10 rounded-[10px] font-mono text-[12px] text-ink-2 transition-colors aria-checked:bg-ink aria-checked:text-espresso disabled:text-ash/60 disabled:line-through"
                >
                  {sizeLabel(s)}
                </button>
              ))}
            </div>
          </>
        )}

        <div className={cn('mt-auto flex items-end justify-between gap-2 pt-4 @[300px]:pt-5', qty > 0 && 'flex-wrap @[300px]:flex-nowrap')}>
          <div className="min-w-0 font-mono tabular-nums">
            <p className={cn('text-[11px] text-ash max-md:hidden', coffee.sizes.length > 1 && '@[300px]:hidden')}>{sizeLabel(size)}</p>
            <p className="text-[15px] text-ink @[300px]:text-[20px]">{formatIDR(offer.price)}</p>
            {offer.compareAtPrice && (
              <p className="mt-0.5 flex items-center gap-2 text-[11px] text-ash @[300px]:text-xs">
                <s className="decoration-ash">
                  <span className="sr-only">was </span>
                  {formatIDR(offer.compareAtPrice)}
                </s>
                {off > 0 && <span className="hidden rounded-md bg-peach/14 px-1.5 py-0.5 text-peach @[300px]:inline">−{off}%</span>}
              </p>
            )}
          </div>
          {offer.soldOut ? (
            <span className="label hidden min-h-11 shrink-0 items-center @[300px]:flex">Sold out</span>
          ) : qty === 0 ? (
            <button
              type="button"
              aria-label={`Add ${coffee.name}, ${sizeLabel(size)}, to cart`}
              onClick={() => {
                add({ slug: coffee.slug, size, grind: 'whole-bean', qty: 1 })
                setOpen(true)
              }}
              className={`relative z-10 flex size-11 shrink-0 items-center justify-center gap-1.5 rounded-[14px] text-sm ${PEACH_BUTTON} @[300px]:h-12 @[300px]:w-auto @[300px]:px-5`}
            >
              <Plus className="size-[18px]" strokeWidth={2} />
              <span className="hidden @[300px]:inline">Add</span>
            </button>
          ) : (
            <div
              role="group"
              aria-label={`${coffee.name}, ${sizeLabel(size)}, in cart`}
              className="relative z-10 flex w-full shrink-0 items-center justify-between rounded-[14px] border border-peach/35 bg-ink/6 @[200px]:w-auto @[300px]:h-12 @[300px]:px-0.5"
            >
              <button type="button" aria-label="Remove one" onClick={() => (qty > 1 ? setQty(index, qty - 1) : remove(index))} className={STEP}>
                <Minus className="size-4" />
              </button>
              <output aria-live="polite" className="min-w-[2ch] text-center font-mono text-[15px]">
                {qty}
              </output>
              <button
                type="button"
                aria-label="Add one"
                aria-disabled={qty >= MAX_QTY || undefined}
                onClick={() => qty < MAX_QTY && setQty(index, qty + 1)}
                className={cn(STEP, 'aria-disabled:opacity-40')}
              >
                <Plus className="size-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  )
}

export const PEACH_BUTTON =
  'bg-linear-135 from-peach to-blush font-semibold text-espresso shadow-[0_8px_20px_-8px_var(--blush)] transition-transform active:scale-95 motion-reduce:transition-none'

export function LotList({ coffee, className }: { coffee: Coffee; className?: string }) {
  const roast = ROASTS.findIndex((r) => r.toLowerCase() === coffee.roast.toLowerCase())
  const lot = [
    ['Process', coffee.process],
    ['Variety', coffee.variety],
    ['Altitude', coffee.altitude],
  ].filter(([, v]) => v)
  return (
    <dl className={cn('grid grid-cols-[auto_1fr] gap-x-3.5 gap-y-1 font-mono text-[12px] leading-normal', className)}>
      {roast !== -1 && (
        <>
          <dt className="text-ash">Roast</dt>
          <dd className="flex items-center gap-2 text-ink">
            <span aria-hidden="true" className="flex gap-[3px]">
              {ROASTS.map((r, i) => (
                <i key={r} className={cn('h-1 w-3 rounded-full', i <= roast ? 'bg-ink' : 'bg-line')} />
              ))}
            </span>
            {coffee.roast}
          </dd>
        </>
      )}
      {lot.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-ash">{k}</dt>
          <dd className="text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  )
}
