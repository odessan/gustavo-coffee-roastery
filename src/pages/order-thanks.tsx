import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { getPlacedOrder } from '@/api'
import { useCart } from '@/cart/cart-context'
import { Ph } from '@/components/common/ph'
import { Button } from '@/components/ui/button'
import { WHATSAPP_URL } from '@/lib/contact'
import { formatIDR } from '@/lib/format'
import { grindLabel, sizeLabel } from '@/lib/options'
import type { OrderStatus, PlacedOrder } from '@/types'

const wrap = 'mx-auto w-full max-w-[1360px] px-6 md:px-14'
const h2 = 'font-heading text-[22px] leading-tight font-semibold tracking-[-0.015em] md:text-2xl'
const link = 'hit text-[15px] font-medium text-cherry hover:text-ink'

const STEPS: { status: OrderStatus; label: string; detail: string }[] = [
  { status: 'paid', label: 'Paid', detail: '' },
  { status: 'roasting', label: 'Roasting', detail: 'Roasting and shipping happen Mon–Sat.' },
  { status: 'shipped', label: 'Shipped', detail: 'Dispatch [time to confirm] by [courier to confirm]. Order cut-off [to confirm].' },
  { status: 'delivered', label: 'Delivered', detail: '[Delivery time to confirm]' },
]

const placedOn = (iso: string) => {
  const d = new Date(iso)
  return d.toDateString() === new Date().toDateString()
    ? 'Placed today.'
    : `Placed ${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}.`
}

export function OrderThanksPage() {
  const { id = '' } = useParams()
  const [loaded, setLoaded] = useState<{ id: string; order: PlacedOrder | null }>()
  useEffect(() => {
    getPlacedOrder(id).then((o) => setLoaded({ id, order: o ?? null }))
  }, [id])

  const order = loaded?.id === id ? loaded.order : undefined
  const { clearForOrder } = useCart()
  const orderId = order?.id
  useEffect(() => {
    if (orderId) clearForOrder(orderId)
  }, [orderId, clearForOrder])
  if (order === undefined) return null
  if (order === null) {
    return (
      <section className={`${wrap} flex flex-col items-start gap-4 py-16 md:py-24`}>
        <span className="label">Order</span>
        <h1 className="text-[40px] leading-[1.02] tracking-[-0.025em] md:text-6xl">Order not found</h1>
        <p className="max-w-[560px] text-ink-2">
          We can't find order <span className="font-mono text-ink">{id}</span>. Check the number, or send it to us on WhatsApp.
        </p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <a href={WHATSAPP_URL} target="_blank" rel="noopener" className="flex min-h-11 items-center font-medium text-cherry hover:text-ink">
            WhatsApp us
          </a>
          <Link to="/shop" className="flex min-h-11 items-center text-ink-2 underline decoration-line-strong underline-offset-4 hover:text-ink">
            Keep shopping
          </Link>
        </div>
      </section>
    )
  }

  const step = STEPS.findIndex((s) => s.status === order.status)
  const count = order.lines.reduce((n, l) => n + l.qty, 0)
  const firstName = order.address.name.split(' ')[0]
  const keepShopping = (
    <Button asChild className="h-13 w-full text-base">
      <Link to="/shop">Keep shopping</Link>
    </Button>
  )

  return (
    <div className={`${wrap} pt-8 pb-14 md:pt-[clamp(40px,5vw,80px)] md:pb-[clamp(96px,10vw,160px)]`}>
      <div className="grid gap-12 md:grid-cols-[minmax(0,1fr)_minmax(0,460px)] md:items-start md:gap-[clamp(32px,5vw,88px)]">
        <div className="flex flex-col gap-10 md:gap-12">
          <header className="flex flex-col gap-3">
            <p className="label">
              Order <span className="text-ink">{order.id}</span>
              {order.sample && ' · Sample order'}
            </p>
            <h1 className="text-[40px] leading-[1.02] tracking-[-0.03em] md:text-[clamp(44px,4.8vw,72px)]">Thank you, {firstName}.</h1>
            <p className="text-[15px] leading-[1.6] text-ink-2 md:text-[17px]">
              <Ph text={`We've got your order. A receipt goes to ${order.contact.email} [receipt emails to confirm].`} />
            </p>
          </header>

          <section aria-labelledby="next-title" className="flex flex-col gap-4">
            <h2 id="next-title" className="label">
              What happens next
            </h2>
            <ol className="flex flex-col border-t border-line">
              {STEPS.map((s, i) => (
                <li key={s.status} aria-current={i === step ? 'step' : undefined} className="flex gap-3.5 border-b border-line py-3.5">
                  <span aria-hidden className={`mt-2 size-2 flex-none rounded-full ${i < step ? 'bg-ink' : i === step ? 'bg-cherry' : 'bg-line-strong'}`} />
                  <div className="flex flex-col gap-0.5">
                    <span className={`font-medium ${i > step ? 'text-ink-2' : ''}`}>
                      {s.label}
                      {i < step && <span className="sr-only">, done</span>}
                    </span>
                    <span className="text-[15px] leading-[1.55] text-ink-2">
                      <Ph text={i === 0 ? placedOn(order.placedAt) : s.detail} />
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="flex flex-col gap-8 md:sticky md:top-28 md:col-start-2 md:row-span-2 md:row-start-1">
          <section aria-labelledby="order-title" className="flex flex-col border-y-2 border-ink pt-4 pb-5">
            <h2 id="order-title" className="font-heading text-xl font-semibold tracking-[-0.01em]">
              Your order <span className="font-mono text-sm font-normal text-ash">({count})</span>
            </h2>
            <ul className="mt-5 flex flex-col gap-4">
              {order.lines.map((l) => (
                <li key={`${l.slug}-${l.size}-${l.grind}`} className="flex items-center gap-3.5">
                  <img src={l.image} alt="" className="size-14 flex-none rounded-lg object-cover" />
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate font-heading text-base font-semibold tracking-[-0.01em]">{l.name}</span>
                    <span className="text-[13px] text-ash">
                      {sizeLabel(l.size)} · {grindLabel(l.grind)} · × {l.qty}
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
                <dt className="label">Shipping</dt>
                <dd className="text-right text-ash">{order.shipping === undefined ? '[Rate to confirm]' : formatIDR(order.shipping)}</dd>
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

          <p className="-mt-4 text-[13px] text-ash">
            <Ph text="Every size uses the listed price [per-size prices to confirm]." />
          </p>

          <div className="hidden md:block">{keepShopping}</div>
        </aside>

        <div className="flex flex-col gap-12 md:col-start-1 md:row-start-2">
          <section aria-labelledby="details-title" className="flex flex-col gap-5">
            <h2 id="details-title" className={h2}>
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

          <section aria-labelledby="follow-title" className="flex flex-col gap-5">
            <h2 id="follow-title" className={h2}>
              Follow your order
            </h2>
            <div className="flex flex-col gap-4 text-[15px] leading-[1.6] text-ink-2 md:text-base">
              <p>
                Signed in? See its progress under{' '}
                <Link to="/account?tab=orders" className="text-cherry hover:text-ink">
                  Your orders
                </Link>
                .
              </p>
              <p>
                <Ph text="Checked out as a guest? We'll send updates by [email or WhatsApp: to confirm]." />
              </p>
            </div>
          </section>

          <section aria-labelledby="help-title" className="flex flex-col gap-3">
            <h2 id="help-title" className="label">
              Questions about your order?
            </h2>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <Link to="/help/shipping" className={link}>
                Shipping and delivery
              </Link>
              <a href={WHATSAPP_URL} target="_blank" rel="noopener" className={link}>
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
