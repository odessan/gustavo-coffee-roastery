import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { checkPayment, getPlacedOrder, payOrder } from '@/api'
import { useCart } from '@/cart/cart-context'
import { OrderView, orderH2, orderWrap } from '@/components/order/order-view'
import { Button } from '@/components/ui/button'
import { useContact } from '@/lib/nav'
import { openSnap } from '@/lib/snap'
import type { PlacedOrder } from '@/types'

export function OrderThanksPage() {
  const contact = useContact()
  const { id = '' } = useParams()
  const key = useSearchParams()[0].get('key') ?? undefined
  const [loaded, setLoaded] = useState<{ id: string; order: PlacedOrder | null }>()
  useEffect(() => {
    getPlacedOrder(id, key).then((o) => {
      setLoaded({ id, order: o ?? null })
      if (o?.status === 'pending') checkPayment(id, key).then((order) => setLoaded({ id, order }), () => undefined)
    })
  }, [id, key])

  const order = loaded?.id === id ? loaded.order : undefined
  const { clearForOrder } = useCart()
  const orderId = order && order.status !== 'cancelled' ? order.id : undefined
  useEffect(() => {
    if (orderId) clearForOrder(orderId)
  }, [orderId, clearForOrder])
  if (order === undefined) return null
  if (order === null) {
    return (
      <section className={`${orderWrap} flex flex-col items-start gap-4 py-16 md:py-24`}>
        <span className="label">Order</span>
        <h1 className="text-[40px] leading-[1.02] tracking-[-0.025em] md:text-6xl">Order not found</h1>
        <p className="max-w-[560px] text-ink-2">
          We can't find order <span className="font-mono text-ink">{id}</span>. Check the number, or send it to us on WhatsApp.
        </p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <a href={contact.wa} target="_blank" rel="noopener" className="flex min-h-11 items-center font-medium text-cherry hover:text-ink">
            WhatsApp us
          </a>
          <Link to="/shop" className="flex min-h-11 items-center text-ink-2 underline decoration-line-strong underline-offset-4 hover:text-ink">
            Keep shopping
          </Link>
        </div>
      </section>
    )
  }

  const firstName = order.address.name.split(' ')[0]

  return (
    <OrderView
      order={order}
      header={
        <header className="flex flex-col gap-3">
          <p className="label">
            Order <span className="text-ink">{order.id}</span>
            {order.sample && ' (sample order)'}
          </p>
          <h1 className="text-[40px] leading-[1.02] tracking-[-0.03em] md:text-[clamp(44px,4.8vw,72px)]">
            {order.status === 'cancelled' ? 'Order cancelled' : `Thank you, ${firstName}.`}
          </h1>
          {order.status !== 'cancelled' && (
            <p className="text-[15px] leading-[1.6] text-ink-2 md:text-[17px]">
              We've got your order and sent the details to <span className="text-ink">{order.contact.email}</span>.
            </p>
          )}
          <PaymentState key={order.status} order={order} linkKey={key} onChange={(next) => setLoaded({ id, order: next })} />
        </header>
      }
    >
      <section aria-labelledby="follow-title" className="flex flex-col gap-5">
        <h2 id="follow-title" className={orderH2}>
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
            Checked out as a guest?{' '}
            <Link to="/order/track" className="text-cherry hover:text-ink">
              Track your order
            </Link>{' '}
            with order number <span className="font-mono text-ink">{order.id}</span> and your email or phone. The emails we send link
            back to this page too.
          </p>
        </div>
      </section>
    </OrderView>
  )
}

function PaymentState({ order, linkKey, onChange }: { order: PlacedOrder; linkKey?: string; onChange: (order: PlacedOrder) => void }) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string>()
  const text = 'text-[15px] leading-[1.6] text-ink-2 md:text-[17px]'

  const run = async (open: boolean) => {
    setBusy(true)
    setMessage(undefined)
    try {
      if (open) await openSnap(await payOrder(order.id, linkKey))
      const next = await checkPayment(order.id, linkKey)
      if (next.status === 'pending') setMessage('Not paid yet. Once you finish paying, it can take a minute to show here.')
      onChange(next)
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Check your connection and try again.')
    }
    setBusy(false)
  }

  if (order.status === 'cancelled')
    return (
      <p className={text}>
        <span className="font-semibold text-ink">This order is cancelled.</span> The payment didn’t go through or ran out of time, so you
        haven’t been charged.{' '}
        <Link to="/checkout" className="text-cherry hover:text-ink">
          Back to checkout
        </Link>
      </p>
    )
  if (order.status !== 'pending')
    return (
      <p className={text}>
        <span className="font-semibold text-ink">Payment received.</span> We’ll pack and ship it next.
      </p>
    )
  return (
    <div className="flex flex-col gap-3">
      <p className={text}>
        <span className="font-semibold text-ink">Waiting for your payment.</span> Paying by QRIS or bank transfer? Finish it in your bank or
        e-wallet app. This page shows it once Midtrans confirms.
      </p>
      <div className="flex flex-wrap gap-2.5">
        <Button type="button" aria-disabled={busy} onClick={() => !busy && run(true)} className="h-12 px-5 text-[15px] aria-disabled:opacity-60">
          Show payment details
        </Button>
        <Button type="button" variant="outline" aria-disabled={busy} onClick={() => !busy && run(false)} className="h-12 px-5 text-[15px] aria-disabled:opacity-60">
          {busy ? 'Checking…' : 'Check payment'}
        </Button>
      </div>
      <p aria-live="polite" className="text-[15px] text-ink-2">
        {message}
      </p>
    </div>
  )
}
