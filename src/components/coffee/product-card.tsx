import { Minus, Plus, Trash2 } from 'lucide-react'
import { useRef, useState, type PointerEvent } from 'react'
import { Link, useViewTransitionState } from 'react-router'
import { toast } from 'sonner'
import { useCart } from '@/cart/cart-context'
import { CoffeeBag } from '@/components/coffee/coffee-bag'
import { SizePicker } from '@/components/coffee/size-picker'
import { ROASTS } from '@/lib/admin-products'
import { spillFor } from '@/lib/flavors'
import { formatIDR } from '@/lib/format'
import { cartLimit, sizeLabel, startSize } from '@/lib/options'
import { cn } from '@/lib/utils'
import type { Coffee, Size } from '@/types'

const CHIP = 'rounded-md px-2 py-1 font-mono text-[11px] leading-none'
const STEP = 'grid size-11 place-items-center rounded-lg transition-transform active:scale-90 motion-reduce:transition-none'

export function ProductCard({ coffee, size: shownSize }: { coffee: Coffee; size?: Size }) {
  const { lines, add, setQty, remove, restore, setOpen } = useCart()
  const href = `/coffee/${coffee.slug}`
  const travelling = useViewTransitionState(href)
  const [size, setSize] = useState<Size>(() => shownSize ?? startSize(coffee))
  const bag = useRef<HTMLDivElement>(null)
  const plus = useRef<HTMLButtonElement>(null)

  const offer = coffee.offers[size] ?? { price: coffee.price, compareAtPrice: coffee.compareAtPrice, soldOut: coffee.soldOut }
  const index = lines.findIndex((l) => l.slug === coffee.slug && l.size === size && l.grind === 'whole-bean')
  const qty = index === -1 ? 0 : lines[index].qty
  const { room, note } = cartLimit(lines, coffee, size, 'whole-bean')

  const takeOne = () => {
    if (qty > 1) return setQty(index, qty - 1)
    const line = lines[index]
    plus.current?.focus()
    remove(index)
    toast(`Removed ${coffee.name}`, { action: { label: 'Undo', onClick: () => restore(index, line) }, duration: 5000 })
  }

  const addOne = () => {
    if (!room) return void toast(note, { description: `${coffee.name}, ${sizeLabel(size)}`, duration: 3000 })
    if (qty) return setQty(index, qty + 1)
    add({ slug: coffee.slug, size, grind: 'whole-bean', qty: 1 })
    setOpen(true)
  }

  const tilt = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches || !bag.current) return
    const r = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    bag.current.style.transform = `perspective(900px) translateY(-6px) rotateX(${(-y * 10).toFixed(2)}deg) rotateY(${(x * 12).toFixed(2)}deg)`
  }

  return (
    <article className="group @container relative flex w-full min-w-0 flex-col pt-[26%]">
      <div className="flex flex-1 flex-col rounded-xl border border-line bg-paper transition-colors duration-300 ease-out group-hover:border-cherry/50 group-has-[:focus-visible]:border-cherry/50 motion-reduce:transition-none">
        <div
          className="stage relative aspect-square rounded-t-xl @[300px]:aspect-[5/4]"
          style={spillFor(coffee.flavorFamilies)}
          onPointerMove={tilt}
          onPointerLeave={() => bag.current && (bag.current.style.transform = '')}
        >
          <CoffeeBag
            ref={bag}
            label={coffee.image}
            alt={`${coffee.name} coffee label`}
            style={{ viewTransitionName: travelling ? 'coffee-label' : 'none' }}
            className="absolute bottom-[6%] left-[16%] w-[68%] drop-shadow-[0_14px_12px_rgb(0_0_0/0.65)] transition-transform duration-500 ease-out motion-reduce:transition-none @[300px]:left-[20%] @[300px]:w-[60%]"
          />
          {(coffee.soldOut || coffee.isNew) && (
            <span
              className={`${CHIP} absolute top-0 left-2 -translate-y-1/2 tracking-[0.1em] uppercase @[300px]:left-3 ${coffee.soldOut ? 'bg-ink font-semibold text-deep @[300px]:px-2.5 @[300px]:py-1.5 @[300px]:text-[13px]' : 'bg-deep font-medium text-cherry ring-1 ring-line'}`}
            >
              {coffee.soldOut ? 'Sold out' : 'New'}
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col p-3 @[300px]:p-5">
          <p className="font-mono text-[11px] max-md:hidden tracking-[0.08em] text-ash uppercase">{coffee.categoryName}</p>
          <h3 className="mt-1.5 text-[17px] max-md:mt-0 leading-[1.15] tracking-[-0.02em] text-balance line-clamp-3 decoration-1 underline-offset-4 group-hover:underline @[300px]:text-[24px]">
            <Link
              to={href}
              viewTransition
              state={{ label: coffee.image, families: coffee.flavorFamilies, size }}
              className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring"
            >
              {coffee.name}
            </Link>
          </h3>
          {coffee.notes.length > 0 && (
            <p className="mt-1.5 text-[13px] leading-snug text-ink-2 @[300px]:mt-2 @[300px]:text-[17px] @[300px]:text-ink">
              <span className="sr-only">Tastes like </span>
              {coffee.notes.slice(0, 2).join(', ')}
              {coffee.notes.length > 2 && <span className="hidden @[200px]:inline">, {coffee.notes.slice(2).join(', ')}</span>}
            </p>
          )}
          <p className="mt-1 text-[13px] max-md:hidden text-ink-2">
            {coffee.region}, {coffee.country}
          </p>

          <LotList coffee={coffee} className="mt-3.5 hidden @[300px]:grid" />

          {coffee.sizes.length > 0 && (
            <>
              <p className="mt-auto mb-2 hidden pt-4 font-mono text-[11px] tracking-[0.08em] text-ash uppercase md:@[300px]:block">Bag size</p>
              <SizePicker coffee={coffee} size={size} onChange={setSize} className="relative z-10 hidden grid-cols-4 md:@[300px]:grid" />
            </>
          )}

          <div
            className={cn(
              'mt-auto flex flex-col gap-3 pt-4 @[300px]:flex-row @[300px]:items-end @[300px]:justify-between @[300px]:gap-2 @[300px]:pt-5',
              coffee.sizes.length > 0 && 'md:@[300px]:mt-0',
            )}
          >
            <div className={cn('min-w-0 tabular-nums', offer.soldOut && '@[300px]:self-center')}>
              <p className={cn('font-mono text-[15px] whitespace-nowrap @[300px]:text-[20px]', offer.soldOut ? 'text-ash' : 'text-ink')}>
                {formatIDR(offer.price)}
              </p>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12px] whitespace-nowrap text-ink-2">
                <span className={cn(coffee.sizes.length > 0 && 'md:@[300px]:hidden')}>{sizeLabel(size)}</span>
                {offer.compareAtPrice && !offer.soldOut && (
                  <s className="font-mono text-[11px] text-ash decoration-ash @[300px]:text-xs">
                    <span className="sr-only">was </span>
                    {formatIDR(offer.compareAtPrice)}
                  </s>
                )}
              </p>
            </div>
            {offer.soldOut ? (
              <p className="flex h-11 items-center justify-center rounded-lg bg-ink/10 text-[13px] font-medium text-ink @[300px]:h-12 @[300px]:px-4">
                Sold out
              </p>
            ) : (
              <div
                role="group"
                aria-label={`${coffee.name}, ${sizeLabel(size)}`}
                className={cn(
                  'relative z-10 flex h-11 shrink-0 items-center justify-between rounded-lg @[300px]:h-12',
                  qty > 0 && 'bg-ink/6 ring-1 ring-line-strong ring-inset @[300px]:w-[116px]',
                )}
              >
                {qty > 0 && (
                  <>
                    <button
                      type="button"
                      aria-label={qty > 1 ? 'Remove one' : `Remove ${coffee.name} from cart`}
                      onClick={takeOne}
                      className={STEP}
                    >
                      {qty > 1 ? <Minus className="size-4" /> : <Trash2 className="size-4" strokeWidth={1.6} />}
                    </button>
                    <output aria-live="polite" className="min-w-[2ch] text-center font-mono text-[15px]">
                      {qty}
                    </output>
                  </>
                )}
                <button
                  key="plus"
                  ref={plus}
                  type="button"
                  aria-label={qty ? (room ? 'Add one' : note) : `Add ${coffee.name}, ${sizeLabel(size)}, to cart`}
                  aria-disabled={!room || undefined}
                  onClick={addOne}
                  className={
                    qty
                      ? cn(STEP, 'aria-disabled:opacity-40')
                      : `flex size-full items-center justify-center gap-1.5 rounded-lg px-5 text-sm ${ADD_BUTTON}`
                  }
                >
                  <Plus className={qty ? 'size-4' : 'size-[18px]'} strokeWidth={2} />
                  {qty === 0 && 'Add'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}

export const ADD_BUTTON =
  'bg-primary font-semibold text-primary-foreground transition-[background-color,scale] duration-160 ease-out hover:bg-primary/85 active:scale-95 motion-reduce:transition-none'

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
