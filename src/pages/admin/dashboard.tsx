import { useState } from 'react'
import { Link } from 'react-router'
import { Check, Package, Plus, Printer, ShoppingBag, Truck, X, type LucideIcon } from 'lucide-react'
import { SampleChip, Thumb } from '@/components/admin/order-parts'
import { useAdminOrders } from '@/components/admin/orders-provider'
import { useAdminProducts } from '@/components/admin/products-provider'
import { ADMIN_FLOW, bagCount, btnGhost, btnInk, grindShort, itemsTotal, kg, live, plural, roastSheet, whenPlaced, type RoastLine } from '@/lib/admin'
import { restockIntent, shelfLabel, STOCK_LEVEL, stockLevel, stockPill, stockTotal, tracked } from '@/lib/admin-products'
import { useAdminTitle } from '@/lib/admin-route'
import { formatIDR } from '@/lib/format'
import { useMedia } from '@/lib/use-media'
import { cn } from '@/lib/utils'
import type { AdminOrder, AdminOrderStatus, AdminProduct } from '@/types'

const DAY = 86_400_000
const card = 'rounded-[4px] border bg-paper'
const link = 'font-medium text-cherry underline underline-offset-3 hover:text-ink'

const today = () => new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })

export function DashboardPage() {
  const { orders } = useAdminOrders()
  const wide = useMedia('(min-width: 768px)')
  useAdminTitle('Roast day')
  if (!orders) return null
  return wide ? <DesktopDashboard orders={live(orders)} /> : <PhoneDashboard orders={live(orders)} />
}

function useRoastTicks(rows: RoastLine[]) {
  const { ticks, setTicks } = useAdminOrders()
  const isDone = (r: RoastLine) => r.keys.every((k) => ticks[k])
  return {
    isDone,
    toggle: (r: RoastLine) => setTicks(r.keys, !isDone(r)),
    bagged: rows.filter(isDone).reduce((n, r) => n + r.n, 0),
  }
}

function DesktopDashboard({ orders }: { orders: AdminOrder[] }) {
  const sheet = roastSheet(orders)
  const { isDone, toggle, bagged } = useRoastTicks(sheet.rows)
  const { products } = useAdminProducts()
  const cols =
    'grid grid-cols-[minmax(0,1fr)_44px_104px_80px] items-center gap-4 @min-[760px]:grid-cols-[minmax(220px,2fr)_72px_120px_64px_120px_minmax(110px,1fr)] @min-[760px]:gap-5'
  const wideOnly = 'hidden @min-[760px]:block'

  return (
    <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-8 px-[clamp(20px,4vw,56px)] pt-11 pb-18">
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div className="flex flex-col gap-2.5">
          <h1 className="text-5xl leading-[1.05]">Roast day</h1>
          <p className="text-base text-ink-2">
            {today()}.{' '}
            {sheet.bags ? (
              <>
                <strong className="font-semibold text-ink">{plural(sheet.bags, 'bag')}</strong> to roast and pack for {plural(sheet.orders, 'paid order')}.
              </>
            ) : (
              'Nothing paid is waiting to be packed.'
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SampleChip>Sample orders</SampleChip>
          <Link to="/admin/products/new" className={btnGhost}>
            <Plus className="size-[18px]" />
            Add coffee
          </Link>
          <Link to="/admin/roast-sheet" className={btnInk}>
            <Printer className="size-[18px]" />
            Print roast sheet
          </Link>
        </div>
      </header>

      {sheet.rows.length === 0 ? (
        <EmptySheet />
      ) : (
        <section aria-labelledby="rs-h" className={cn(card, 'flex flex-col gap-5 px-8 pt-8 pb-7')}>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-col gap-1.5">
              <h2 id="rs-h" className="text-[30px] leading-[1.1]">
                Roast sheet
              </h2>
              <p className="text-ink-2">Every bag in paid orders, by coffee, size and grind. Tick a line once it’s bagged.</p>
            </div>
            <SheetTotals bags={sheet.bags} grams={sheet.grams} orders={sheet.orders} />
          </div>

          <div className="@container">
            <div role="table" aria-label="Roast sheet">
              <div role="row" className={cn(cols, 'label pb-2.5')}>
                <span role="columnheader">Coffee</span>
                <span role="columnheader" className={wideOnly}>
                  Size
                </span>
                <span role="columnheader" className={wideOnly}>
                  Grind
                </span>
                <span role="columnheader" className="text-right">
                  Bags
                </span>
                <span role="columnheader" className="text-right">
                  Stock left
                </span>
                <span role="columnheader">For order</span>
              </div>
              {sheet.rows.map((r) => {
                const done = isDone(r)
                return (
                  <div key={r.keys[0]} role="row" className={cn(cols, 'border-t border-sand py-3 transition-colors duration-150 hover:bg-stone')}>
                    <label role="cell" className="flex min-h-11 cursor-pointer items-center gap-3.5">
                      <input type="checkbox" checked={done} onChange={() => toggle(r)} className="size-5 shrink-0 accent-ink" />
                      <Thumb src={r.image} className="size-11" />
                      <span className={cn('text-base font-semibold', done && 'text-ash line-through')}>
                        {r.name}
                        <span className="block text-[13px] font-normal text-ink-2 @min-[760px]:sr-only">
                          <span className="font-mono">{r.size}</span> · {grindShort(r.grind)}
                        </span>
                      </span>
                    </label>
                    <span role="cell" className={cn(wideOnly, 'font-mono text-sm')}>
                      {r.size}
                    </span>
                    <span role="cell" className={cn(wideOnly, 'text-sm text-ink-2')}>
                      {grindShort(r.grind)}
                    </span>
                    <span role="cell" className="text-right font-mono text-lg font-medium">
                      ×{r.n}
                    </span>
                    <span role="cell" className="text-right font-mono text-[13px] text-ash">
                      {shelfLabel(products, r.slug, r.size)}
                    </span>
                    <span role="cell" className="flex flex-wrap gap-x-3">
                      {r.orderIds.map((id) => (
                        <Link key={id} to={`/admin/orders/${id}`} className={cn(link, 'hit relative font-mono text-[13px]')}>
                          {id}
                        </Link>
                      ))}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t pt-4">
            <div className="flex flex-[1_1_320px] flex-wrap items-center gap-3.5">
              <div aria-hidden="true" className="h-1.5 w-40 overflow-hidden rounded-full bg-sand">
                <div
                  className="h-full rounded-full bg-ink transition-[width] duration-300 motion-reduce:transition-none"
                  style={{ width: `${Math.round((bagged / sheet.bags) * 100)}%` }}
                />
              </div>
              <span role="status" className="text-sm text-ink-2">
                <strong className="font-mono font-medium text-ink">
                  {bagged} of {sheet.bags}
                </strong>{' '}
                bags bagged
              </span>
              <span className="rounded-[4px] border border-dashed border-line-strong px-2 py-1 text-[13px] text-ash">
                [Client decision: roast to order, or pull from shelf stock]
              </span>
            </div>
            <Link to="/admin/orders?status=paid" className={btnInk}>
              Mark orders packed
            </Link>
          </div>
        </section>
      )}

      <Stats orders={orders} />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <OrdersChart orders={orders} />
        <Restock />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section aria-labelledby="act-h" className={cn(card, 'flex flex-col p-7')}>
          <div className="flex items-baseline justify-between gap-3 pb-3">
            <h2 id="act-h" className="text-[22px]">
              Recent activity
            </h2>
            <Link to="/admin/orders" className={cn(link, 'hit relative text-sm')}>
              All orders
            </Link>
          </div>
          <Activity orders={orders} />
        </section>
        <TopSellers orders={orders} />
      </div>
    </div>
  )
}

function SheetTotals({ bags, grams, orders }: { bags: number; grams: number; orders: number }) {
  const n = 'text-[22px] font-medium text-ink'
  return (
    <p className="flex gap-6 font-mono text-sm text-ink-2">
      <span>
        <strong className={n}>{bags}</strong> {bags === 1 ? 'bag' : 'bags'}
      </span>
      <span>
        <strong className={n}>{kg(grams)}</strong> kg to bag
      </span>
      <span>
        <strong className={n}>{orders}</strong> {orders === 1 ? 'order' : 'orders'}
      </span>
    </p>
  )
}

function EmptySheet() {
  return (
    <section aria-labelledby="rs-h" className={cn(card, 'flex flex-col gap-5 p-6 md:p-8')}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="rs-h" className="text-[30px] leading-[1.1]">
          Roast sheet
        </h2>
        <span className="font-mono text-sm text-ink-2">
          <strong className="text-[22px] font-medium text-ink">0</strong> bags
        </span>
      </div>
      <div className="flex flex-col items-center gap-3 rounded-[4px] border border-dashed border-line-strong px-6 py-10 text-center">
        <Package className="size-8 text-ink-2" strokeWidth={1.5} />
        <h3 className="text-[22px]">Nothing to roast or pack yet</h3>
        <p className="max-w-[420px] text-ink-2">New paid orders show up here, grouped by coffee, size and grind. Good time to roast for the shelf.</p>
        <div className="flex flex-wrap justify-center gap-2.5 pt-2">
          <Link to="/admin/inventory" className={btnInk}>
            Log a roast batch
          </Link>
          <Link to="/admin/orders" className={btnGhost}>
            See recent orders
          </Link>
        </div>
      </div>
    </section>
  )
}

const inLast = (o: AdminOrder, days: number) => Date.now() - Date.parse(o.placedAt) < days * DAY

const needRestock = (products: AdminProduct[] | undefined) =>
  tracked(products ?? [])
    .filter((p) => stockLevel(p) === 'low' || stockLevel(p) === 'out')
    .sort((a, b) => stockTotal(a)! - stockTotal(b)!)

function stats(orders: AdminOrder[], products: AdminProduct[] | undefined) {
  const restock = needRestock(products)
  const out = restock.filter((p) => stockLevel(p) === 'out').length
  const recent = orders.filter((o) => inLast(o, 30))
  const revenue = recent.reduce((n, o) => n + itemsTotal(o), 0)
  const bags = recent.reduce((n, o) => n + bagCount(o), 0)
  const returning = recent.filter((o) => o.customer.orderNumber > 1).length
  return [
    { label: 'Revenue, 30 days', value: formatIDR(revenue), note: 'Coffee only, before shipping' },
    { label: 'Orders', value: String(recent.length), note: `${returning} from returning customers` },
    {
      label: 'Average order',
      value: recent.length ? formatIDR(Math.round(revenue / recent.length)) : '–',
      note: recent.length ? `${(bags / recent.length).toLocaleString('en-US', { maximumFractionDigits: 1 })} bags per order` : '',
    },
    { label: 'Stock alerts', value: plural(restock.length, 'coffee'), note: out ? `${out} sold out` : 'None sold out', alert: restock.length > 0 },
  ]
}

function Stats({ orders }: { orders: AdminOrder[] }) {
  const { products } = useAdminProducts()
  return (
    <section aria-label="Last 30 days" className={cn(card, 'grid grid-cols-2 xl:grid-cols-4')}>
      {stats(orders, products).map((k, i) => (
        <div key={k.label} className={cn('flex flex-col gap-1.5 px-6 py-5', i % 2 && 'border-l', i > 1 && 'max-xl:border-t', i === 2 && 'xl:border-l')}>
          <span className="text-[13px] text-ink-2">{k.label}</span>
          <span className={cn('font-heading text-[26px] leading-[1.1] tracking-[-0.025em]', k.alert && 'text-cherry')}>{k.value}</span>
          <span className="text-[13px] text-ash">{k.note}</span>
        </div>
      ))}
    </section>
  )
}

function OrdersChart({ orders }: { orders: AdminOrder[] }) {
  const [start] = useState(() => new Date(new Date().setHours(0, 0, 0, 0)))
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(start.getTime() - (13 - i) * DAY)
    const v = orders.filter((o) => new Date(o.placedAt).toDateString() === d.toDateString()).length
    return { d, v, today: i === 13 }
  })
  const max = Math.max(1, ...days.map((x) => x.v))
  const total = days.reduce((n, x) => n + x.v, 0)
  const range = `${days[0].d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })} to ${days[13].d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}`

  return (
    <section aria-labelledby="chart-h" className={cn(card, 'flex flex-col gap-6 p-7')}>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="chart-h" className="text-[22px]">
          Orders per day
        </h2>
        <span className="text-sm text-ash">{total} in 14 days</span>
      </div>
      <div role="img" aria-label={`Orders per day from ${range}: ${days.map((x) => x.v).join(', ')}, the last one today.`} className="flex flex-col gap-2.5">
        <div className="flex h-45 items-end gap-2.5 border-b border-line-strong">
          {days.map((x) => (
            <div key={x.d.toISOString()} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
              <span className={cn('font-mono text-[11px]', x.today ? 'text-ink' : 'text-ash')}>{x.v}</span>
              <div className={cn('w-full max-w-9 rounded-t-[3px]', x.today ? 'bg-ink' : 'bg-line-strong')} style={{ height: (x.v / max) * 140 }} />
            </div>
          ))}
        </div>
        <div className="flex gap-2.5">
          {days.map((x) => (
            <span key={x.d.toISOString()} className={cn('flex-1 text-center font-mono text-[11px]', x.today ? 'text-ink' : 'text-ash')}>
              {x.d.getDate()}
            </span>
          ))}
        </div>
        <span className="font-mono text-xs text-ash">Day of the month · today in black</span>
      </div>
    </section>
  )
}

function Restock({ phone }: { phone?: boolean }) {
  const { products } = useAdminProducts()
  const rows = needRestock(products)
  return (
    <section aria-labelledby="att-h" className={cn('flex flex-col gap-3', !phone && cn(card, 'gap-4.5 p-7'))}>
      <div className={cn('flex items-baseline justify-between gap-3', phone && 'px-2')}>
        <h2 id="att-h" className="text-[22px]">
          Restock
        </h2>
        <Link to="/admin/inventory" className={cn(link, 'flex min-h-11 items-center text-sm')}>
          Inventory
        </Link>
      </div>
      {rows.length === 0 ? (
        <p className="rounded-[4px] border border-dashed border-line-strong p-5 text-sm text-ink-2">Nothing to restock. Every coffee is above its low-stock alert.</p>
      ) : (
        <ul className={cn('flex flex-col', phone && 'gap-2')}>
          {rows.map((p) => {
            const level = stockLevel(p)!
            return (
              <li key={p.slug} className={cn('flex items-center gap-3.5', phone ? cn(card, 'py-2.5 pr-2.5 pl-3') : 'border-t border-sand py-3')}>
                {p.image && <Thumb src={p.image} className={phone ? 'size-13' : 'size-11'} />}
                <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
                  <span className="font-semibold">{p.name}</span>
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className={cn(stockPill, STOCK_LEVEL[level].pill)}>{STOCK_LEVEL[level].label}</span>
                    <span className="text-[13px] text-ink-2">{plural(stockTotal(p)!, 'bag')} left, all sizes</span>
                  </span>
                </div>
                <Link to="/admin/inventory" onClick={() => (restockIntent.slug = p.slug)} className={cn(btnGhost, 'shrink-0 px-3.5 text-[13px]')}>
                  Restock<span className="sr-only"> {p.name}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

const EVENT: Record<AdminOrderStatus, { icon: LucideIcon; verb: string }> = {
  pending: { icon: ShoppingBag, verb: 'placed by' },
  paid: { icon: ShoppingBag, verb: 'paid by' },
  packed: { icon: Package, verb: 'packed for' },
  shipped: { icon: Truck, verb: 'shipped to' },
  delivered: { icon: Check, verb: 'delivered to' },
  cancelled: { icon: X, verb: 'cancelled for' },
}

function Activity({ orders, phone }: { orders: AdminOrder[]; phone?: boolean }) {
  const events = orders
    .flatMap((o) => ADMIN_FLOW.filter((s) => o.history[s]).map((s) => ({ o, s, at: o.history[s]! })))
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at) || ADMIN_FLOW.indexOf(b.s) - ADMIN_FLOW.indexOf(a.s))
    .slice(0, phone ? 4 : 6)

  return (
    <ol>
      {events.map(({ o, s, at }) => {
        const Icon = EVENT[s].icon
        const meta =
          s === 'paid'
            ? `${o.lines.map((l) => `${l.name} ${l.size}`).join(', ')} · ${formatIDR(itemsTotal(o))}`
            : s === 'shipped' && o.tracking
              ? `Tracking ${o.tracking}`
              : plural(bagCount(o), 'bag')
        return (
          <li key={o.id + s} className={cn('grid grid-cols-[36px_minmax(0,1fr)_auto] items-start gap-4 py-3.5', phone ? 'border-t' : 'border-t border-sand')}>
            <span className="flex size-9 items-center justify-center rounded-full bg-sand text-ink">
              <Icon className="size-4" strokeWidth={1.75} />
            </span>
            <span className="flex min-w-0 flex-col gap-0.5">
              <span>
                <Link to={`/admin/orders/${o.id}`} className="hit relative font-semibold text-ink underline-offset-3 hover:underline">
                  Order {o.id}
                </Link>{' '}
                {EVENT[s].verb} {o.customer.name}
              </span>
              <span className="text-[13px] text-ash">{meta}</span>
            </span>
            <span className="pt-0.5 font-mono text-xs whitespace-nowrap text-ash">{whenPlaced(at)}</span>
          </li>
        )
      })}
    </ol>
  )
}

function TopSellers({ orders }: { orders: AdminOrder[] }) {
  const agg = new Map<string, { name: string; image: string; bags: number }>()
  for (const l of orders.filter((o) => inLast(o, 30)).flatMap((o) => o.lines)) {
    const row = agg.get(l.slug) ?? { name: l.name, image: l.image, bags: 0 }
    row.bags += l.qty
    agg.set(l.slug, row)
  }
  const top = [...agg.values()].sort((a, b) => b.bags - a.bags || a.name.localeCompare(b.name)).slice(0, 4)
  const max = top[0]?.bags ?? 1

  return (
    <section aria-labelledby="top-h" className={cn(card, 'flex flex-col gap-5 p-7')}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="top-h" className="text-[22px]">
          Top sellers
        </h2>
        <span className="text-[13px] text-ash">bags, 30 days</span>
      </div>
      <ol className="flex flex-col gap-4.5">
        {top.map((t) => (
          <li key={t.name} className="flex items-center gap-3.5">
            <Thumb src={t.image} className="size-11" />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate font-semibold">{t.name}</span>
                <span className="font-mono text-[13px] font-medium">{t.bags}</span>
              </div>
              <div className="h-1 rounded-full bg-sand">
                <div className="h-1 rounded-full bg-ink-2" style={{ width: `${(t.bags / max) * 100}%` }} />
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

function PhoneDashboard({ orders }: { orders: AdminOrder[] }) {
  const sheet = roastSheet(orders)
  const { products } = useAdminProducts()
  return (
    <div className="flex flex-col gap-6 px-4 pt-7 pb-8">
      <div className="flex flex-col gap-2 px-2">
        <h1 className="text-[40px] leading-[1.05]">Roast day</h1>
        <p className="text-ink-2">
          {today()}.{' '}
          {sheet.bags ? (
            <>
              <strong className="font-semibold text-ink">{plural(sheet.bags, 'bag')}</strong> for {plural(sheet.orders, 'paid order')}.
            </>
          ) : (
            'Nothing to pack.'
          )}
        </p>
        <span className="self-start">
          <SampleChip>Sample orders</SampleChip>
        </span>
      </div>

      {sheet.rows.length === 0 ? (
        <EmptySheet />
      ) : (
        <section aria-labelledby="rq-h" className="bg-roast flex flex-col gap-3.5 rounded-[4px] px-5 pt-5.5 pb-5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h2 id="rq-h" className="text-2xl">
              Roast and pack
            </h2>
            <span className="font-mono text-sm whitespace-nowrap text-ink-2">
              {plural(sheet.bags, 'bag')} · {kg(sheet.grams)} kg
            </span>
          </div>
          <ul>
            {sheet.rows.map((r) => (
              <li key={r.keys[0]} className="flex items-center gap-3 border-t py-2">
                <Thumb src={r.image} className="size-10 rounded-[3px]" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-semibold">{r.name}</span>
                  <span className="text-[13px] text-ink-2">
                    {r.size} · {grindShort(r.grind)}
                  </span>
                </span>
                <span className="font-mono text-[17px] font-medium">×{r.n}</span>
              </li>
            ))}
          </ul>
          <Link to="/admin/orders?status=paid" className="flex min-h-13 items-center justify-center rounded-[4px] bg-stone font-semibold text-ink">
            Start packing
          </Link>
        </section>
      )}

      <section aria-labelledby="mk-h" className={cn(card, 'px-5 pt-4.5 pb-2')}>
        <h2 id="mk-h" className="pb-2 text-xl">
          Last 30 days
        </h2>
        <dl>
          {stats(orders, products).map((k) => (
            <div key={k.label} className="flex items-baseline justify-between gap-3 border-t border-sand py-3">
              <dt className="text-sm text-ink-2">{k.label}</dt>
              <dd className="flex flex-col items-end text-right">
                <span className={cn('font-mono font-medium', k.alert && 'text-cherry')}>{k.value}</span>
                <span className="text-xs text-ash">{k.note}</span>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <Restock phone />

      <section aria-labelledby="mr-h" className="flex flex-col px-2">
        <div className="flex items-baseline justify-between pb-1.5">
          <h2 id="mr-h" className="text-[22px]">
            Recent activity
          </h2>
          <Link to="/admin/orders" className={cn(link, 'flex min-h-11 items-center text-sm')}>
            All orders
          </Link>
        </div>
        <Activity orders={orders} phone />
      </section>
    </div>
  )
}
