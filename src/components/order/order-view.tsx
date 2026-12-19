import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Ph } from '@/components/common/ph'
import { Button } from '@/components/ui/button'
import { labelThumb } from '@/lib/label-image'
import { useContact } from '@/lib/nav'
import { formatIDR } from '@/lib/format'
import { ORDER_STEPS, itemLabel } from '@/lib/options'
import type { PlacedOrder, TrackedOrder } from '@/types'

export const orderWrap = 'mx-auto w-full max-w-[1360px] px-6 md:px-14'
export const orderH2 = 'font-heading text-[22px] leading-tight font-semibold tracking-[-0.015em] md:text-2xl'
const link = 'hit text-[15px] font-medium link'

const placedOn = (iso: string) => {
  const d = new Date(iso)
  return d.toDateString() === new Date().toDateString()
    ? 'Placed today.'
    : `Placed ${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}.`
}

export function OrderView({
  order,
  header,
  progressTitle = 'What happens next',
  children,
}: {
  order: TrackedOrder & Partial<Pick<PlacedOrder, 'contact' | 'address'>>
  header: ReactNode
  progressTitle?: string
  children?: ReactNode
}) {
  const store = useContact()
  const steps = order.status === 'pending' ? [{ status: order.status, label: 'Awaiting payment', detail: '' }, ...ORDER_STEPS] : ORDER_STEPS
  const step = steps.findIndex((s) => s.status === order.status)
  const shipped = steps.findIndex((s) => s.status === 'shipped')
  const count = order.lines.reduce((n, l) => n + l.qty, 0)
  const keepShopping = (
    <Button asChild className="h-13 w-full text-base">
      <Link to="/shop">Keep shopping</Link>
    </Button>
  )

  return (
    <div className={`${orderWrap} pt-8 pb-14 md:pt-[clamp(40px,5vw,80px)] md:pb-[clamp(96px,10vw,160px)]`}>
      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:items-start lg:gap-[clamp(32px,5vw,88px)]">
        <div className="flex flex-col gap-10 md:gap-12">
          {header}

          {order.status !== 'cancelled' && <section aria-labelledby="next-title" className="flex flex-col gap-4">
            <h2 id="next-title" className="label">
              {progressTitle}
            </h2>
            <ol className="flex flex-col border-t border-line">
              {steps.map((s, i) => (
                <li key={s.status} aria-current={i === step ? 'step' : undefined} className="flex gap-3.5 border-b border-line py-3.5">
                  <span aria-hidden className={`mt-2 size-2 flex-none rounded-full ${i < step ? 'bg-ink/45' : i === step ? 'bg-cherry' : 'bg-line-strong'}`} />
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className={`font-medium ${i > step ? 'text-ink-2' : ''}`}>
                      {s.label}
                      {i < step && <span className="sr-only">, done</span>}
                    </span>
                    <span className="text-[15px] leading-[1.55] text-ink-2">
                      <Ph text={i === 0 ? placedOn(order.placedAt) : s.detail} />
                    </span>
                    {i === shipped && step >= shipped && order.tracking && (
                      <span className="font-mono text-[13px] break-words text-ink-2">
                        Tracking <span className="text-ink"><Ph text={order.tracking} /></span>
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </section>}
        </div>

        <aside className="flex flex-col gap-8 lg:sticky lg:top-28 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <section aria-labelledby="order-title" className="flex flex-col border-y-2 border-ink pt-4 pb-5">
            <h2 id="order-title" className="font-heading text-xl font-semibold tracking-[-0.01em]">
              Your order <span className="font-mono text-sm font-normal text-ash">({count})</span>
            </h2>
            <ul className="mt-5 flex flex-col gap-4">
              {order.lines.map((l) => (
                <li key={`${l.slug}-${l.size}-${l.grind}`} className="flex items-center gap-3.5">
                  <img src={labelThumb(l.image)} alt="" className="size-14 flex-none rounded-lg object-cover" />
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate font-heading text-base font-semibold tracking-[-0.01em]">{l.name}</span>
                    <span className="text-[13px] text-ash">
                      {itemLabel(l.size, l.grind)}, qty {l.qty}
                    </span>
                  </div>
                  <span className="font-mono text-sm whitespace-nowrap tabular-nums">{formatIDR(l.price * l.qty)}</span>
                </li>
              ))}
            </ul>
            <dl aria-label="What you paid" className="mt-7 flex flex-col gap-2 font-mono text-[13px] tabular-nums md:text-sm">
              <div className="flex items-baseline justify-between gap-4">
                <dt className="label">Subtotal</dt>
                <dd>{formatIDR(order.subtotal)}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="label">Shipping{order.courier && <span className="ml-1.5 font-sans text-[13px] tracking-normal text-ash normal-case">({order.courier})</span>}</dt>
                <dd className={`text-right ${order.shipping === undefined ? 'text-ash' : ''}`}>{order.shipping === undefined ? 'To confirm' : formatIDR(order.shipping)}</dd>
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-4 border-t border-line pt-3.5 text-[15px]">
                <dt className="font-sans font-semibold">Total</dt>
                <dd className="text-right">
                  {formatIDR(order.total)}
                  {order.shipping === undefined && <span className="text-ash"> + shipping</span>}
                </dd>
              </div>
            </dl>
          </section>

          <div className="hidden md:block">{keepShopping}</div>
        </aside>

        <div className="flex flex-col gap-12 lg:col-start-1 lg:row-start-2">
          {order.contact && order.address && (
            <section aria-labelledby="details-title" className="flex flex-col gap-5">
              <h2 id="details-title" className={orderH2}>
                Contact and delivery
              </h2>
              <div className="grid gap-6 text-[15px] leading-[1.6] md:grid-cols-2 md:text-base">
                <div className="flex flex-col gap-1.5">
                  <h3 className="label">Contact</h3>
                  <p className="break-words">{order.contact.email}</p>
                  <p>{order.contact.phone}</p>
                </div>
                <div className="flex flex-col gap-1.5">
                  <h3 className="label">Deliver to</h3>
                  <address className="not-italic">
                    {order.address.name}
                    <br />
                    {order.address.street}
                    <br />
                    {order.address.city} {order.address.postal}
                  </address>
                  {order.address.note && <p className="text-ink-2">Note: {order.address.note}</p>}
                </div>
              </div>
            </section>
          )}

          {children}

          <section aria-labelledby="help-title" className="flex flex-col gap-3">
            <h2 id="help-title" className="label">
              Questions about your order?
            </h2>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <Link to="/help/shipping" className={link}>
                Shipping and delivery
              </Link>
              <a href={store.wa} target="_blank" rel="noopener" className={link}>
                WhatsApp us
              </a>
            </div>
          </section>

          <div className="md:hidden">{keepShopping}</div>
        </div>
      </div>
    </div>
  )
}
