import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { getPlacedOrder } from '@/api'
import { useCart } from '@/cart/cart-context'
import { Ph } from '@/components/common/ph'
import { OrderView, orderH2, orderWrap } from '@/components/order/order-view'
import { WHATSAPP_URL } from '@/lib/contact'
import type { PlacedOrder } from '@/types'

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
      <section className={`${orderWrap} flex flex-col items-start gap-4 py-16 md:py-24`}>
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

  const firstName = order.address.name.split(' ')[0]

  return (
    <OrderView
      order={order}
      header={
        <header className="flex flex-col gap-3">
          <p className="label">
            Order <span className="text-ink">{order.id}</span>
            {order.sample && ' · Sample order'}
          </p>
          <h1 className="text-[40px] leading-[1.02] tracking-[-0.03em] md:text-[clamp(44px,4.8vw,72px)]">Thank you, {firstName}.</h1>
          <p className="text-[15px] leading-[1.6] text-ink-2 md:text-[17px]">
            <Ph text={`We've got your order. A receipt goes to ${order.contact.email} [receipt emails to confirm].`} />
          </p>
          {order.status === 'pending' && (
            <p className="text-[15px] leading-[1.6] text-ink-2 md:text-[17px]">
              <Ph text="Payments aren't connected yet, so nothing has been charged. How to pay: [to confirm]." />
            </p>
          )}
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
            with order number <span className="font-mono text-ink">{order.id}</span> and your email or phone.{' '}
            <Ph text="We'll also send updates by [email or WhatsApp: to confirm]." />
          </p>
        </div>
      </section>
    </OrderView>
  )
}
