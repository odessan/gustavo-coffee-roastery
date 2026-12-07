import { useRef, useState, type ElementType } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { ChevronDown, ChevronLeft, ChevronUp, X } from 'lucide-react'
import { ConfirmDialog } from '@/components/admin/confirm-dialog'
import {LineList, SampleChip, StatusPill, TickLines} from '@/components/admin/order-parts'
import { UndoToast, useAdminOrders } from '@/components/admin/orders-provider'
import { Input } from '@/components/ui/input'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { ADMIN_FLOW, bagCount, courierLabel, fieldClass, filterOrders, itemsTotal, orderTotal, nextStatus, ordinal, plural, STATUS_LABEL, stepStamp, whenPlaced } from '@/lib/admin'
import { actionBtn, btnGhost, btnInk, canCancel, packLabel, prevStatus, untickedCount } from '@/lib/admin'
import { formatIDR } from '@/lib/format'
import { useMedia } from '@/lib/use-media'
import { cn } from '@/lib/utils'
import type { AdminOrder } from '@/types'

const iconBtn = 'flex size-11 items-center justify-center rounded-[4px] text-ink hover:bg-sand disabled:bg-transparent disabled:text-line-strong'

function useOrderNav(id: string) {
  const { orders } = useAdminOrders()
  const [params] = useSearchParams()
  const { search, state } = useLocation()
  const navigate = useNavigate()
  const [ids] = useState(() => {
    const listed = filterOrders(orders!, params).map((o) => o.id)
    return listed.includes(id) ? listed : orders!.map((o) => o.id)
  })
  const pos = ids.indexOf(id)
  const listUrl = `/orders${search}`
  return {
    pos,
    total: ids.length,
    listUrl,
    go: (step: number) =>
      navigate(`/orders/${ids[pos + step]}${search}`, { replace: true, state, preventScrollReset: true }),
    close: () => (state?.fromList ? navigate(-1) : navigate(listUrl, { replace: true, preventScrollReset: true })),
  }
}

function useAction(order: AdminOrder, gateOnTicks: boolean) {
  const { setStatus, ticks, tracking, setTracking } = useAdminOrders()
  const next = nextStatus(order.status)
  const left = gateOnTicks && order.status === 'paid' ? untickedCount(order, ticks) : 0
  const needsTracking = order.status === 'packed'
  const draft = tracking[order.id] ?? ''
  const blocked = left > 0 || (needsTracking && draft.trim().length < 4)
  const label =
    left > 0 ? packLabel(left) : blocked ? 'Add the tracking number to mark shipped' : next && `Mark ${STATUS_LABEL[next].toLowerCase()}`
  const advance = () => {
    if (blocked || !next) return
    setStatus([{ id: order.id, status: next, tracking: needsTracking ? draft.trim() : undefined }], `${order.id} marked ${STATUS_LABEL[next].toLowerCase()}`)
  }
  return { next, needsTracking, draft, setDraft: (v: string) => setTracking(order.id, v), blocked, label, advance }
}

export function OrderPage() {
  const { id } = useParams()
  const { orders } = useAdminOrders()
  const wide = useMedia('(min-width: 768px)')
  const order = orders?.find((o) => o.id === id)
  if (!orders) return null
  if (!order) {
    return (
      <div className="flex flex-col items-start gap-4 p-6">
        <h1 className="text-3xl">Order not found</h1>
        <Link to="/orders" className="min-h-11 content-center font-semibold text-cherry underline underline-offset-3">
          Back to orders
        </Link>
      </div>
    )
  }
  return wide ? <OrderPanel order={order} /> : <PhoneOrder order={order} />
}

function OrderPanel({ order }: { order: AdminOrder }) {
  const { toast, undo } = useAdminOrders()
  const nav = useOrderNav(order.id)
  const action = useAction(order, false)
  const closeRef = useRef<HTMLButtonElement>(null)
  return (
    <Sheet open onOpenChange={(open) => !open && nav.close()}>
      <SheetContent
        side="right"
        showCloseButton={false}
        aria-describedby={undefined}
        onOpenAutoFocus={(e) => {
          e.preventDefault()
          closeRef.current?.focus()
        }}
        onCloseAutoFocus={(e) => {
          e.preventDefault()
          document.querySelector<HTMLElement>(`[data-order="${order.id}"]`)?.focus({ preventScroll: true })
        }}
        className="admin w-full gap-0 border-0 bg-paper p-0 text-[15px] elevation-panel sm:max-w-[480px]"
      >
        <div className="flex items-start justify-between gap-3 border-b py-5 pr-5 pl-8">
          <div className="flex flex-col gap-2.5 pt-2">
            <SheetTitle className="text-[34px] leading-[1.05] font-semibold tracking-tight">{order.id}</SheetTitle>
            <div className="flex flex-wrap items-center gap-3">
              <StatusPill status={order.status} />
              <span className="text-sm text-ash">Placed {whenPlaced(order.placedAt)}</span>
            </div>
          </div>
          <div className="flex gap-1">
            <button type="button" aria-label="Previous order" disabled={nav.pos <= 0} onClick={() => nav.go(-1)} className={iconBtn}>
              <ChevronUp className="size-5" />
            </button>
            <button type="button" aria-label="Next order" disabled={nav.pos >= nav.total - 1} onClick={() => nav.go(1)} className={iconBtn}>
              <ChevronDown className="size-5" />
            </button>
            <button ref={closeRef} type="button" aria-label="Close order (Esc)" onClick={nav.close} className={cn(iconBtn, 'border')}>
              <X className="size-5" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          <OrderBody order={order} H="h3" pad="px-8 py-7" tickLines={false} />
        </div>
        <div className="flex flex-col gap-3 border-t px-8 pt-5 pb-7">
          <TrackingField order={order} action={action} />
          <ActionButton action={action} order={order} />
        </div>
        <UndoToast toast={toast && { message: toast.message, undo: toast.undo && undo }} />
      </SheetContent>
    </Sheet>
  )
}

function PhoneOrder({ order }: { order: AdminOrder }) {
  const nav = useOrderNav(order.id)
  const action = useAction(order, true)
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-2 border-b bg-paper pr-3 pl-2">
        <button type="button" onClick={nav.close} className="flex min-h-11 items-center gap-1 pr-3 pl-1 font-semibold">
          <ChevronLeft className="size-[22px]" />
          Orders
        </button>
        <div className="flex items-center gap-1.5">
          <span className="pr-1 font-mono text-[13px] text-ink-2">
            {nav.pos + 1} of {nav.total}
          </span>
          <button type="button" aria-label="Previous order" disabled={nav.pos <= 0} onClick={() => nav.go(-1)} className={cn(iconBtn, 'border bg-paper')}>
            <ChevronUp className="size-5" />
          </button>
          <button type="button" aria-label="Next order" disabled={nav.pos >= nav.total - 1} onClick={() => nav.go(1)} className={cn(iconBtn, 'border bg-paper')}>
            <ChevronDown className="size-5" />
          </button>
        </div>
      </header>
      <div className="flex flex-col gap-2.5 px-6 pt-6 pb-5">
        <h1 className="text-[34px] leading-[1.05]">{order.id}</h1>
        <div className="flex flex-wrap items-center gap-2.5">
          <StatusPill status={order.status} />
          <span className="text-sm text-ink-2">Placed {whenPlaced(order.placedAt)}</span>
          <SampleChip>Sample data</SampleChip>
        </div>
      </div>
      <div className="flex-1 bg-paper pb-6">
        <OrderBody order={order} H="h2" pad="border-t border-sand p-6" tickLines>
          <TrackingField order={order} action={action} />
        </OrderBody>
      </div>
      <div className="sticky bottom-0 z-20 border-t bg-paper px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))]">
        <ActionButton action={action} order={order} />
      </div>
    </div>
  )
}

type Action = ReturnType<typeof useAction>

function TrackingField({ order, action }: { order: AdminOrder; action: Action }) {
  if (!action.needsTracking) return null
  const id = `trk-${order.id}`
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        Tracking number
      </label>
      <Input
        id={id}
        type="text"
        enterKeyHint="done"
        autoComplete="off"
        placeholder="[Courier] tracking number"
        value={action.draft}
        onChange={(e) => action.setDraft(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && action.advance()}
        aria-describedby={`${id}-hint`}
        className={cn(fieldClass, 'font-mono')}
      />
      <span id={`${id}-hint`} className="text-[13px] text-ink-2">
        Needed before the order can be marked shipped. The customer gets it by email.
      </span>
    </div>
  )
}

function MarkPaid({ order }: { order: AdminOrder }) {
  const { markPaid } = useAdminOrders()
  const [confirming, setConfirming] = useState(false)
  const ref = useRef<HTMLButtonElement>(null)
  const bags = bagCount(order)
  return (
    <>
      <button ref={ref} type="button" onClick={() => setConfirming(true)} className={actionBtn(false)}>
        Mark paid
      </button>
      <ConfirmDialog
        open={confirming}
        title={`Mark ${order.id} paid?`}
        body={`Only for a payment taken outside Midtrans, such as a transfer straight to the shop's bank account. Midtrans payments mark the order paid on their own. ${plural(bags, 'bag')} ${bags === 1 ? 'leaves' : 'leave'} the shelf and the order moves to Roast day.`}
        cancel="Not yet"
        ok="Mark paid"
        okClass={btnInk}
        onOk={() => {
          setConfirming(false)
          markPaid(order.id)
        }}
        onClose={() => setConfirming(false)}
        returnFocus={ref}
      />
    </>
  )
}

const paidVia = (p: NonNullable<AdminOrder['payment']>) =>
  p.by === 'admin' ? `Marked paid by ${p.email}` : `Midtrans${p.method ? ` (${p.method.replace(/_/g, ' ')})` : ''}`

function ActionButton({ action, order }: { action: Action; order: AdminOrder }) {
  if (order.status === 'pending') return <MarkPaid order={order} />
  if (order.status === 'delivered' || order.status === 'cancelled') {
    return (
      <p className="flex min-h-13 items-center justify-center rounded-[4px] bg-stone px-3 text-center text-sm text-ink-2">
        {STATUS_LABEL[order.status]}. Nothing left to do.
      </p>
    )
  }
  return (
    <button type="button" disabled={action.blocked} onClick={action.advance} className={actionBtn(action.blocked)}>
      {action.label}
    </button>
  )
}

function OrderBody({
  order,
  H,
  pad,
  tickLines,
  children,
}: {
  order: AdminOrder
  H: ElementType
  pad: string
  tickLines: boolean
  children?: React.ReactNode
}) {
  const cancelled = order.status === 'cancelled'
  const at = cancelled ? ADMIN_FLOW.findLastIndex((s) => order.history[s]) : ADMIN_FLOW.indexOf(order.status)
  const head = 'font-heading text-[17px] font-semibold tracking-tight'
  return (
    <>
      <section className={cn('flex flex-col gap-3.5', pad)}>
        <H className={head}>Customer</H>
        <div className="flex items-center gap-3.5">
          <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-sand font-mono text-sm font-medium">
            {order.customer.name[0]}
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="text-base font-semibold">{order.customer.name}</span>
            <span className="text-sm text-ink-2">
              {order.customer.city}, {ordinal(order.customer.orderNumber)}
            </span>
          </span>
        </div>
        {order.address ? (
          <address className="text-sm leading-relaxed text-ink-2 not-italic">
            {order.address.street}
            <br />
            {order.address.city} {order.address.postal}
            {order.address.area && (
              <>
                <br />
                Area: {order.address.area.label}
              </>
            )}
            {order.address.note && (
              <>
                <br />
                Note: {order.address.note}
              </>
            )}
          </address>
        ) : (
          <p className="text-sm text-ash">[Shipping address]</p>
        )}
        {order.phone ? (
          <a
            href={`https://wa.me/${order.phone.replace(/\D/g, '')}`}
            target="_blank"
            rel="noreferrer"
            className="-my-2.5 flex min-h-11 w-fit items-center gap-1.5 text-sm font-medium text-cherry underline underline-offset-3 hover:text-ink"
          >
            WhatsApp <span className="font-mono">{order.phone}</span>
          </a>
        ) : (
          <p className="text-sm text-ash">[Phone]</p>
        )}
        {order.email && (
          <a href={`mailto:${order.email}`} className="-my-2.5 flex min-h-11 w-fit items-center text-sm font-medium text-cherry underline underline-offset-3 [overflow-wrap:anywhere] hover:text-ink">
            {order.email}
          </a>
        )}
      </section>

      <section className={cn('flex flex-col gap-4', pad, 'border-t border-sand')}>
        <H className={head}>Items ({plural(bagCount(order), 'bag')})</H>
        {tickLines && order.status === 'paid' ? <TickLines order={order} /> : <LineList order={order} />}
        <dl className="flex flex-col gap-1.5 border-t border-dashed pt-3.5 text-sm">
          <div className="flex justify-between text-ink-2">
            <dt>Items</dt>
            <dd className="font-mono">{formatIDR(itemsTotal(order))}</dd>
          </div>
          <div className="flex justify-between gap-3 text-ink-2">
            <dt>Shipping{order.shipping && ` (${courierLabel(order.shipping)})`}</dt>
            <dd className={cn('font-mono', !order.shipping && 'text-ash')}>{order.shipping ? formatIDR(order.shipping.cost) : 'Not charged'}</dd>
          </div>
          <div className="flex justify-between pt-1 text-[15px] font-semibold">
            <dt>{order.history.paid ? 'Paid' : 'To pay'}</dt>
            <dd className="font-mono font-normal">{formatIDR(orderTotal(order))}</dd>
          </div>
        </dl>
      </section>

      <section className={cn('flex flex-col gap-4', pad, 'border-t border-sand')}>
        <H className={head}>Progress</H>
        <ol>
          {ADMIN_FLOW.map((s, i) => {
            const done = i <= at
            const next = !cancelled && i === at + 1
            const stamp = order.history[s]
            return (
              <li key={s} className="grid min-h-11 grid-cols-[24px_minmax(0,1fr)_auto] items-start gap-3.5">
                <span
                  className={cn(
                    'flex size-6 items-center justify-center rounded-full',
                    done ? 'bg-ink text-paper' : next ? 'border-2 border-ink' : 'border border-line-strong',
                  )}
                >
                  {done && (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3">
                      <path d="M5 12l5 5L20 7" />
                    </svg>
                  )}
                </span>
                <span className={cn('pt-px', done || next ? 'font-semibold text-ink' : 'text-ash')}>
                  {STATUS_LABEL[s].replace(', to pack', '')}
                  {s === 'paid' && done && order.payment && (
                    <span className="block font-mono text-[13px] font-normal text-ink-2 [overflow-wrap:anywhere]">{paidVia(order.payment)}</span>
                  )}
                  {s === 'shipped' && done && order.tracking && (
                    <span className="block font-mono text-[13px] font-normal text-ink-2">Tracking {order.tracking}</span>
                  )}
                  <span className="sr-only">{done ? ', done' : next ? ', next' : ', not yet'}</span>
                </span>
                <span className="pt-[3px] font-mono text-xs text-ash">{done && stamp ? stepStamp(stamp) : ''}</span>
              </li>
            )
          })}
        </ol>
        {cancelled && (
          <p className="flex justify-between font-semibold text-cherry">
            Cancelled
            <span className="font-mono text-xs font-normal text-ash">{order.history.cancelled && stepStamp(order.history.cancelled)}</span>
          </p>
        )}
        {children}
      </section>

      <Corrections order={order} H={H} pad={pad} head={head} />
    </>
  )
}

function Corrections({ order, H, pad, head }: { order: AdminOrder; H: ElementType; pad: string; head: string }) {
  const { setStatus } = useAdminOrders()
  const [confirming, setConfirming] = useState(false)
  const cancelRef = useRef<HTMLButtonElement>(null)
  const back = prevStatus(order)
  const shipped = order.status === 'shipped' || order.status === 'delivered'
  const backLabel = back && STATUS_LABEL[back].replace(', to pack', '').toLowerCase()
  return (
    <section className={cn('flex flex-col gap-4', pad, 'border-t border-sand')}>
      <H className={head}>Corrections</H>
      {shipped && <TrackingEdit key={order.tracking} order={order} />}
      <div className="flex flex-wrap gap-2.5">
        {back && (
          <button type="button" onClick={() => setStatus([{ id: order.id, status: back }], `${order.id} moved back to ${backLabel}`)} className={btnGhost}>
            {order.status === 'cancelled' ? `Reopen as ${backLabel}` : `Move back to ${backLabel}`}
          </button>
        )}
        {canCancel(order.status) && (
          <button ref={cancelRef} type="button" onClick={() => setConfirming(true)} className={cn(btnGhost, 'text-cherry')}>
            Cancel order
          </button>
        )}
      </div>
      <ConfirmDialog
        open={confirming}
        title={`Cancel ${order.id}?`}
        body={`${order.history.paid ? `${plural(bagCount(order), 'bag')} ${bagCount(order) === 1 ? 'goes' : 'go'} back on the shelf. ` : ''}It leaves Roast day, the roast sheet and the order counts. Refunds aren't handled here yet: [refund steps to confirm].`}
        cancel="Keep order"
        ok="Cancel order"
        onOk={() => {
          setConfirming(false)
          setStatus([{ id: order.id, status: 'cancelled' }], `${order.id} cancelled`)
        }}
        onClose={() => setConfirming(false)}
        returnFocus={cancelRef}
      />
    </section>
  )
}

function TrackingEdit({ order }: { order: AdminOrder }) {
  const { setStatus } = useAdminOrders()
  const [value, setValue] = useState(order.tracking ?? '')
  const id = `trk-edit-${order.id}`
  const v = value.trim()
  const ok = v.length >= 4 && v !== order.tracking
  const save = () => ok && setStatus([{ id: order.id, status: order.status, tracking: v }], `${order.id} tracking updated`)
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        Tracking number
      </label>
      <div className="flex gap-2.5">
        <Input
          id={id}
          type="text"
          enterKeyHint="done"
          autoComplete="off"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && save()}
          className={cn(fieldClass, 'min-w-0 flex-1 font-mono')}
        />
        <button type="button" disabled={!ok} onClick={save} className={cn(btnInk, 'h-12')}>
          Save
        </button>
      </div>
    </div>
  )
}
