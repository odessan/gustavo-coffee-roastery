import { useEffect, useState, type ReactNode } from 'react'
import { PageLoad } from '@/components/admin/form-parts'
import { Link } from 'react-router'
import { Plus, X } from 'lucide-react'
import { SampleChip, Thumb } from '@/components/admin/order-parts'
import { useAdminOrders } from '@/components/admin/orders-provider'
import { useAdminProducts } from '@/components/admin/products-provider'
import { Select } from '@/components/admin/select'
import { Input } from '@/components/ui/input'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { btnGhost, btnInk, fieldClass, pillBtn, plural, roastSheet, whenPlaced } from '@/lib/admin'
import { origin, restockIntent, SIZES, STOCK_LEVEL, stockLevel, stockPill, stockTotal, tracked } from '@/lib/admin-products'
import { useAdminTitle, useLast, useUrlFilters } from '@/lib/admin-route'
import { useSheetHistory } from '@/lib/nav'
import { useMedia } from '@/lib/use-media'
import { cn } from '@/lib/utils'
import type { AdminProduct, Size, StockEntry } from '@/types'

const SHOW = [
  ['all', 'All'],
  ['restock', 'Need restock'],
  ['out', 'Sold out'],
] as const

const shows = (p: AdminProduct, show: string) => {
  const level = stockLevel(p)
  return show === 'all' || (show === 'restock' ? level === 'low' || level === 'out' : level === 'out')
}

const EMPTY: Record<string, string> = {
  restock: 'Nothing needs restocking. Every coffee has more than its low-stock alert.',
  out: 'Nothing is sold out.',
}

const REASONS = {
  add: ['Roast batch packed', 'Count correction', 'Returned by customer'],
  remove: ['Count correction', 'Damaged or stale', 'Cupping and samples', 'Wholesale order'],
}
const BY = ' by Store admin'

type Dir = keyof typeof REASONS
type Draft = { slug: string; batch: boolean; size: Size; dir: Dir; qty: string; reason: string; qtys: Partial<Record<Size, string>> }

const onSizes = (p: AdminProduct) => SIZES.filter((s) => p.sizes[s].on)
const isWhole = (v: string | undefined) => !!v && /^\d+$/.test(v)
const bags = (v: string | undefined) => (isWhole(v) ? Number(v) : 0)
const badBags = (v: string | undefined, min: number) => !!v && (!isWhole(v) || Number(v) < min)
const defaultSize = (p: AdminProduct) => (onSizes(p).includes(p.listed) ? p.listed : (onSizes(p)[0] ?? '200g'))
const draftFor = (p: AdminProduct, batch: boolean): Draft => ({ slug: p.slug, batch, size: defaultSize(p), dir: 'add', qty: '', reason: REASONS.add[0], qtys: {} })

const card = 'rounded-[4px] border bg-paper'

export function InventoryPage() {
  const { products, history, loadError, retry } = useAdminProducts()
  useAdminTitle('Inventory')
  if (!products || !history) return <PageLoad error={loadError} onRetry={retry} />
  return <Inventory products={products} history={history} />
}

type ViewProps = { all: AdminProduct[]; rows: AdminProduct[]; show: string; filters: ReactNode; history: StockEntry[]; onAdjust: (p: AdminProduct) => void; onBatch: () => void }

function Inventory({ products, history }: { products: AdminProduct[]; history: StockEntry[] }) {
  const wide = useMedia('(min-width: 768px)')
  const all = tracked(products)
  const [draft, setDraft] = useState<Draft | undefined>(() => {
    const p = all.find((x) => x.slug === restockIntent.slug)
    return p && draftFor(p, true)
  })
  useEffect(() => {
    restockIntent.slug = undefined
  }, [])
  const { params, set } = useUrlFilters()
  const show = params.get('show') ?? 'all'
  const rows = all.filter((p) => shows(p, show))

  const filters = (
    <div role="group" aria-label="Show" className="flex gap-2 max-md:-mx-6 max-md:overflow-x-auto max-md:px-6 max-md:[scrollbar-width:none] md:flex-wrap">
      {SHOW.map(([id, label]) => (
        <button key={id} type="button" aria-pressed={show === id} onClick={() => set('show', id, 'all')} className={pillBtn}>
          {label}
          <span className="font-mono text-xs opacity-70">{all.filter((p) => shows(p, id)).length}</span>
        </button>
      ))}
    </div>
  )
  const props: ViewProps = {
    all,
    rows,
    show,
    filters,
    history,
    onAdjust: (p) => setDraft(draftFor(p, false)),
    onBatch: () => all[0] && setDraft(draftFor(all[0], true)),
  }

  return (
    <>
      {wide ? <DesktopInventory {...props} drafts={products.filter((p) => p.status === 'draft')} /> : <PhoneInventory {...props} />}
      <AdjustPanel draft={draft} setDraft={setDraft} products={all} wide={wide} />
    </>
  )
}

function summary(all: AdminProduct[]) {
  return {
    bags: all.reduce((n, p) => n + (stockTotal(p) ?? 0), 0),
    restock: all.filter((p) => shows(p, 'restock')).length,
    empty: all.reduce((n, p) => n + onSizes(p).filter((s) => (p.sizes[s].stock ?? 1) <= 0).length, 0),
  }
}

function LevelPill({ p }: { p: AdminProduct }) {
  const level = stockLevel(p)
  if (!level) return <span className="font-mono text-xs text-ash">[Stock count]</span>
  return <span className={cn(stockPill, STOCK_LEVEL[level].pill)}>{STOCK_LEVEL[level].label}</span>
}

function count(p: AdminProduct, s: Size) {
  const z = p.sizes[s]
  if (!z.on) return { text: '–', sr: `${s} not sold`, empty: false }
  if (z.stock === undefined) return { text: '–', sr: `${s} not counted`, empty: false }
  return { text: String(z.stock), sr: `${z.stock === 1 ? 'bag' : 'bags'} of ${s}${z.stock <= 0 ? ', empty' : ''}`, empty: z.stock <= 0 }
}

function StockRule() {
  return <p className="text-[13px] text-ink-2">Stock leaves when an order is paid and comes back if it’s cancelled. Below zero: paid orders need more bags.</p>
}

function DesktopInventory({ all, rows, show, filters, history, onAdjust, onBatch, drafts }: ViewProps & { drafts: AdminProduct[] }) {
  const { orders } = useAdminOrders()
  const s = summary(all)
  const toPack = orders && roastSheet(orders).bags
  const stats = [
    { label: 'Bags on hand', value: String(s.bags), note: `${plural(all.length, 'coffee')}, all sizes` },
    { label: 'Need restock', value: plural(s.restock, 'coffee'), note: 'At or under their low-stock alert', alert: s.restock > 0 },
    { label: 'Empty sizes', value: String(s.empty), note: 'Shown as “Sold out” on the shop' },
  ]
  const cols = 'grid grid-cols-[minmax(220px,1fr)_repeat(4,64px)_72px_120px_96px] items-center gap-4 px-6'

  return (
    <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-7 px-[clamp(20px,4vw,56px)] pt-11 pb-30">
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div className="flex flex-col gap-2.5">
          <nav aria-label="Breadcrumb" className="text-sm text-ash">
            <Link to="/" className="text-ash underline underline-offset-3 hover:text-ink">
              Admin
            </Link>{' '}
            / Catalogue
          </nav>
          <h1 className="text-[44px] leading-[1.05]">Inventory</h1>
          <p className="text-base text-ink-2">Roasted bags on hand, by size.</p>
          <StockRule />
        </div>
        <div className="flex items-center gap-3">
          <SampleChip>Sample stock</SampleChip>
          <button type="button" data-batch onClick={onBatch} className={btnInk}>
            <Plus className="size-[18px]" />
            Log roast batch
          </button>
        </div>
      </header>

      <section aria-label="Stock summary" className={cn(card, 'grid grid-cols-2 xl:grid-cols-4')}>
        {stats.map((k, i) => (
          <div key={k.label} className={cn('flex flex-col gap-1.5 px-6 py-5', i % 2 && 'border-l', i > 1 && 'max-xl:border-t', i === 2 && 'xl:border-l')}>
            <span className="text-[13px] text-ink-2">{k.label}</span>
            <span className={cn('font-heading text-[26px] leading-[1.1] tracking-[-0.025em]', k.alert && 'text-cherry')}>{k.value}</span>
            <span className="text-[13px] text-ash">{k.note}</span>
          </div>
        ))}
        <Link to="/" className="flex flex-col gap-1.5 border-l px-6 py-5 transition-colors duration-150 hover:bg-stone max-xl:border-t">
          <span className="text-[13px] text-ink-2">To pack today</span>
          <span className="font-heading text-[26px] leading-[1.1] tracking-[-0.025em]">{toPack === undefined ? '–' : plural(toPack, 'bag')}</span>
          <span className="text-[13px] text-cherry underline underline-offset-3">Open the roast sheet</span>
        </Link>
      </section>

      <section aria-labelledby="st-h" className={cn(card, 'min-w-0')}>
        <div className="flex flex-wrap items-center justify-between gap-4 border-b px-6 py-4">
          <h2 id="st-h" className="text-[22px]">
            Stock by size
          </h2>
          {filters}
        </div>
        {rows.length === 0 ? (
          <p role="status" className="px-6 py-14 text-center text-ink-2">
            {EMPTY[show] ?? 'No coffees are tracked yet. Publish a coffee to count its stock here.'}
          </p>
        ) : (
          <div className="relative overflow-x-auto">
            <div role="table" aria-labelledby="st-h" className="min-w-[860px]">
              <div role="row" className={cn(cols, 'label border-b py-3')}>
                <span role="columnheader">Coffee</span>
                {SIZES.map((z) => (
                  <span key={z} role="columnheader" className="text-right">
                    {z}
                  </span>
                ))}
                <span role="columnheader" className="text-right">
                  Total
                </span>
                <span role="columnheader">Status</span>
                <span role="columnheader">
                  <span className="sr-only">Actions</span>
                </span>
              </div>
              {rows.map((p) => (
                <div key={p.slug} role="row" className={cn(cols, 'border-b border-sand py-3 transition-colors duration-150 last:border-b-0 hover:bg-stone')}>
                  <div role="cell" className="relative flex min-w-0 items-center gap-3.5">
                    {p.image ? <Thumb src={p.image} className="size-11" /> : <span className="size-11 shrink-0 rounded-[4px] border border-dashed border-line-strong bg-sand" />}
                    <span className="flex min-w-0 flex-col">
                      <Link to={`/products/${p.slug}`} className="truncate font-semibold text-ink after:absolute after:inset-0 hover:underline hover:underline-offset-3">
                        {p.name}
                      </Link>
                      <span className="truncate text-[13px] text-ash">{origin(p) || '[Origin]'}</span>
                    </span>
                  </div>
                  {SIZES.map((z) => {
                    const c = count(p, z)
                    return (
                      <span key={z} role="cell" className={cn('text-right font-mono text-[15px]', c.empty ? 'font-semibold text-cherry' : c.text === '–' && 'text-ash')}>
                        {c.text}
                        <span className="sr-only"> {c.sr}</span>
                      </span>
                    )
                  })}
                  <span role="cell" className="text-right font-mono text-[15px] font-medium">
                    {stockTotal(p) ?? '–'}
                  </span>
                  <span role="cell">
                    <LevelPill p={p} />
                  </span>
                  <span role="cell" className="text-right">
                    <button type="button" data-adjust={p.slug} aria-haspopup="dialog" onClick={() => onAdjust(p)} className={cn(btnGhost, 'px-3.5')}>
                      Adjust<span className="sr-only"> stock for {p.name}</span>
                    </button>
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
        <p className="border-t px-6 py-4 text-[13px] text-ash">
          Totals count bags of every size together.
          {drafts.length > 0 && ` Drafts like ${drafts[0].name} aren’t listed here until they go live.`}
        </p>
      </section>

      <History history={history} />
    </div>
  )
}

function PhoneInventory({ all, rows, show, filters, history, onAdjust, onBatch }: ViewProps) {
  const s = summary(all)
  return (
    <div className="flex flex-col gap-4 pt-6">
      <div className="flex flex-wrap items-center justify-between gap-3 px-6">
        <h1 className="text-4xl leading-[1.1]">Inventory</h1>
        <button type="button" data-batch onClick={onBatch} className={cn(btnInk, 'px-4')}>
          <Plus className="size-4" />
          Log roast batch
        </button>
      </div>
      <div className="flex flex-col items-start gap-2 px-6">
        <SampleChip>Sample stock</SampleChip>
        <StockRule />
      </div>
      <section aria-label="Stock summary" className={cn(card, 'mx-4 grid grid-cols-3')}>
        {[
          [s.bags, 'bags on hand'],
          [s.restock, 'to restock'],
          [s.empty, 'empty sizes'],
        ].map(([n, label], i) => (
          <div key={label} className={cn('flex flex-col gap-0.5 p-3.5', i && 'border-l')}>
            <span className={cn('font-heading text-2xl tracking-[-0.025em]', label === 'to restock' && Number(n) > 0 && 'text-cherry')}>{n}</span>
            <span className="text-[13px] text-ink-2">{label}</span>
          </div>
        ))}
      </section>
      <div className="px-6">{filters}</div>
      {rows.length === 0 ? (
        <p role="status" className="mx-4 rounded-[4px] border border-dashed border-line-strong px-5 py-7 text-center text-ink-2">
          {EMPTY[show] ?? 'No coffees are tracked yet.'}
        </p>
      ) : (
        <ul className="flex flex-col gap-2.5 px-4">
          {rows.map((p) => (
            <li key={p.slug} className={cn(card, 'flex flex-col gap-3 p-3.5')}>
              <div className="flex items-center gap-3">
                {p.image ? <Thumb src={p.image} className="size-14" /> : <span className="size-14 shrink-0 rounded-[4px] border border-dashed border-line-strong bg-sand" />}
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="leading-tight font-semibold">{p.name}</span>
                  <span className="flex flex-wrap items-center gap-2">
                    {stockTotal(p) !== undefined && <span className="font-mono text-[13px] font-medium">{plural(stockTotal(p)!, 'bag')}</span>}
                    <LevelPill p={p} />
                  </span>
                </div>
                <button type="button" data-adjust={p.slug} aria-haspopup="dialog" onClick={() => onAdjust(p)} className={cn(btnGhost, 'shrink-0 px-3 text-[13px]')}>
                  Adjust<span className="sr-only"> stock for {p.name}</span>
                </button>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {SIZES.map((z) => {
                  const c = count(p, z)
                  return (
                    <div key={z} className={cn('flex flex-col items-center gap-0.5 rounded-[4px] border px-1 py-2', c.empty ? 'border-dashed border-cherry bg-paper' : 'border-stone bg-stone')}>
                      <span aria-hidden="true" className="font-mono text-xs text-ink-2">
                        {z}
                      </span>
                      <span className={cn('font-mono text-base font-medium', c.empty ? 'text-cherry' : c.text === '–' && 'text-ash')}>
                        {c.text}
                        <span className="sr-only"> {c.sr}</span>
                      </span>
                    </div>
                  )
                })}
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="px-6 pt-6">
        <History history={history} phone />
      </div>
    </div>
  )
}

const LATEST = 20

function History({ history, phone }: { history: StockEntry[]; phone?: boolean }) {
  const shown = history.slice(0, LATEST)
  return (
    <section aria-labelledby="hi-h" className={cn('flex flex-col', !phone && cn(card, 'p-7'))}>
      <h2 id="hi-h" className="pb-3 text-[22px]">
        Stock history
      </h2>
      {shown.length === 0 ? (
        <p className="border-t border-sand py-4 text-ink-2">No stock changes yet.</p>
      ) : (
        <ol>
          {shown.map((e) => (
            <li key={e.id} className="grid grid-cols-[76px_minmax(0,1fr)_auto] items-baseline gap-3 border-t border-sand py-3.5 md:grid-cols-[120px_minmax(0,1fr)_auto] md:gap-4">
              <span className="font-mono text-xs text-ash">{whenPlaced(e.at)}</span>
              <span className="flex min-w-0 flex-col">
                <span>
                  <strong className="font-semibold">{e.name}</strong> <span className="font-mono text-sm">{e.size}</span>
                </span>
                <span className="text-[13px] text-ink-2">{e.reason}</span>
              </span>
              <span className={cn('text-right font-mono text-[15px] font-semibold', e.delta > 0 ? 'text-ink' : 'text-ink-2')}>
                {e.delta > 0 ? '+' : '−'}
                {Math.abs(e.delta)}
                <span className="sr-only"> {Math.abs(e.delta) === 1 ? 'bag' : 'bags'}</span>
              </span>
            </li>
          ))}
        </ol>
      )}
      {history.length > shown.length && (
        <p className="border-t border-sand pt-3 text-[13px] text-ash">
          Showing the latest {LATEST} of {history.length} changes.
        </p>
      )}
    </section>
  )
}

const seg = 'flex gap-0.5 rounded-[4px] bg-sand p-0.5'
const segBtn =
  'min-h-11 flex-1 rounded-[3px] px-3 text-sm font-medium text-ink-2 aria-pressed:bg-paper aria-pressed:font-semibold aria-pressed:text-ink aria-pressed:shadow-[0_0_0_1px] aria-pressed:shadow-line'
const selectClass = 'h-12 rounded-[4px] border border-line-strong bg-paper px-3.5 text-base text-ink'
const fieldLabel = 'text-sm font-semibold'

function AdjustPanel({ draft, setDraft, products, wide }: { draft?: Draft; setDraft: (d?: Draft) => void; products: AdminProduct[]; wide: boolean }) {
  const { adjust } = useAdminProducts()
  const sheet = useSheetHistory(!!draft, (o) => !o && setDraft(undefined))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const d = useLast(draft)
  const p = d && products.find((x) => x.slug === d.slug)

  return (
    <Sheet open={!!draft} onOpenChange={sheet.onOpenChange}>
      <SheetContent
        side={wide ? 'right' : 'bottom'}
        showCloseButton={false}
        aria-describedby={undefined}
        onOpenAutoFocus={() => {
          setError('')
          sheet.onOpenAutoFocus()
        }}
        onCloseAutoFocus={(e) => {
          sheet.onCloseAutoFocus(e)
          if (e.defaultPrevented || !d) return
          e.preventDefault()
          ;(document.querySelector<HTMLElement>(`[data-adjust="${d.slug}"]`) ?? document.querySelector<HTMLElement>('[data-batch]'))?.focus()
        }}
        className={cn(
          'admin gap-0 border-0 bg-paper p-0 text-[15px]',
          wide ? 'w-full elevation-panel sm:max-w-[440px]' : 'max-h-[92dvh] rounded-t-xl elevation-sheet',
        )}
      >
        {d && p && (
          <AdjustForm
            d={d}
            p={p}
            products={products}
            wide={wide}
            error={error}
            busy={busy}
            onChange={(patch) => {
              setError('')
              setDraft({ ...d, ...patch })
            }}
            onClose={() => sheet.close()}
            onSave={async (moves, reason, message) => {
              setBusy(true)
              try {
                await adjust(moves, reason, message)
                sheet.close()
              } catch (e) {
                setError(e instanceof Error ? e.message : 'Could not save. Try again.')
              } finally {
                setBusy(false)
              }
            }}
          />
        )}
      </SheetContent>
    </Sheet>
  )
}

type FormProps = {
  d: Draft
  p: AdminProduct
  products: AdminProduct[]
  wide: boolean
  error: string
  busy: boolean
  onChange: (patch: Partial<Draft>) => void
  onClose: () => void
  onSave: (moves: { slug: string; size: Size; delta: number }[], reason: string, message: string) => void
}

function AdjustForm({ d, p, products, wide, error, busy, onChange, onClose, onSave }: FormProps) {
  const sizes = onSizes(p)
  const before = p.sizes[d.size].stock ?? 0
  const q = bags(d.qty)
  const qtyBad = badBags(d.qty, 1)
  const tooMany = !qtyBad && d.dir === 'remove' && q > before
  const after = d.dir === 'add' ? before + q : before - q
  const batchTotal = sizes.reduce((n, s) => n + bags(d.qtys[s]), 0)
  const badSizes = sizes.filter((s) => badBags(d.qtys[s], 0))
  const can = !busy && (d.batch ? !badSizes.length && batchTotal > 0 : !qtyBad && q > 0 && !tooMany)
  const qtyError = qtyBad
    ? 'Enter a whole number of bags, 1 or more.'
    : tooMany && before <= 0
      ? `No ${d.size} bags on hand to remove.`
      : tooMany && `Only ${plural(before, 'bag')} of ${d.size} on hand. Remove ${Math.max(0, before)} or fewer, or count the shelf first.`

  const save = () => {
    if (!can) return
    if (d.batch)
      onSave(
        sizes.map((s) => ({ slug: p.slug, size: s, delta: bags(d.qtys[s]) })).filter((m) => m.delta),
        `Roast batch packed${BY}`,
        `${p.name}: ${plural(batchTotal, 'bag')} added`,
      )
    else onSave([{ slug: p.slug, size: d.size, delta: after - before }], d.reason + BY, `${p.name} ${d.size} now ${plural(after, 'bag')}`)
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        save()
      }}
      className="flex min-h-0 flex-1 flex-col"
    >
      {!wide && <span aria-hidden="true" className="mx-auto mt-2 h-1 w-10 rounded-full bg-line-strong" />}
      <div className={cn('flex items-start justify-between gap-3 border-b pr-4', wide ? 'py-5 pl-7' : 'py-3 pl-5')}>
        <div className="flex flex-col gap-1 pt-1">
          <SheetTitle className="text-[28px] leading-tight font-semibold tracking-tight">{d.batch ? 'Log roast batch' : 'Adjust stock'}</SheetTitle>
          <span className="text-sm text-ink-2">{p.name}</span>
        </div>
        <button type="button" aria-label="Close (Esc)" onClick={onClose} className="flex size-11 shrink-0 items-center justify-center rounded-[4px] border hover:bg-sand">
          <X className="size-5" />
        </button>
      </div>

      <div className={cn('flex flex-1 flex-col gap-5 overflow-y-auto py-6', wide ? 'px-7' : 'px-5')}>
        <label className="flex flex-col gap-2">
          <span className={fieldLabel}>Coffee</span>
          <Select
            block
            value={d.slug}
            onChange={(e) => {
              const next = products.find((x) => x.slug === e.target.value)!
              onChange({ slug: next.slug, size: onSizes(next).includes(d.size) ? d.size : defaultSize(next), qtys: {} })
            }}
            className={selectClass}
          >
            {products.map((x) => (
              <option key={x.slug} value={x.slug}>
                {x.name}
              </option>
            ))}
          </Select>
        </label>

        {d.batch ? (
          <fieldset className="flex flex-col">
            <legend className={cn(fieldLabel, 'pb-2')}>Bags packed from this batch</legend>
            <div className="grid grid-cols-2 gap-3">
              {sizes.map((s) => (
                <label key={s} className="flex flex-col gap-1.5">
                  <span className="font-mono text-sm text-ink-2">
                    {s}
                    <span className="sr-only"> bags</span>
                  </span>
                  <Input
                    type="number"
                    min={0}
                    inputMode="numeric"
                    placeholder="0"
                    value={d.qtys[s] ?? ''}
                    onChange={(e) => onChange({ qtys: { ...d.qtys, [s]: e.target.value } })}
                    aria-invalid={badSizes.includes(s)}
                    aria-describedby="batch-err"
                    className={cn(fieldClass, 'font-mono')}
                  />
                </label>
              ))}
            </div>
            <p id="batch-err" aria-live="polite" className="pt-2 text-sm text-cherry empty:pt-0">
              {badSizes.length > 0 && 'Use whole numbers of bags, 0 or more.'}
            </p>
          </fieldset>
        ) : (
          <>
            <div className="flex flex-col gap-2">
              <span id="sz-l" className={fieldLabel}>
                Size
              </span>
              <div role="group" aria-labelledby="sz-l" className={seg}>
                {sizes.map((s) => (
                  <button key={s} type="button" aria-pressed={d.size === s} onClick={() => onChange({ size: s })} className={cn(segBtn, 'font-mono')}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <span id="dir-l" className={fieldLabel}>
                Change
              </span>
              <div className="flex gap-3">
                <div role="group" aria-labelledby="dir-l" className={cn(seg, 'flex-1')}>
                  {(['add', 'remove'] as const).map((dir) => (
                    <button key={dir} type="button" aria-pressed={d.dir === dir} onClick={() => onChange({ dir, reason: REASONS[dir][0] })} className={segBtn}>
                      {dir === 'add' ? 'Add' : 'Remove'}
                    </button>
                  ))}
                </div>
                <Input
                  type="number"
                  min={1}
                  inputMode="numeric"
                  placeholder="Bags"
                  aria-label="Number of bags"
                  value={d.qty}
                  onChange={(e) => onChange({ qty: e.target.value })}
                  aria-invalid={!!qtyError}
                  aria-describedby="qty-err"
                  className={cn(fieldClass, 'w-28 font-mono')}
                />
              </div>
              <p id="qty-err" aria-live="polite" className="text-sm text-cherry empty:-mt-2">
                {qtyError}
              </p>
            </div>
            <label className="flex flex-col gap-2">
              <span className={fieldLabel}>Reason</span>
              <Select block value={d.reason} onChange={(e) => onChange({ reason: e.target.value })} className={selectClass}>
                {REASONS[d.dir].map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </Select>
            </label>
          </>
        )}

        <div className="flex items-center justify-between gap-3 rounded-[4px] bg-stone px-4 py-3.5">
          <span className="text-sm text-ink-2">{d.batch ? 'Adds to stock' : `${d.size} after saving`}</span>
          <span className="font-mono text-base font-semibold">{d.batch ? plural(batchTotal, 'bag') : `${before} → ${plural(after, 'bag')}`}</span>
        </div>
        {error && (
          <p role="alert" className="text-sm text-cherry">
            {error}
          </p>
        )}
      </div>

      <div className={cn('flex gap-3 border-t pt-4 pb-[max(20px,env(safe-area-inset-bottom))]', wide ? 'px-7' : 'px-5')}>
        <button type="button" onClick={onClose} className={cn(btnGhost, 'min-h-12 flex-1')}>
          Cancel
        </button>
        <button type="submit" disabled={!can} className={cn(btnInk, 'min-h-12 flex-[2]')}>
          {d.batch ? `Add ${plural(batchTotal, 'bag')}` : `${d.dir === 'add' ? 'Add' : 'Remove'} ${plural(q, 'bag')}`}
        </button>
      </div>
    </form>
  )
}
