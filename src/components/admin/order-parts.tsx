import { useAdminOrders } from '@/components/admin/orders-provider'
import { STATUS_LABEL } from '@/lib/admin'
import { grindLabel } from '@/lib/options'
import { formatIDR } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { AdminOrder, AdminOrderStatus, AdminProduct } from '@/types'

const PILL: Record<AdminOrderStatus, string> = {
  pending: 'bg-transparent text-ink-2 border-dashed border-line-strong',
  paid: 'bg-cherry text-paper border-cherry',
  packed: 'bg-sand text-ink border-sand',
  shipped: 'bg-paper text-ink border-ink',
  delivered: 'bg-transparent text-ink-2 border-line-strong',
  cancelled: 'bg-transparent text-ash border-dashed border-line-strong line-through',
}

export function StatusPill({ status }: { status: AdminOrderStatus }) {
  return (
    <span className={cn('rounded-full border px-[9px] py-[3px] font-mono text-[11px] tracking-[0.06em] whitespace-nowrap uppercase', PILL[status])}>
      {STATUS_LABEL[status]}
    </span>
  )
}

export function Thumb({ src, className }: { src: string; className?: string }) {
  return <img src={src} alt="" className={cn('shrink-0 rounded-[4px] bg-sand object-contain', className)} />
}

export function Label({ p, className }: { p: AdminProduct; className: string }) {
  return p.image ? (
    <img src={p.image} alt="" className={cn('shrink-0 rounded-[4px] bg-sand object-contain', className)} />
  ) : (
    <span className={cn('flex shrink-0 items-center justify-center rounded-[4px] border border-dashed border-line-strong bg-sand text-center font-mono text-[11px] text-ink-2', className)}>
      [Label]
    </span>
  )
}

export function SampleChip({ children = 'Sample' }: { children?: string }) {
  return <span className="label rounded-full border border-dashed border-line-strong px-2.5 py-1">{children}</span>
}

export function TickLines({ order }: { order: AdminOrder }) {
  const { ticks, toggleTick } = useAdminOrders()
  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="pb-1.5 text-sm text-ink-2">Tick each bag as it goes in</legend>
      {order.lines.map((l, i) => {
        const key = `${order.id}:${i}`
        const done = !!ticks[key]
        return (
          <label key={key} className={cn('flex min-h-15 items-center gap-3 rounded-[4px] px-2.5 py-2', done && 'bg-sand')}>
            <input type="checkbox" checked={done} onChange={() => toggleTick(key)} className="size-6 shrink-0 accent-ink" />
            <Thumb src={l.image} className="size-11" />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className={cn('font-semibold', done && 'text-ink-2 line-through')}>{l.name}</span>
              <span className="text-[13px] text-ink-2">
                {l.size}, {grindLabel(l.grind).toLowerCase()}
              </span>
            </span>
            <span className="font-mono text-[17px] font-medium">×{l.qty}</span>
          </label>
        )
      })}
    </fieldset>
  )
}

export function LineList({ order, thumb = 'size-14' }: { order: AdminOrder; thumb?: string }) {
  return (
    <ul className="flex flex-col gap-4">
      {order.lines.map((l, i) => (
        <li key={i} className="flex items-center gap-3.5">
          <Thumb src={l.image} className={thumb} />
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="font-semibold">{l.name}</span>
            <span className="text-[13px] text-ink-2">
              {l.size}, {grindLabel(l.grind).toLowerCase()}, qty {l.qty}
            </span>
          </span>
          <span className="font-mono text-sm font-medium">{formatIDR(l.price * l.qty)}</span>
        </li>
      ))}
    </ul>
  )
}
