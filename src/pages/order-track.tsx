import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { AlertCircle, ArrowLeft } from 'lucide-react'
import { findOrder } from '@/api'
import { Field } from '@/components/common/field'
import { OrderView, orderWrap } from '@/components/order/order-view'
import { Button } from '@/components/ui/button'
import { useContact } from '@/lib/nav'
import { orderStatusLabel } from '@/lib/options'
import type { TrackedOrder } from '@/types'

export function OrderTrackPage() {
  const contact = useContact()
  const [order, setOrder] = useState<TrackedOrder | null>(null)
  const [failed, setFailed] = useState<string>()
  const [pending, setPending] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const switched = useRef(false)

  useEffect(() => {
    if (!switched.current) return
    window.scrollTo(0, 0)
    heading.current?.focus()
  }, [order])

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (pending) return
    const f = new FormData(e.currentTarget)
    setPending(true)
    const found = await findOrder(String(f.get('number') ?? ''), String(f.get('contact') ?? '')).catch((err: Error) => err)
    setPending(false)
    setFailed(
      found instanceof Error ? found.message : found ? undefined : 'Check that the order number and the email or phone match your confirmation.',
    )
    if (found && !(found instanceof Error)) {
      switched.current = true
      setOrder(found)
    }
  }

  if (order) {
    return (
      <OrderView
        order={order}
        progressTitle="Progress"
        header={
          <header className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => setOrder(null)}
              className="-ml-1 flex min-h-11 items-center gap-1.5 self-start px-1 text-[15px] font-medium text-cherry hover:text-ink"
            >
              <ArrowLeft aria-hidden className="size-4" strokeWidth={1.8} />
              Track another order
            </button>
            <p className="label">
              Order <span className="text-ink">{order.id}</span>
              {order.sample && ' (sample order)'}
            </p>
            <h1 ref={heading} tabIndex={-1} className="text-[40px] leading-[1.02] tracking-[-0.03em] outline-none md:text-[clamp(44px,4.8vw,72px)]">
              {orderStatusLabel(order.status)}
            </h1>
            {order.status === 'cancelled' && (
              <p className="text-[15px] leading-[1.6] text-ink-2 md:text-[17px]">
                The payment didn’t go through or ran out of time, so you haven’t been charged.{' '}
                <Link to="/shop" className="text-cherry hover:text-ink">
                  Order again
                </Link>
              </p>
            )}
          </header>
        }
      />
    )
  }

  return (
    <div className={orderWrap}>
      <section
        aria-labelledby="track-title"
        className="mx-auto flex max-w-[488px] flex-col gap-[26px] pt-10 pb-12 md:pt-[clamp(56px,7vw,112px)] md:pb-[clamp(96px,10vw,160px)]"
      >
        <div className="flex flex-col gap-2.5">
          <h1 id="track-title" ref={heading} tabIndex={-1} className="text-[34px] tracking-[-0.02em] outline-none md:text-[44px]">
            Track your order
          </h1>
          <p className="text-[15px] leading-[1.6] text-ink-2 md:text-[17px]">
            Use the order number from your confirmation and the email or phone you checked out with.
          </p>
        </div>
        {failed && (
          <div role="alert" className="flex gap-4 rounded-lg border border-destructive/40 bg-paper p-4">
            <AlertCircle aria-hidden className="mt-0.5 size-[22px] flex-none text-destructive" strokeWidth={1.6} />
            <div className="flex flex-col gap-1">
              <p className="font-semibold">We can’t find that order</p>
              <p className="text-[15px] leading-[1.55] text-ink-2">{failed}</p>
              <a href={contact.wa} target="_blank" rel="noopener" className="flex min-h-11 items-center self-start text-[15px] font-medium text-cherry hover:text-ink">
                Still stuck? WhatsApp us
              </a>
            </div>
          </div>
        )}
        <form onSubmit={submit} className="flex flex-col gap-3.5">
          <Field
            label="Order number"
            name="number"
            placeholder="GCR-0000"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            required
          />
          <Field label="Email or phone" name="contact" autoComplete="email" placeholder="you@example.com" required />
          <Button type="submit" aria-disabled={pending} className="mt-1 h-13 text-base aria-disabled:opacity-60">
            {pending ? 'Finding order…' : 'Find order'}
          </Button>
        </form>
        <div className="flex flex-col items-center text-sm text-ink-2">
          <p>
            Have an account?{' '}
            <Link to="/account?tab=orders" className="inline-flex min-h-11 items-center font-medium text-ink underline underline-offset-4">
              Sign in to see your orders
            </Link>
          </p>
          <p>
            Lost your order number?{' '}
            <a href={contact.wa} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center font-medium text-ink underline underline-offset-4">
              WhatsApp us
            </a>
          </p>
        </div>
      </section>
    </div>
  )
}
