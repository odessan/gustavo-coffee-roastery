import { ArrowRight, Minus, Plus, Trash2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { getCoffees, getRelatedCoffees, peekCoffees } from '@/api'
import { useCart } from '@/cart/cart-context'
import { SheetGrabber } from '@/components/layout/sheet-grabber'
import { Button } from '@/components/ui/button'
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { flavorsIn } from '@/lib/flavors'
import { formatIDR } from '@/lib/format'
import { labelThumb } from '@/lib/label-image'
import { useContact, useSheetHistory } from '@/lib/nav'
import { useMedia } from '@/lib/use-media'
import { cartLimit, itemLabel, priceOf, sizeLabel, startSize } from '@/lib/options'
import type { CartLine, Coffee, RelatedCoffee } from '@/types'


export function CartDrawer() {
  const { lines, count, open, setOpen, add, setQty, remove, restore } = useCart()
  const { shipOffFrom, shipOff } = useContact()
  const isDesktop = useMedia('(min-width: 768px)')
  const [coffees, setCoffees] = useState<Coffee[]>(() => peekCoffees() ?? [])
  const [removed, setRemoved] = useState<{ line: CartLine; index: number; name: string }>()
  const undoRef = useRef<HTMLButtonElement>(null)
  const lineKey = (l: CartLine) => `${l.slug}-${l.size}-${l.grind}`

  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (!open) setRemoved(undefined)
  }

  useEffect(() => {
    if (removed) undoRef.current?.focus()
  }, [removed])

  const undo = () => {
    if (!removed) return
    restore(removed.index, removed.line)
    setRemoved(undefined)
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-line="${lineKey(removed.line)}"]`)?.focus())
  }
  const [related, setRelated] = useState<RelatedCoffee[]>([])
  const { onOpenChange, onClickCapture, onOpenAutoFocus, onCloseAutoFocus, close } = useSheetHistory(open, setOpen)

  useEffect(() => {
    getCoffees().then(setCoffees)
  }, [])

  const lastSlug = lines.at(-1)?.slug
  useEffect(() => {
    if (lastSlug) getRelatedCoffees(lastSlug, 7).then(setRelated)
  }, [lastSlug])
  const suggested = related.filter((r) => !r.coffee.soldOut && !lines.some((l) => l.slug === r.coffee.slug)).slice(0, 2)

  const items = lines.flatMap((line, index) => {
    const coffee = coffees.find((c) => c.slug === line.slug)
    const offer = coffee?.offers[line.size]
    return coffee && offer ? [{ line, index, coffee, offer, ...cartLimit(lines, coffee, line.size, line.grind) }] : []
  })
  const subtotal = items.reduce((sum, { line, offer }) => sum + offer.price * line.qty, 0)
  const soldOut = items.some(({ offer }) => offer.soldOut)

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={isDesktop ? 'right' : 'bottom'}
        showCloseButton={false}
        className="gap-0 bg-stone text-base text-ink max-md:top-[max(1.5rem,env(safe-area-inset-top))] max-md:rounded-t-xl data-[side=right]:w-full data-[side=right]:sm:max-w-[460px] md:shadow-panel"
        onClickCapture={onClickCapture}
        onOpenAutoFocus={onOpenAutoFocus}
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <SheetGrabber onClose={() => close()} off={isDesktop}>
          <div className="flex items-center justify-between border-b border-line py-3 pr-2 pl-6 md:py-5 md:pr-4 md:pl-8">
            <SheetTitle className="font-heading text-[22px] font-semibold text-ink md:text-[26px]">
              Your cart <span className="font-mono text-sm font-normal text-ash md:text-[15px]">({count})</span>
            </SheetTitle>
            <SheetDescription className="sr-only">Items in your cart and the subtotal.</SheetDescription>
            <SheetClose asChild>
              <Button variant="ghost" size="icon" className="size-11" aria-label="Close cart">
                <X className="size-[22px]" strokeWidth={1.6} />
              </Button>
            </SheetClose>
          </div>
        </SheetGrabber>

        {removed && (
          <div role="status" className="flex items-center justify-between gap-3 border-b border-line bg-band px-6 py-1 text-[15px] md:px-8">
            <span className="min-w-0 truncate">Removed {removed.name}</span>
            <button ref={undoRef} type="button" onClick={undo} className="hit flex min-h-11 flex-none items-center font-medium link">
              Undo
            </button>
          </div>
        )}

        {!lines.length ? (
          <>
            <div className="flex-1 overflow-y-auto px-6 pt-7 pb-6 md:px-8 md:pt-9">
              <h3 className="text-[26px] leading-tight tracking-[-0.02em] md:text-[30px]">Nothing in here yet</h3>
              <p className="mt-2 max-w-[36ch] text-[15px] leading-relaxed text-ink-2">
                Start with a flavour you like. We’ll show you the coffees that taste that way.
              </p>
              <ul className="mt-6 grid grid-cols-2 gap-2 md:mt-7">
                {flavorsIn(coffees).map((f) => (
                  <li key={f.family}>
                    <Link
                      to={{ pathname: '/shop', search: `flavor=${f.family}` }}
                      className={`flex h-full min-h-[76px] flex-col justify-between gap-2 rounded-lg p-3 transition-opacity duration-150 hover:opacity-90 ${f.bg}`}
                    >
                      <span className="text-sm leading-tight font-semibold">{f.label.replace('-', '\u2011')}</span>
                      <span className="text-xs leading-snug text-ink-2">{f.hint}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col gap-1 border-t border-line bg-paper px-6 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:px-8 md:pt-6 md:pb-8">
              <p className="text-sm text-ink-2">Not sure? Two questions and we’ll match you.</p>
              <Button asChild className="mt-2 h-13 justify-between px-5 text-base md:h-14">
                <Link to="/find">
                  Find your coffee
                  <ArrowRight className="size-5" strokeWidth={1.6} />
                </Link>
              </Button>
              <Link
                to="/shop"
                className="flex min-h-11 items-center justify-center text-sm text-ink-2 underline decoration-line-strong underline-offset-4 hover:text-ink hover:decoration-ink"
              >
                Browse all coffee
              </Link>
            </div>
          </>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-6 md:px-8">
              <ul>
                {items.map(({ line, index, coffee, offer, room, note }) => (
                  <li
                    key={lineKey(line)}
                    className="grid grid-cols-[72px_1fr] gap-x-4 border-b border-line py-5 md:grid-cols-[88px_1fr] md:gap-x-5 md:py-6"
                  >
                    <Link to={`/coffee/${coffee.slug}`} className="row-span-2" tabIndex={-1} aria-hidden>
                      <img src={labelThumb(coffee.image)} alt="" className="aspect-square w-full rounded-lg object-cover" />
                    </Link>
                    <div className="flex min-w-0 flex-col gap-1">
                      <div className="flex items-baseline justify-between gap-3">
                        <Link
                          to={`/coffee/${coffee.slug}`}
                          className="font-heading text-[17px] leading-tight font-semibold tracking-[-0.01em] decoration-1 underline-offset-4 hover:underline md:text-lg"
                        >
                          {coffee.name}
                        </Link>
                        <span className="font-mono text-sm whitespace-nowrap tabular-nums">
                          {formatIDR(offer.price * line.qty)}
                        </span>
                      </div>
                      <span className="text-[13px] text-ash md:text-sm">
                        {itemLabel(line.size, line.grind)}
                      </span>
                      {line.qty > 1 && (
                        <span className="font-mono text-xs tabular-nums text-ash">{formatIDR(offer.price)} each</span>
                      )}
                      {offer.soldOut && <span className="text-[13px] font-semibold text-destructive">Sold out. Remove it to check out.</span>}
                      {!offer.soldOut && !room && <span className="text-[13px] text-ink-2">{note}</span>}
                    </div>
                    <div
                      role="group"
                      aria-label={`Quantity of ${coffee.name}`}
                      className="mt-3 flex h-11 w-fit items-center self-end rounded-lg border border-line"
                    >
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-11 rounded-r-none hover:bg-sand"
                        data-line={lineKey(line)}
                        aria-label={line.qty > 1 ? `Decrease ${coffee.name}` : `Remove ${coffee.name}`}
                        onClick={() => {
                          if (line.qty > 1) return setQty(index, line.qty - 1)
                          remove(index)
                          setRemoved({ line, index, name: coffee.name })
                        }}
                      >
                        {line.qty > 1 ? (
                          <Minus className="size-4" strokeWidth={1.6} />
                        ) : (
                          <Trash2 className="size-4 text-ink-2" strokeWidth={1.6} />
                        )}
                      </Button>
                      <span className="min-w-7 text-center font-mono text-sm tabular-nums" aria-live="polite">
                        {line.qty}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-11 rounded-l-none hover:bg-sand aria-disabled:opacity-50 aria-disabled:hover:bg-transparent"
                        aria-label={room ? `Increase ${coffee.name}` : note}
                        aria-disabled={!room || undefined}
                        onClick={() => room > 0 && setQty(index, line.qty + 1)}
                      >
                        <Plus className="size-4" strokeWidth={1.6} />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>

              {suggested.length > 0 && (
                <section aria-labelledby="cart-suggest" className="pt-8 pb-6 md:pt-10">
                  <h3 id="cart-suggest" className="mb-1 text-[17px] tracking-[-0.01em]">
                    You might also like
                  </h3>
                  <ul>
                    {suggested.map(({ coffee: c, reason }) => (
                      <li key={c.slug} className="flex items-center gap-3.5 border-b border-line py-3.5 last:border-b-0">
                        <img src={labelThumb(c.image)} alt="" className="size-14 flex-none rounded-lg object-cover" />
                        <Link to={`/coffee/${c.slug}`} className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span className="truncate text-[15px] font-semibold">{c.name}</span>
                          <span className="truncate text-[13px] text-ink-2">{c.notes.join(', ')}</span>
                          <span className="flex flex-wrap items-center gap-x-2 whitespace-nowrap font-mono text-xs tabular-nums text-ash">
                            {formatIDR(priceOf(c, startSize(c)))} / {sizeLabel(startSize(c))}
                            <span className="text-[11px] tracking-[0.08em] text-ink-2 uppercase">{reason}</span>
                          </span>
                        </Link>
                        <Button
                          variant="outline"
                          size="icon"
                          className="size-11 flex-none rounded-lg border-line-strong bg-transparent hover:border-crema hover:bg-crema hover:text-stone"
                          aria-label={`Add ${c.name} to cart`}
                          onClick={() => add({ slug: c.slug, size: startSize(c), grind: 'whole-bean', qty: 1 })}
                        >
                          <Plus className="size-[18px]" strokeWidth={1.6} />
                        </Button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>

            <div className="flex flex-col gap-2 border-t border-line bg-paper px-6 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:px-8 md:pt-6 md:pb-8">
              <div className="flex items-baseline justify-between">
                <span className="text-[15px] font-medium md:text-base">Subtotal</span>
                <span className="font-mono text-lg tabular-nums md:text-xl">{formatIDR(subtotal)}</span>
              </div>
              <div className="flex justify-between text-[13px] text-ash md:text-sm">
                <span>Shipping</span>
                <span>Calculated at checkout</span>
              </div>
              {!!shipOff && shipOffFrom !== undefined && (
                <p className="text-[13px] text-ink-2 md:text-sm">
                  {subtotal >= shipOffFrom
                    ? `You get ${formatIDR(shipOff)} off shipping at checkout.`
                    : `Add ${formatIDR(shipOffFrom - subtotal)} more for ${formatIDR(shipOff)} off shipping.`}
                </p>
              )}
              {soldOut ? (
                <Button disabled className="mt-2 h-13 justify-between px-5 text-base md:mt-3 md:h-14">
                  Remove sold-out coffee to check out
                </Button>
              ) : (
                <Button asChild className="mt-2 h-13 justify-between px-5 text-base md:mt-3 md:h-14">
                  <Link to="/checkout">
                    Checkout
                    <ArrowRight className="size-5" strokeWidth={1.6} />
                  </Link>
                </Button>
              )}
              <span className="pt-1 text-center text-xs text-ash md:text-[13px]">Ships Monday to Saturday</span>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
