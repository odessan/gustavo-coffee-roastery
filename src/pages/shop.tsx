import { Check, ChevronDown, SlidersHorizontal, X } from 'lucide-react'
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { getCoffees, getShopCategories, peekCoffees, peekShopCategories } from '@/api'
import { ProductCard } from '@/components/coffee/product-card'
import { LoadFailed } from '@/components/common/load-failed'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { SheetGrabber } from '@/components/layout/sheet-grabber'
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { FLAVORS } from '@/lib/flavors'
import { formatIDR } from '@/lib/format'
import { useServerDown, useSheetHistory } from '@/lib/nav'
import { comparePrice, compareSize, originOf, pricePerGram } from '@/lib/options'
import { PROCESS_TERMS } from '@/lib/processes'
import { useMedia } from '@/lib/use-media'
import type { Coffee } from '@/types'


type ShopCategory = { id: string | null; label: string; name: string; description: string }

const ALL: ShopCategory = { id: null, label: 'All', name: 'All coffee', description: '' }
const NEW: ShopCategory = { id: 'new', label: 'New releases', name: 'New releases', description: '' }

const PROCESSES = PROCESS_TERMS.map((t) => t.term)

const SORTS = [
  { id: 'featured', label: 'Featured' },
  { id: 'price-asc', label: 'Price: low to high' },
  { id: 'price-desc', label: 'Price: high to low' },
]

const MULTI = ['flavor', 'origin', 'process'] as const

function knownOnly(p: URLSearchParams, coffees: Coffee[], categories: ShopCategory[]) {
  const allowed: Record<string, string[]> = {
    category: categories.flatMap((c) => c.id ?? []),
    flavor: FLAVORS.map((f) => f.family),
    origin: coffees.map(originOf).filter(Boolean),
    process: PROCESSES,
    sort: SORTS.map((s) => s.id),
  }
  const next = new URLSearchParams()
  for (const [key, value] of p) if (!allowed[key] || allowed[key].includes(value)) next.append(key, value)
  return next
}

function applyFilters(coffees: Coffee[], p: URLSearchParams) {
  const category = p.get('category')
  const [flavors, origins, processes] = MULTI.map((k) => p.getAll(k))
  const min = Number(p.get('min')) || 0
  const max = Number(p.get('max')) || Infinity

  const shown = coffees.filter(
    (c) =>
      (!category || (category === 'new' ? c.isNew : c.category === category)) &&
      (!flavors.length || flavors.some((f) => c.flavorFamilies.includes(f as Coffee['flavorFamilies'][number]))) &&
      (!origins.length || origins.includes(originOf(c))) &&
      (!processes.length || processes.some((pr) => c.process.toLowerCase().includes(pr.toLowerCase()))) &&
      comparePrice(c) >= min &&
      comparePrice(c) <= max,
  )

  const sort = p.get('sort')
  if (sort === 'price-asc') shown.sort((a, b) => pricePerGram(a) - pricePerGram(b))
  if (sort === 'price-desc') shown.sort((a, b) => pricePerGram(b) - pricePerGram(a))
  return shown.sort((a, b) => Number(a.soldOut) - Number(b.soldOut))
}

const pills = (all: Coffee[], shop: Awaited<ReturnType<typeof getShopCategories>>): ShopCategory[] => [
  ALL,
  ...shop.map((c) => ({ ...c, id: c.slug })),
  ...(all.some((c) => c.isNew) ? [NEW] : []),
]

export function ShopPage() {
  const [coffees, setCoffees] = useState<Coffee[] | null>(() => peekCoffees() ?? null)
  const [categories, setCategories] = useState<ShopCategory[]>(() => {
    const all = peekCoffees()
    const shop = peekShopCategories()
    return all && shop ? pills(all, shop) : [ALL]
  })
  const [params, setParams] = useSearchParams()
  const down = useServerDown()
  const results = useRef<HTMLHeadingElement>(null)
  const thenFocusResults = (clear: () => void) => () => {
    clear()
    results.current?.focus({ preventScroll: true })
  }

  useEffect(() => {
    Promise.all([getCoffees(), getShopCategories()]).then(([all, shop]) => {
      setCategories(pills(all, shop))
      setCoffees(all)
    })
  }, [])

  useEffect(() => {
    if (!coffees) return
    const known = knownOnly(params, coffees, categories)
    if (known.toString() !== params.toString()) setParams(known, { replace: true, preventScrollReset: true })
  }, [coffees, categories, params, setParams])

  const [draft, setDraft] = useState<URLSearchParams>()
  const setSheetOpen = (open: boolean) => setDraft(open ? new URLSearchParams(params) : undefined)
  const sheet = useSheetHistory(!!draft, setSheetOpen)
  const sheetSide = useMedia('(min-width: 768px)') ? 'right' : 'bottom'

  const update = (fn: (p: URLSearchParams) => void) =>
    draft
      ? setDraft((d) => {
          const next = new URLSearchParams(d)
          fn(next)
          return next
        })
      : setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        fn(next)
        return next
      },
      { replace: true, preventScrollReset: true },
    )

  const applyDraft = () => {
    const next = draft
    sheet.close(() => next && setParams(next, { replace: true, preventScrollReset: true }))
  }

  const toggle = (key: string, value: string) =>
    update((p) => {
      const values = p.getAll(key)
      p.delete(key)
      for (const v of values.includes(value) ? values.filter((v) => v !== value) : [...values, value]) p.append(key, v)
    })

  const setValue = (key: string, value: string) => update((p) => (value ? p.set(key, value) : p.delete(key)))

  const clearFilters = () => update((p) => ['category', 'min', 'max', ...MULTI].forEach((k) => p.delete(k)))

  const shown = coffees && applyFilters(coffees, params)
  const origins = [...new Set((coffees ?? []).map(originOf).filter(Boolean))]
  const category = params.get('category')
  const current = categories.find((c) => c.id && c.id === category) ?? ALL

  const chips = [
    ...params.getAll('flavor').map((v) => ({
      label: FLAVORS.find((f) => f.family === v)?.label ?? v,
      clear: () => toggle('flavor', v),
    })),
    ...params.getAll('origin').map((v) => ({ label: v, clear: () => toggle('origin', v) })),
    ...params.getAll('process').map((v) => ({ label: v, clear: () => toggle('process', v) })),
    ...(['min', 'max'] as const)
      .filter((k) => params.get(k))
      .map((k) => ({
        label: `${k === 'min' ? 'From' : 'Up to'} ${formatIDR(Number(params.get(k)))}`,
        clear: () => setValue(k, ''),
      })),
  ]

  const categoryHref = (id: string | null) => {
    const p = new URLSearchParams(params)
    if (id) p.set('category', id)
    else p.delete('category')
    return { search: p.toString() }
  }

  const countFor = (p: URLSearchParams) => (key: string, value: string) => {
    if (!coffees) return 1
    const q = new URLSearchParams(p)
    q.delete(key)
    q.append(key, value)
    return applyFilters(coffees, q).length
  }

  const panelParams = draft ?? params
  const panel = (
    <FilterPanel
      params={panelParams}
      origins={origins}
      count={countFor(panelParams)}
      toggle={toggle}
      setValue={setValue}
    />
  )
  const draftCount = draft && coffees ? applyFilters(coffees, draft).length : 0

  const byPrice = ['min', 'max'].some((k) => params.has(k)) || !!params.get('sort')?.startsWith('price')
  const sort = SORTS.find((s) => s.id === params.get('sort')) ?? SORTS[0]
  const sortSelect = (
    <Select value={sort.id} onValueChange={(v) => setValue('sort', v === 'featured' ? '' : v)}>
      <SelectTrigger
        aria-label={`Sort by: ${sort.label}`}
        className="gap-1.5 rounded-lg border-0 px-3 text-[15px] font-medium hover:bg-sand focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-ring data-[size=default]:h-11 data-[state=open]:bg-sand dark:bg-transparent dark:hover:bg-sand [&>svg]:text-ink [&>svg]:transition-transform [&>svg]:duration-150 data-[state=open]:[&>svg]:rotate-180"
      >
        <span className="font-normal text-ash">Sort by</span>
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper" align="end" sideOffset={4} className="min-w-56 rounded-lg p-1 ring-line-strong">
        {SORTS.map((s) => (
          <SelectItem key={s.id} value={s.id} className="min-h-12 cursor-pointer rounded-md pr-10 focus:bg-ink/12 pl-3 text-[15px] data-[state=checked]:font-medium [&>span:first-child]:right-3 md:min-h-11">
            {s.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )

  return (
    <div className="mx-auto max-w-[1360px] pb-16 lg:px-14 lg:pb-36">
      <header className="flex flex-col gap-3 px-6 pt-7 md:gap-4 md:px-14 md:pt-[clamp(40px,5vw,72px)] lg:px-0">
        <nav aria-label="Breadcrumb" className="label hidden md:block">
          <Link to="/" className="hit hover:text-ink">
            Home
          </Link>{' '}
          / Shop
        </nav>
        <h1 className="text-[40px] leading-[0.95] tracking-[-0.03em] md:text-[clamp(48px,5.6vw,80px)] md:tracking-[-0.035em]">
          {current.name}
        </h1>
        {!coffees && !down && <Skeleton aria-hidden className="h-[45px] max-w-[52ch] bg-sand md:h-[58px]" />}
        {(current.id ? current.description : coffees) && (
          <p className="max-w-[52ch] text-[15px] leading-normal text-ink-2 md:text-[17px] md:leading-[1.7]">
            {current.id ? (
              current.description
            ) : (
              <>
                {coffees!.length} coffees, {coffees!.filter((c) => c.country === 'Indonesia').length} of them Indonesian.
                Filter coffees are roasted light to medium<span className="hidden md:inline">, to keep their origin up front</span>.
              </>
            )}
          </p>
        )}
      </header>

      <nav
        aria-label="Categories"
        className="mt-6 flex gap-6 overflow-x-auto border-b border-line px-6 [scrollbar-width:none] md:mt-10 md:gap-9 md:px-14 lg:px-0"
      >
        {categories.map((c) => (
          <Link
            key={c.label}
            to={categoryHref(c.id)}
            replace
            preventScrollReset
            aria-current={category === c.id ? 'page' : undefined}
            className="relative -mx-3 flex h-12 min-w-11 shrink-0 items-center justify-center px-3 text-[15px] whitespace-nowrap text-ash transition-colors duration-150 after:absolute after:inset-x-3 after:-bottom-px after:h-0.5 hover:text-ink aria-[current=page]:text-ink aria-[current=page]:after:bg-ink md:h-14 md:text-base"
          >
            {c.label}
          </Link>
        ))}
      </nav>

      <div className="sticky top-14 z-30 flex items-center justify-between gap-2 border-b border-line bg-stone px-3 md:top-[76px] md:px-11 lg:hidden">
        <Sheet open={!!draft} onOpenChange={sheet.onOpenChange}>
          <SheetTrigger asChild>
            <Button variant="ghost" className="h-11 gap-2 px-3 text-[15px] font-medium hover:bg-sand">
              <SlidersHorizontal className="size-[18px]" strokeWidth={1.6} />
              Filter
              {chips.length > 0 && (
                <span className="flex size-5 items-center justify-center rounded-full bg-cherry font-mono text-[11px] text-stone">
                  {chips.length}
                </span>
              )}
            </Button>
          </SheetTrigger>
          <SheetContent
            side={sheetSide}
            showCloseButton={false}
            className="gap-0 bg-stone data-[side=bottom]:h-[85svh] data-[side=bottom]:rounded-t-xl data-[side=right]:w-full data-[side=right]:sm:max-w-[420px]"
          >
            <SheetGrabber onClose={() => sheet.close()} off={sheetSide === 'right'}>
              <div className="flex items-center justify-between border-b border-line py-1.5 pr-2 pl-6 md:py-4">
                <SheetTitle className="font-heading text-[22px] font-semibold">Filter</SheetTitle>
                <SheetDescription className="sr-only">Choices apply when you press Show.</SheetDescription>
                <SheetClose asChild>
                  <Button variant="ghost" size="icon" className="size-11" aria-label="Close filters">
                    <X className="size-[22px]" strokeWidth={1.6} />
                  </Button>
                </SheetClose>
              </div>
            </SheetGrabber>
            <div className="flex-1 overflow-y-auto px-6 pt-2">{panel}</div>
            <div className="flex gap-2 border-t border-line px-6 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              <Button variant="ghost" className="h-13 px-4 text-[15px] hover:bg-sand" onClick={clearFilters}>
                Clear all
              </Button>
              <Button className="h-13 flex-1 text-[15px]" onClick={applyDraft} disabled={!draftCount}>
                {draftCount ? `Show ${draftCount} ${draftCount === 1 ? 'coffee' : 'coffees'}` : 'No coffees match'}
              </Button>
            </div>
          </SheetContent>
        </Sheet>
        {sortSelect}
      </div>

      <div className="lg:flex lg:items-start lg:gap-[clamp(28px,4vw,64px)] xl:gap-10">
        <aside
          aria-label="Filters"
          className="hidden w-[268px] shrink-0 flex-col pt-6 lg:sticky lg:-mx-1.5 lg:px-1.5 lg:top-[76px] lg:flex lg:max-h-[calc(var(--screen-h)-76px)] lg:overflow-y-auto lg:[scrollbar-width:none]"
        >
          <div className="flex items-center justify-between pb-2">
            <h2 className="text-[22px]">Filter</h2>
            {chips.length > 0 && (
              <button
                type="button"
                onClick={thenFocusResults(clearFilters)}
                className="min-h-11 text-sm text-ink-2 underline decoration-line-strong underline-offset-4 hover:text-ink hover:decoration-ink"
              >
                Clear all
              </button>
            )}
          </div>
          <div className="pb-8">{panel}</div>
          <div aria-hidden className="pointer-events-none sticky bottom-0 -mt-12 h-12 shrink-0 bg-linear-to-t from-stone to-transparent" />
        </aside>

        <section aria-labelledby="coffees-title" className="flex min-w-0 flex-1 flex-col gap-6 px-6 pt-5 md:gap-8 md:px-14 lg:px-0 lg:pt-6">
          <h2 id="coffees-title" ref={results} tabIndex={-1} className="sr-only">
            Coffees
          </h2>
          <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="label mr-1" aria-live="polite">
                {shown ? `${shown.length} ${shown.length === 1 ? 'coffee' : 'coffees'}` : down ? 'Not loaded' : 'Loading coffees'}
              </span>
              {chips.map((c) => (
                <button
                  key={c.label}
                  type="button"
                  onClick={thenFocusResults(c.clear)}
                  aria-label={`Remove filter: ${c.label}`}
                  className="flex h-11 items-center gap-1.5 rounded-full border border-line-strong pr-3 pl-3.5 text-sm hover:border-ink"
                >
                  {c.label}
                  <X aria-hidden className="size-3.5 text-ash" />
                </button>
              ))}
              {chips.length > 1 && (
                <button
                  type="button"
                  onClick={thenFocusResults(clearFilters)}
                  className="h-11 px-2 text-sm text-ink-2 underline decoration-line-strong underline-offset-4 hover:text-ink lg:hidden"
                >
                  Clear all
                </button>
              )}
            </div>
            <div className="hidden lg:block">{sortSelect}</div>
          </div>

          {!shown && down ? (
            <LoadFailed what="our coffees" />
          ) : !shown ? (
            <div aria-busy="true" aria-label="Loading coffees" className={GRID}>
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="pt-[18%]">
                  <div className="flex flex-col overflow-hidden rounded-xl border border-line bg-paper">
                    <Skeleton className="aspect-[5/4] rounded-none bg-sand md:aspect-[3/2]" />
                    <div className="flex flex-col gap-2.5 p-3 md:p-5">
                      <Skeleton className="h-2.5 w-1/2 bg-sand" />
                      <Skeleton className="h-4 w-4/5 bg-sand md:h-5" />
                      <Skeleton className="h-6 w-full bg-sand" />
                    </div>
                    <div className="flex flex-col gap-3 p-3 md:flex-row md:items-center md:justify-between md:px-5 md:pb-5">
                      <Skeleton className="h-4 w-2/3 bg-sand md:w-1/2" />
                      <Skeleton className="h-11 w-full rounded-lg bg-sand md:w-24" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : shown.length ? (
            <div className={GRID}>
              {shown.map((c) => (
                <ProductCard key={`${c.slug}-${byPrice}`} coffee={c} size={byPrice ? compareSize(c) : undefined} />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-start gap-3 border-t border-line pt-8 md:pt-12">
              <h2 className="text-[26px] leading-tight tracking-[-0.02em] md:text-[34px]">
                {chips.length ? 'No coffees match all of that' : current.id ? `Nothing in ${current.name} right now` : 'No coffees on the shelf right now'}
              </h2>
              <p className="max-w-[44ch] text-[15px] leading-relaxed text-ink-2">
                {chips.length
                  ? "Try removing a filter, or answer two questions and we’ll match you instead."
                  : current.id
                    ? "See every coffee we’re roasting now, or answer two questions and we’ll match you instead."
                    : "Check back soon, or answer two questions and we’ll match you instead."}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2">
                {(chips.length > 0 || current.id) && (
                  <Button className="h-12 px-5 text-[15px]" onClick={thenFocusResults(clearFilters)}>
                    {chips.length ? 'Clear filters' : 'See all coffees'}
                  </Button>
                )}
                <Link to="/find" className="flex min-h-11 items-center font-medium link">
                  Find your coffee
                </Link>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

const GRID =
  'grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-[repeat(auto-fill,minmax(300px,1fr))] lg:grid-cols-2 xl:grid-cols-3 md:gap-x-7 md:gap-y-10 xl:gap-x-5'

const LEGEND = 'mb-3.5 flex w-full items-baseline justify-between font-mono text-[11px] font-medium tracking-[0.08em] text-ink uppercase'

function Group({ title, picked, children }: { title: string; picked?: number; children: ReactNode }) {
  return (
    <div className="border-t border-line py-6 first:border-t-0">
      <fieldset>
        <legend className={LEGEND}>
          {title}
          {!!picked && <span className="font-normal text-cherry normal-case tracking-normal">{picked} selected</span>}
        </legend>
        {children}
      </fieldset>
    </div>
  )
}

function FilterPanel({
  params,
  origins,
  count,
  toggle,
  setValue,
}: {
  params: URLSearchParams
  origins: string[]
  count: (key: string, value: string) => number
  toggle: (key: string, value: string) => void
  setValue: (key: string, value: string) => void
}) {
  const on = (key: string, value: string) => params.getAll(key).includes(value)
  const picked = (key: string) => params.getAll(key).length

  return (
    <div className="flex flex-col">
      <Group title="Flavour" picked={picked('flavor')}>
        <div className="grid grid-cols-2 gap-2">
          {FLAVORS.map((f) => {
            const n = count('flavor', f.family)
            const active = on('flavor', f.family)
            const none = !n && !active
            return (
              <button
                key={f.family}
                type="button"
                aria-pressed={active}
                disabled={none}
                onClick={() => toggle('flavor', f.family)}
                className={`flex min-h-12 items-center justify-between gap-1 rounded-lg px-2.5 py-2 text-left text-[13px] leading-tight font-medium whitespace-nowrap transition-opacity lg:max-xl:whitespace-normal duration-150 ${
                  none ? 'border border-dashed border-line-strong text-ash' : `text-ink ${f.bg}`
                } ${
                  active ? 'outline-2 outline-offset-2 outline-cream focus-visible:outline-ring' : 'hover:opacity-90'
                }`}
              >
                {f.label.replace('-', '\u2011')}
                {active && <Check aria-hidden className="size-3.5 shrink-0" strokeWidth={2.2} />}
              </button>
            )
          })}
        </div>
      </Group>

      <Group title="Origin" picked={picked('origin')}>
        <div className="flex flex-wrap gap-2">
          {!origins.length && Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-11 w-24 rounded-full bg-sand" />)}
          {origins.map((o) => {
            const n = count('origin', o)
            const active = on('origin', o)
            return (
              <button
                key={o}
                type="button"
                aria-pressed={active}
                disabled={!n && !active}
                onClick={() => toggle('origin', o)}
                className="flex h-11 items-center rounded-full border border-line-strong px-3.5 text-sm hover:border-ink disabled:opacity-35 disabled:hover:border-line-strong aria-pressed:border-ink aria-pressed:bg-ink/14 aria-pressed:ring-1 aria-pressed:ring-ink aria-pressed:ring-inset"
              >
                {o}
              </button>
            )
          })}
        </div>
      </Group>

      <Group title="Process" picked={picked('process')}>
        <div className="grid grid-cols-2 gap-x-3">
          {PROCESSES.map((pr) => {
            const n = count('process', pr)
            const active = on('process', pr)
            return (
              <label
                key={pr}
                className={`flex min-h-11 cursor-pointer items-center gap-3 text-[15px] has-disabled:cursor-default has-disabled:opacity-35`}
              >
                <input
                  type="checkbox"
                  checked={active}
                  disabled={!n && !active}
                  onChange={() => toggle('process', pr)}
                  className="size-[18px] accent-ink"
                />
                {pr}
              </label>
            )
          })}
        </div>
        <details className="group/terms mt-2 text-[13px] leading-[1.6] text-ink-2">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 font-medium text-ink [&::-webkit-details-marker]:hidden">
            What do these mean?
            <ChevronDown aria-hidden className="size-4 transition-transform duration-150 group-open/terms:rotate-180" strokeWidth={1.6} />
          </summary>
          <dl className="flex flex-col gap-2 pt-1">
            {PROCESS_TERMS.map((t) => (
              <div key={t.term}>
                <dt className="inline font-medium text-ink">{t.term}: </dt>
                <dd className="inline">{t.text}</dd>
              </div>
            ))}
          </dl>
        </details>
      </Group>

      <Group title="Price">
        <div className="flex items-end gap-2">
          {(['min', 'max'] as const).map((k, i) => (
            <Fragment key={k}>
              {i === 1 && <span aria-hidden className="pb-3 text-ash">–</span>}
              <label className="flex flex-1 flex-col gap-1.5 text-xs text-ash">
                {k === 'min' ? 'From' : 'Up to'} (Rp)
                <Input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1000}
                  placeholder={k === 'min' ? '0' : '500000'}
                  value={params.get(k) ?? ''}
                  onChange={(e) => setValue(k, e.target.value)}
                  className="h-11 bg-paper px-3 font-mono text-sm tabular-nums"
                />
              </label>
            </Fragment>
          ))}
        </div>
        <p className="mt-2.5 text-[13px] text-ash">Compares 200 g bags.</p>
      </Group>
    </div>
  )
}
