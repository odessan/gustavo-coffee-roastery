import { useRef, useState } from 'react'
import { Link, Outlet, useLocation, useParams } from 'react-router'
import { ChevronRight, Search } from 'lucide-react'
import { useAdminTitle, useUrlFilters } from '@/lib/admin-route'
import {LineList, SampleChip, StatusPill, Thumb, TickLines} from '@/components/admin/order-parts'
import { ConfirmDialog } from '@/components/admin/confirm-dialog'
import { useAdminOrders } from '@/components/admin/orders-provider'
import { Select } from '@/components/admin/select'
import { Input } from '@/components/ui/input'
import { bagCount, fieldClass, filterOrders, itemsTotal, plural, STATUS_LABEL, whenPlaced } from '@/lib/admin'
import { grindLabel } from '@/lib/options'
import { actionBtn, btnInk, packLabel, pillBtn, roastSheet, untickedCount } from '@/lib/admin'
import { formatIDR } from '@/lib/format'
import { useMedia } from '@/lib/use-media'
import { cn } from '@/lib/utils'
import type { AdminOrder, AdminOrderStatus } from '@/types'

const rowCols =
  'grid grid-cols-[104px_minmax(0,1fr)_minmax(0,1fr)_auto_24px] gap-4 pr-5 @min-[880px]:grid-cols-[132px_minmax(170px,1.4fr)_150px_130px_150px_24px] @min-[880px]:gap-5 @min-[880px]:pr-6'

const TABS: [AdminOrderStatus | 'all', string][] = [
  ['all', 'All'],
  ['pending', 'Awaiting payment'],
  ['paid', 'To pack'],
  ['packed', 'Packed'],
  ['shipped', 'Shipped'],
  ['delivered', 'Delivered'],
  ['cancelled', 'Cancelled'],
]

export function OrdersPage() {
  const { orders } = useAdminOrders()
  const { id } = useParams()
  const wide = useMedia('(min-width: 768px)')
  useAdminTitle(id ?? 'Orders')

  if (!orders) return null
  if (id && !wide) return <Outlet />
  return (
    <>
      {wide ? <DesktopOrders orders={orders} /> : <PhoneOrders orders={orders} />}
      {id && <Outlet />}
    </>
  )
}

function useFilters() {
  const filters = useUrlFilters()
  return { ...filters, status: filters.params.get('status') ?? 'all' }
}

function StatusPills({ orders, onPick }: { orders: AdminOrder[]; onPick?: () => void }) {
  const { status, set } = useFilters()
  return (
    <div role="group" aria-label="Order status" className="flex gap-2 max-md:-mx-6 max-md:overflow-x-auto max-md:px-6 max-md:[scrollbar-width:none] md:flex-wrap">
      {TABS.map(([id, label]) => (
        <button
          key={id}
          type="button"
          aria-pressed={status === id}
          onClick={() => {
            set('status', id, 'all')
            onPick?.()
          }}
          className={pillBtn}
        >
          {label}
          <span className="font-mono text-xs opacity-70">{orders.filter((o) => (id === 'all' ? o.status !== 'cancelled' : o.status === id)).length}</span>
        </button>
      ))}
    </div>
  )
}

function DesktopOrders({ orders }: { orders: AdminOrder[] }) {
  const { setStatus, ticks } = useAdminOrders()
  const { params, set, clear } = useFilters()
  const { search } = useLocation()
  const [picked, setPicked] = useState<string[]>([])
  const [confirming, setConfirming] = useState(false)
  const bulkRef = useRef<HTMLButtonElement>(null)
  const queue = roastSheet(orders)
  const visible = filterOrders(orders, params)
  const pickedPaid = orders.filter((o) => picked.includes(o.id) && o.status === 'paid')
  const unticked = pickedPaid.reduce((n, o) => n + untickedCount(o, ticks), 0)
  const allSelected = visible.length > 0 && visible.every((o) => picked.includes(o.id))
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))

  return (
    <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-7 px-[clamp(20px,4vw,56px)] pt-11 pb-30">
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div className="flex flex-col gap-2.5">
          <nav aria-label="Breadcrumb" className="text-sm text-ash">
            <Link to="/" className="text-ash underline underline-offset-3 hover:text-ink">
              Admin
            </Link>{' '}
            / Sales
          </nav>
          <h1 className="text-[44px] leading-[1.05]">Orders</h1>
          <p className="text-base text-ink-2">
            {queue.orders ? (
              <>
                <strong className="font-semibold text-ink">{plural(queue.orders, 'paid order')}</strong> to pack, {plural(queue.bags, 'bag')}
              </>
            ) : (
              'Nothing to pack right now.'
            )}
          </p>
        </div>
        <SampleChip>Sample orders</SampleChip>
      </header>

      {queue.rows.length > 0 && (
        <section aria-labelledby="q-h" className="bg-roast flex flex-col gap-4 rounded-[4px] px-7 py-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="q-h" className="text-[22px]">
              To pack: {plural(queue.bags, 'bag')} across {plural(queue.orders, 'order')}
            </h2>
            <Link to="/" className="text-sm font-medium underline underline-offset-3">
              Open Roast day
            </Link>
          </div>
          <ul className="flex flex-wrap gap-2">
            {queue.rows.map((r) => (
              <li key={r.name + r.grind} className="flex items-center gap-2.5 rounded-[4px] border py-1.5 pr-3.5 pl-1.5 text-sm">
                <Thumb src={r.image} className="size-8 rounded-[3px]" />
                <span>{r.name}</span>
                <span className="font-mono text-[13px] text-ash">
                  {r.size}, {grindLabel(r.grind).toLowerCase()}
                </span>
                <strong className="font-mono font-medium">×{r.n}</strong>
              </li>
            ))}
          </ul>
        </section>
      )}

      <StatusPills orders={orders} onPick={() => setPicked([])} />

      <section aria-label="Order list" className="@container min-w-0 rounded-[4px] border bg-paper">
        <div className="flex flex-wrap gap-3 border-b px-6 py-4">
          <label className="relative block max-w-[520px] flex-[1_1_260px]">
            <span className="sr-only">Search orders</span>
            <Search className="absolute top-3.5 left-3.5 size-[18px] text-ash" />
            <Input
              type="search"
              placeholder="Order number, customer, city or coffee"
              value={params.get('q') ?? ''}
              onChange={(e) => set('q', e.target.value, '')}
              className={cn(fieldClass, 'h-11 pl-10.5 text-sm md:text-sm')}
            />
          </label>
          <label className="ml-auto flex items-center gap-2 text-sm text-ink-2">
            Placed
            <Select
              value={params.get('placed') ?? '30'}
              onChange={(e) => set('placed', e.target.value, '30')}
              className="min-h-11 rounded-[4px] border border-line-strong bg-paper px-3 text-sm text-ink"
            >
              <option value="30">Last 30 days</option>
              <option value="today">Today</option>
              <option value="all">All time</option>
            </Select>
          </label>
        </div>

        {picked.length > 0 && (
          <div role="region" aria-label="Bulk actions" className="flex flex-wrap items-center gap-3 border-b bg-sand px-6 py-3">
            <span className="font-semibold">{picked.length} selected</span>
            <button
              ref={bulkRef}
              type="button"
              disabled={!pickedPaid.length}
              onClick={() => setConfirming(true)}
              className="min-h-11 rounded-[4px] border border-ink bg-ink px-4.5 text-sm font-semibold text-stone hover:bg-ink-2 disabled:border-dashed disabled:border-line-strong disabled:bg-sand disabled:text-ink-2"
            >
              Mark {pickedPaid.length} packed
            </button>
            <button type="button" onClick={() => setPicked([])} className="ml-auto min-h-11 px-2 font-semibold">
              Clear selection
            </button>
          </div>
        )}
        <ConfirmDialog
          open={confirming}
          title={`Mark ${plural(pickedPaid.length, 'order')} packed?`}
          body={`${plural(pickedPaid.reduce((n, o) => n + bagCount(o), 0), 'bag')} in ${pickedPaid.map((o) => o.id).join(', ')}. ${
            unticked ? `${plural(unticked, 'line')} not ticked as bagged on Roast day yet. ` : ''
          }Their bags come off the shelf.`}
          cancel="Keep packing"
          ok={`Mark ${pickedPaid.length} packed`}
          okClass={btnInk}
          returnFocus={bulkRef}
          onClose={() => setConfirming(false)}
          onOk={() => {
            setStatus(
              pickedPaid.map((o) => ({ id: o.id, status: 'packed' })),
              `${plural(pickedPaid.length, 'order')} marked packed`,
            ).then((ok) => ok && setPicked([]))
            setConfirming(false)
          }}
        />

        <div className="overflow-x-auto">
          <div className="min-w-[560px]">
            <div className="grid grid-cols-[56px_minmax(0,1fr)] items-center border-b">
              <label className="flex min-h-11 items-center justify-center">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={() => setPicked(allSelected ? [] : visible.map((o) => o.id))}
                  className="size-[22px] accent-ink"
                />
                <span className="sr-only">Select all shown orders</span>
              </label>
              <div aria-hidden="true" className={cn(rowCols, 'label py-3')}>
                <span>Order</span>
                <span>Customer</span>
                <span>Items</span>
                <span className="hidden text-right @min-[880px]:block">Items total</span>
                <span>Status</span>
              </div>
            </div>
            {visible.length === 0 && (
              <p className="px-4 py-14 text-center text-ink-2">
                No orders match.{' '}
                <button type="button" onClick={clear} className="min-h-11 font-semibold text-cherry underline underline-offset-3">
                  Show all orders
                </button>
              </p>
            )}
            <ul>
              {visible.map((o) => {
                const on = picked.includes(o.id)
                return (
                  <li
                    key={o.id}
                    className={cn('group grid grid-cols-[56px_minmax(0,1fr)] items-center border-b border-sand transition-colors duration-150 hover:bg-stone', on && 'bg-stone')}
                  >
                    <label className="flex min-h-11 items-center justify-center self-stretch">
                      <input type="checkbox" checked={on} onChange={() => toggle(o.id)} className="size-[22px] accent-ink" />
                      <span className="sr-only">Select {o.id}</span>
                    </label>
                    <Link
                      to={`/orders/${o.id}${search}`}
                      state={{ fromList: true }}
                      preventScrollReset
                      data-order={o.id}
                      aria-label={`Open order ${o.id}, ${o.customer.name}, ${STATUS_LABEL[o.status]}`}
                      className={cn(rowCols, 'items-center py-4.5 text-ink')}
                    >
                      <span className="flex flex-col gap-0.5">
                        <span className="font-mono text-sm font-medium">{o.id}</span>
                        <span className="text-[13px] text-ash">{whenPlaced(o.placedAt)}</span>
                      </span>
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="font-semibold">{o.customer.name}</span>
                        <span className="text-[13px] text-ash">{o.customer.city}</span>
                      </span>
                      <span className="flex items-center gap-2.5">
                        <span className="hidden @min-[880px]:flex">
                          {o.lines.slice(0, 3).map((l, i) => (
                            <Thumb key={i} src={l.image} className={cn('size-10 border-2 border-paper', i && '-ml-3.5')} />
                          ))}
                        </span>
                        <span className="flex flex-col gap-0.5">
                          <span className="text-[13px] text-ink-2">{plural(bagCount(o), 'bag')}</span>
                          <span className="font-mono text-sm font-medium @min-[880px]:hidden">{formatIDR(itemsTotal(o))}</span>
                        </span>
                      </span>
                      <span className="hidden text-right font-mono text-sm font-medium @min-[880px]:block">{formatIDR(itemsTotal(o))}</span>
                      <span>
                        <StatusPill status={o.status} />
                      </span>
                      <ChevronRight className="size-[18px] text-line-strong transition duration-150 group-hover:translate-x-0.5 group-hover:text-ink" />
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
        <p className="px-6 py-4 text-sm text-ash">
          Showing <strong className="font-semibold text-ink">{plural(visible.length, 'order')}</strong>
          {params.get('placed') === 'all' ? '' : params.get('placed') === 'today' ? ' from today' : ' from the last 30 days'}
        </p>
      </section>
    </div>
  )
}

function PhoneOrders({ orders }: { orders: AdminOrder[] }) {
  const { setStatus, ticks } = useAdminOrders()
  const { params } = useFilters()
  const { search } = useLocation()
  const queue = roastSheet(orders)
  const visible = filterOrders(orders, params)

  return (
    <div className="flex flex-col gap-4 pt-6">
      <div className="flex items-center justify-between px-6">
        <h1 className="text-4xl leading-[1.1]">Orders</h1>
        <SampleChip />
      </div>
      <div className="px-6">
        <StatusPills orders={orders} />
      </div>

      {queue.rows.length > 0 && (
        <section aria-labelledby="rq-h" className="bg-roast mx-4 flex flex-col gap-3 rounded-[4px] p-5">
          <div className="flex items-baseline justify-between">
            <h2 id="rq-h" className="text-[22px]">
              To pack today
            </h2>
            <span className="font-mono text-sm text-ink-2">{plural(queue.bags, 'bag')}</span>
          </div>
          <ul>
            {queue.rows.map((r) => (
              <li key={r.name + r.grind} className="flex justify-between gap-3 border-t py-2.5">
                <span>
                  {r.name}{' '}
                  <span className="text-[13px] text-ink-2">
                    {r.size}, {grindLabel(r.grind).toLowerCase()}
                  </span>
                </span>
                <span className="font-mono font-medium">×{r.n}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {visible.length === 0 && <p className="px-6 py-10 text-center text-ink-2">No orders here.</p>}
      <ul className="flex flex-col gap-3 px-4">
        {visible.map((o) => {
          const left = untickedCount(o, ticks)
          const href = `/orders/${o.id}${search}`
          return (
            <li key={o.id} className="flex flex-col gap-3.5 rounded-[4px] border bg-paper p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="flex flex-col">
                  <Link to={href} state={{ fromList: true }} className="inline-flex min-h-11 items-center font-mono font-medium text-ink underline-offset-3 hover:underline">
                    {o.id}
                  </Link>
                  <span className="text-[13px] text-ash">{whenPlaced(o.placedAt)}</span>
                </span>
                <StatusPill status={o.status} />
              </div>
              <div className="flex items-center gap-2.5">
                <span aria-hidden="true" className="flex size-8 items-center justify-center rounded-full bg-sand font-mono text-xs">
                  {o.customer.name[0]}
                </span>
                <span className="font-semibold">{o.customer.name}</span>
                <span className="text-sm text-ash">, {o.customer.city}</span>
              </div>
              {o.status === 'paid' ? (
                <>
                  <TickLines order={o} />
                  <div className="border-t border-dashed pt-3">
                    <button
                      type="button"
                      disabled={left > 0}
                      onClick={() => setStatus([{ id: o.id, status: 'packed' }], `${o.id} marked packed`)}
                      className={actionBtn(left > 0)}
                    >
                      {packLabel(left)}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <LineList order={o} thumb="size-11" />
                  {o.status !== 'delivered' && (
                    <Link
                      to={href}
                      state={{ fromList: true }}
                      className="flex min-h-11 items-center justify-center rounded-[4px] border border-line-strong text-sm font-semibold text-ink"
                    >
                      {o.status === 'packed' ? 'Add tracking and ship' : 'Open order'}
                    </Link>
                  )}
                </>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
