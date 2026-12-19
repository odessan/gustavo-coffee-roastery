import { Check, Search, X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { SheetGrabber } from '@/components/layout/sheet-grabber'
import { BlankLotCard } from '@/components/subscription/plan-fields'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { FLAVORS, spillFor } from '@/lib/flavors'
import { formatIDR } from '@/lib/format'
import { labelThumb } from '@/lib/label-image'
import { useSheetHistory } from '@/lib/nav'
import { sizeLabel } from '@/lib/options'
import { ROASTERS_CHOICE } from '@/lib/subscription'
import { useMedia } from '@/lib/use-media'
import type { Coffee, FlavorFamily } from '@/types'

const originOf = (c: Coffee) => (c.country === 'Indonesia' ? c.region || c.country : c.country)

const toggled = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

function matches(c: Coffee, q: string, flavors: FlavorFamily[], origins: string[]) {
  const text = [c.name, c.country, c.region, c.process, ...c.notes].join(' ').toLowerCase()
  return (
    (!q || q.split(/\s+/).every((w) => text.includes(w))) &&
    (!flavors.length || flavors.some((f) => c.flavorFamilies.includes(f))) &&
    (!origins.length || origins.includes(originOf(c)))
  )
}

export function CoffeePicker({
  open,
  setOpen,
  coffees,
  current,
  onSelect,
}: {
  open: boolean
  setOpen: (open: boolean) => void
  coffees: Coffee[]
  current: string
  onSelect: (slug: string) => void
}) {
  const isDesktop = useMedia('(min-width: 768px)')
  const sheet = useSheetHistory(open, setOpen)
  const search = useRef<HTMLInputElement>(null)
  const body = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const t = setTimeout(() => coffees.forEach((c) => (new Image().src = labelThumb(c.image))), 1500)
    return () => clearTimeout(t)
  }, [coffees])

  const pick = (slug: string) => (slug === current ? sheet.close() : sheet.close(() => onSelect(slug)))

  return (
    <Sheet open={open} onOpenChange={sheet.onOpenChange}>
      <SheetContent
        side={isDesktop ? 'right' : 'bottom'}
        showCloseButton={false}
        className="gap-0 bg-stone text-base text-ink max-md:top-[max(1.5rem,env(safe-area-inset-top))] max-md:rounded-t-xl data-[side=right]:w-full data-[side=right]:sm:max-w-[760px] md:shadow-panel"
        onClickCapture={sheet.onClickCapture}
        onOpenAutoFocus={(e) => {
          sheet.onOpenAutoFocus()
          if (isDesktop) {
            e.preventDefault()
            search.current?.focus({ preventScroll: true })
          }
          const list = body.current
          const el = list?.querySelector('[aria-current=true]')
          if (list && el) {
            const over = el.getBoundingClientRect().bottom - list.getBoundingClientRect().bottom
            if (over > 0) list.scrollTop += over + 24
          }
        }}
        onCloseAutoFocus={sheet.onCloseAutoFocus}
      >
        <PickerBody
          coffees={coffees}
          current={current}
          onPick={pick}
          onClose={() => sheet.close()}
          grabberOff={isDesktop}
          search={search}
          body={body}
        />
      </SheetContent>
    </Sheet>
  )
}

function PickerBody({
  coffees,
  current,
  onPick,
  onClose,
  grabberOff,
  search,
  body,
}: {
  coffees: Coffee[]
  current: string
  onPick: (slug: string) => void
  onClose: () => void
  grabberOff: boolean
  search: RefObject<HTMLInputElement | null>
  body: RefObject<HTMLDivElement | null>
}) {
  const [query, setQuery] = useState('')
  const [flavors, setFlavors] = useState<FlavorFamily[]>([])
  const [origins, setOrigins] = useState<string[]>([])
  const q = query.trim().toLowerCase()
  const filtering = !!(q || flavors.length || origins.length)
  const shown = coffees.filter((c) => matches(c, q, flavors, origins))
  const allOrigins = [...new Set(coffees.map(originOf).filter(Boolean))]
  const familiesOnShelf = FLAVORS.filter((f) => coffees.some((c) => c.flavorFamilies.includes(f.family)))
  const flavorCount = (f: FlavorFamily) => coffees.filter((c) => matches(c, q, [f], origins)).length
  const originCount = (o: string) => coffees.filter((c) => matches(c, q, flavors, [o])).length
  const currentName =
    current === ROASTERS_CHOICE ? 'Roaster’s choice' : coffees.find((c) => c.slug === current)?.name
  const reset = () => {
    setQuery('')
    setFlavors([])
    setOrigins([])
    search.current?.focus()
  }

  return (
    <>
      <SheetGrabber onClose={onClose} off={grabberOff}>
        <div className="flex items-start justify-between gap-4 pt-2 pr-2 pl-6 md:pt-6 md:pr-4 md:pl-8">
          <div className="flex flex-col gap-1">
            <SheetTitle className="font-heading text-[24px] leading-tight font-semibold tracking-[-0.02em] text-ink md:text-[30px]">
              Choose your coffee
            </SheetTitle>
            <SheetDescription className="text-[14px] text-ink-2">
              {currentName ? (
                <>
                  Now: <span className="text-ink">{currentName}</span>.<span className="max-md:hidden"> Tap another to switch.</span>
                </>
              ) : (
                'Tap a coffee to add it to your plan.'
              )}
            </SheetDescription>
          </div>
          <Button variant="ghost" size="icon" className="size-11 flex-none" aria-label="Close, keep current coffee" onClick={onClose}>
            <X className="size-[22px]" strokeWidth={1.6} />
          </Button>
        </div>
      </SheetGrabber>

      <div className="flex-none border-b border-line px-6 pt-4 pb-4 md:px-8 md:pt-5">
        <label htmlFor="coffee-picker-search" className="sr-only">
          Search coffees by name, origin, process or tasting note
        </label>
        <div className="relative">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-ash" strokeWidth={1.6} />
          <Input
            ref={search}
            id="coffee-picker-search"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            placeholder="Name, origin or note"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-12 border-line-strong bg-paper pr-12 pl-11 text-base md:text-[15px] dark:bg-paper [&::-webkit-search-cancel-button]:appearance-none"
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setQuery('')
                search.current?.focus()
              }}
              className="absolute top-1/2 right-0.5 grid size-11 -translate-y-1/2 place-items-center text-ash hover:text-ink"
            >
              <X className="size-[18px]" strokeWidth={1.6} />
            </button>
          )}
        </div>
      </div>

      <div ref={body} className="flex-1 overflow-y-auto overscroll-contain">
        <div className="flex flex-col gap-5 px-6 pt-5 pb-8 md:px-8 md:pt-6">
          <FilterRail title="Flavour" picked={flavors.length}>
            {familiesOnShelf.map((f) => {
              const active = flavors.includes(f.family)
              const none = !active && !flavorCount(f.family)
              return (
                <button
                  key={f.family}
                  type="button"
                  aria-pressed={active}
                  disabled={none}
                  onClick={() => setFlavors((l) => toggled(l, f.family))}
                  className={`flex h-11 flex-none items-center gap-1.5 rounded-full px-4 text-[13px] font-medium whitespace-nowrap transition-[opacity,outline-color] duration-160 ease-out ${
                    none ? 'border border-dashed border-line-strong text-ash' : `text-ink ${f.bg}`
                  } ${active ? 'outline-2 outline-offset-2 outline-ink focus-visible:outline-ring' : 'hover:opacity-90'}`}
                >
                  {active && <Check aria-hidden className="-ml-1 size-3.5" strokeWidth={2.2} />}
                  {f.label}
                </button>
              )
            })}
          </FilterRail>

          <FilterRail title="Origin" picked={origins.length}>
            {allOrigins.map((o) => {
              const active = origins.includes(o)
              return (
                <button
                  key={o}
                  type="button"
                  aria-pressed={active}
                  disabled={!active && !originCount(o)}
                  onClick={() => setOrigins((l) => toggled(l, o))}
                  className="flex h-11 flex-none items-center rounded-full border border-line-strong px-4 text-sm whitespace-nowrap transition-colors duration-160 ease-out hover:border-ink disabled:opacity-35 disabled:hover:border-line-strong aria-pressed:border-ink aria-pressed:bg-ink/14 aria-pressed:ring-1 aria-pressed:ring-ink aria-pressed:ring-inset"
                >
                  {o}
                </button>
              )
            })}
          </FilterRail>

          <div className="flex min-h-11 items-center justify-between gap-3 border-t border-line pt-3">
            <p aria-live="polite" className="label text-ash">
              {filtering ? `${shown.length} of ${coffees.length} coffees` : `${coffees.length} coffees on the shelf`}
            </p>
            {filtering && (
              <button type="button" onClick={reset} className="hit text-[14px] font-medium link">
                Clear all
              </button>
            )}
          </div>

          {shown.length ? (
            <ul className="-mt-1 grid gap-3 md:grid-cols-2 md:gap-4">
              {!filtering && (
                <li className="md:col-span-2">
                  <RoastersChoiceCard selected={current === ROASTERS_CHOICE} onPick={() => onPick(ROASTERS_CHOICE)} />
                </li>
              )}
              {shown.map((c) => (
                <li key={c.slug} className="flex">
                  <CoffeeCard coffee={c} selected={current === c.slug} onPick={() => onPick(c.slug)} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-col items-start gap-4 rounded-lg border border-dashed border-line-strong bg-band px-5 py-8">
              <p className="font-heading text-xl font-semibold tracking-[-0.01em]">No coffee on the shelf matches that.</p>
              <p className="text-[15px] text-ink-2">
                {q ? <>Nothing for “{query.trim()}”{flavors.length || origins.length ? ' with these filters' : ''}. </> : null}
                Try a tasting note like “peach” or “jasmine”, or clear the filters.
              </p>
              <Button variant="outline" className="h-12 px-5" onClick={reset}>
                Clear search and filters
              </Button>
            </div>
          )}
        </div>
      </div>

      <div className="flex-none border-t border-line bg-paper px-6 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-8 md:py-4">
        <Button variant="outline" className="h-12 w-full text-[15px]" onClick={onClose}>
          {currentName ? `Keep ${currentName}` : 'Close'}
        </Button>
      </div>
    </>
  )
}

function FilterRail({ title, picked, children }: { title: string; picked: number; children: ReactNode }) {
  return (
    <div role="group" aria-label={title} className="flex flex-col gap-2.5">
      <p className="label text-ink">
        {title}
        {picked > 0 && <span className="text-ash">, {picked} selected</span>}
      </p>
      <div className="-mx-6 flex gap-2 overflow-x-auto px-6 py-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
        {children}
      </div>
    </div>
  )
}

const card =
  'group relative grid w-full cursor-pointer gap-x-4 rounded-lg border p-2.5 text-left transition-colors duration-160 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
const cardState = (selected: boolean) =>
  selected ? 'border-ink bg-sand' : 'border-line bg-paper hover:border-ink-2'

function SelectedMark({ selected }: { selected: boolean }) {
  if (!selected) return null
  return (
    <span className="ml-auto flex h-7 flex-none items-center gap-1 self-center rounded-full bg-ink pr-2.5 pl-2 font-sans text-[12px] font-semibold text-stone">
      <Check aria-hidden className="size-3.5" strokeWidth={2.4} />
      In your plan
    </span>
  )
}

function CoffeeCard({ coffee: c, selected, onPick }: { coffee: Coffee; selected: boolean; onPick: () => void }) {
  return (
    <button
      type="button"
      aria-current={selected || undefined}
      disabled={c.soldOut && !selected}
      onClick={onPick}
      className={`${card} ${cardState(selected)} disabled:cursor-not-allowed disabled:border-dashed disabled:border-line-strong disabled:hover:border-line-strong grid-cols-[96px_minmax(0,1fr)] items-start md:grid-cols-1 md:gap-y-4 md:p-3`}
    >
      <span
        className="stage relative grid aspect-square place-items-center place-content-center overflow-hidden rounded-md md:aspect-[5/4]"
        style={spillFor(c.flavorFamilies)}
      >
        <img
          src={labelThumb(c.image)}
          alt=""
          width={256}
          height={256}
          decoding="async"
          className="stage-label aspect-square w-[76%] -translate-y-[3%] object-contain transition-transform duration-300 ease-out group-hover:-translate-y-[5%] md:w-[52%] motion-reduce:transition-none"
        />
      </span>

      <span className="flex min-w-0 flex-col gap-1.5 py-0.5 md:self-stretch md:px-1 md:pb-1">
        <span className="font-heading text-[18px] leading-tight font-semibold tracking-[-0.01em] md:text-[20px]">
          {c.name}
          {selected && <span className="sr-only">, in your plan</span>}
        </span>
        <span className="label leading-snug text-ink-2">
          {[originOf(c), c.process].filter(Boolean).join(', ')}
        </span>
        <span className="text-[14px] leading-snug text-ink-2">{c.notes.join(', ')}</span>
        <span className="flex flex-wrap gap-1.5 pt-1">
          {FLAVORS.filter((f) => c.flavorFamilies.includes(f.family)).map((f) => (
            <span key={f.family} className={`rounded-full px-2.5 py-1 text-[12px] leading-none font-medium ${f.bg}`}>
              {f.label}
            </span>
          ))}
        </span>
        <span className="rule-lit mt-1 flex min-h-9 flex-wrap items-baseline gap-x-2 gap-y-1 pt-2 font-mono text-[14px] tabular-nums md:mt-auto md:pt-3">
          {c.soldOut ? (
            <span className="font-sans text-sm text-ash">Sold out</span>
          ) : (
            <>
              {formatIDR(c.price)}
              <span className="text-xs text-ash">/ {sizeLabel(c.priceSize)}</span>
              {c.compareAtPrice && <s className="text-[12px] text-ash">{formatIDR(c.compareAtPrice)}</s>}
            </>
          )}
          <SelectedMark selected={selected} />
        </span>
      </span>
    </button>
  )
}

function RoastersChoiceCard({ selected, onPick }: { selected: boolean; onPick: () => void }) {
  return (
    <button
      type="button"
      aria-current={selected || undefined}
      onClick={onPick}
      className={`${card} ${cardState(selected)} grid-cols-[96px_minmax(0,1fr)] items-center md:grid-cols-[120px_minmax(0,1fr)] md:p-3`}
    >
      <BlankLotCard className="aspect-square w-full" caption="Gustavo" />
      <span className="flex min-w-0 flex-col gap-1.5 py-0.5">
        <span className="font-heading text-[18px] leading-tight font-semibold tracking-[-0.01em] md:text-[20px]">
          Roaster’s choice
          {selected && <span className="sr-only">, in your plan</span>}
        </span>
        <span className="text-[14px] leading-snug text-ink-2">A different coffee each delivery, picked by Gustavo.</span>
        <span className="flex flex-wrap items-baseline gap-x-2 gap-y-1 font-mono text-[13px] text-ash">
          [Price to confirm], [Proposal, to confirm]
          <SelectedMark selected={selected} />
        </span>
      </span>
    </button>
  )
}
