import { AlertCircle, CreditCard, Lock, Truck } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { cancelUnpaidOrder, getCoffees, getCustomer, getSavedAddresses, payOrder, placeOrder } from '@/api'
import { useCart } from '@/cart/cart-context'
import { Field } from '@/components/common/field'
import { Ph } from '@/components/common/ph'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { WHATSAPP_URL } from '@/lib/contact'
import { formatIDR } from '@/lib/format'
import { itemLabel } from '@/lib/options'
import { openSnap } from '@/lib/snap'
import type { Coffee, Customer, SavedAddress } from '@/types'

const wrap = 'mx-auto w-full max-w-[1360px] px-6 md:px-14'
const h2 = 'font-heading text-[22px] leading-tight font-semibold tracking-[-0.015em] md:text-2xl'

export function CheckoutPage() {
  const { lines, count, setOpen } = useCart()
  const [params, setParams] = useSearchParams()
  const [coffees, setCoffees] = useState<Coffee[]>()
  const [customer, setCustomer] = useState<Customer>()
  const [address, setAddress] = useState<SavedAddress>()
  const [placing, setPlacing] = useState(false)
  const [error, setError] = useState<string>()
  const [invalid, setInvalid] = useState<Record<string, string>>({})
  const busy = useRef(false)
  const navigate = useNavigate()
  useEffect(() => {
    Promise.all([getCoffees(), getCustomer(), getSavedAddresses()]).then(([c, who, saved]) => {
      setCustomer(who)
      setAddress(saved[0])
      setCoffees(c)
    })
  }, [])

  if (!coffees)
    return (
      <section aria-busy="true" className={`${wrap} min-h-svh py-16`}>
        <h1 className="sr-only">Check out</h1>
      </section>
    )
  const items = lines.flatMap((line) => {
    const coffee = coffees.find((c) => c.slug === line.slug)
    const offer = coffee?.offers[line.size]
    return coffee && offer ? [{ line, coffee, offer }] : []
  })

  if (!items.length) {
    return (
      <section className={`${wrap} flex flex-col items-start gap-4 py-16 md:py-24`}>
        <h1 className="text-4xl md:text-6xl">Nothing to check out yet</h1>
        <p className="text-ink-2">Your cart is empty. Two questions and we’ll match you to a coffee.</p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Button asChild className="h-12 px-5 text-[15px]">
            <Link to="/find">Find your coffee</Link>
          </Button>
          <Link to="/shop" className="hit text-[15px] text-ink-2 underline decoration-line-strong underline-offset-4 hover:text-ink">
            or browse all coffee
          </Link>
        </div>
      </section>
    )
  }

  const subtotal = items.reduce((sum, { line, offer }) => sum + offer.price * line.qty, 0)
  const soldOut = items.some(({ offer }) => offer.soldOut)

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (busy.current || soldOut) return
    const form = e.currentTarget
    const f = new FormData(form)
    const get = (k: string) => String(f.get(k) ?? '').trim()
    const bad: Record<string, string> = {}
    if (!get('email') || (form.elements.namedItem('email') as HTMLInputElement).validity.typeMismatch) bad.email = 'Enter an email like name@example.com.'
    if (get('phone').replace(/\D/g, '').length < 8) bad.phone = 'Enter a phone number we can WhatsApp, with at least 8 digits.'
    if (!get('name')) bad.name = 'Enter the name to deliver to.'
    if (!get('address')) bad.address = 'Enter your street address.'
    if (!get('city')) bad.city = 'Enter your city.'
    if (!/^\d{5}$/.test(get('postal'))) bad.postal = 'Enter your 5-digit postal code.'
    setInvalid(bad)
    const first = Object.keys(bad)[0]
    if (first) return (form.elements.namedItem(first) as HTMLElement).focus()
    busy.current = true
    setPlacing(true)
    setError(undefined)
    if (params.has('payment')) setParams({}, { replace: true })
    let placed: string | undefined
    try {
      const order = await placeOrder({
        lines: items.map(({ line }) => line),
        contact: { email: get('email'), phone: get('phone') },
        address: { name: get('name'), street: get('address'), city: get('city'), postal: get('postal'), note: get('note') || undefined },
      })
      placed = order.id
      const result = await openSnap(await payOrder(order.id))
      if (result === 'paid' || result === 'pending') return navigate(`/order/${order.id}/thanks`)
      await cancelUnpaidOrder(order.id).catch(() => undefined)
      busy.current = false
      setPlacing(false)
      navigate('/checkout?payment=failed')
    } catch (err) {
      if (placed) await cancelUnpaidOrder(placed).catch(() => undefined)
      setError(err instanceof Error ? err.message : 'Check your connection and try again.')
      busy.current = false
      setPlacing(false)
    }
  }

  const submit = (note: string) => (
    <div className="flex flex-col gap-3">
      <div aria-live="polite">
        {error && (
          <p role="alert" className="flex gap-2.5 rounded-lg border border-destructive/40 bg-paper p-3.5 text-[15px] leading-[1.5]">
            <AlertCircle aria-hidden className="mt-0.5 size-[18px] flex-none text-destructive" strokeWidth={1.6} />
            <span>
              <span className="font-semibold">Your order wasn’t placed.</span> {error}
            </span>
          </p>
        )}
      </div>
      <Button type="submit" aria-disabled={placing || soldOut} className="h-13 gap-2 text-base aria-disabled:opacity-60" aria-describedby={note}>
        <Lock aria-hidden className="size-[18px]" strokeWidth={1.6} />
        {placing ? 'Opening payment…' : `Pay ${formatIDR(subtotal)}`}
      </Button>
      <p id={note} className="text-center text-[13px] leading-[1.5] text-ink-2">
        {soldOut ? 'Remove the sold-out coffee first. ' : ''}Shipping isn’t in this payment: [how shipping is paid: to confirm].
      </p>
    </div>
  )

  return (
    <div className={`${wrap} pt-8 pb-14 md:pt-[clamp(40px,5vw,80px)] md:pb-[clamp(96px,10vw,160px)]`}>
      <h1 className="text-[36px] leading-none tracking-[-0.03em] md:text-[clamp(40px,4.4vw,64px)]">Check out</h1>

      {params.get('payment') === 'failed' && (
        <div role="alert" className="mt-6 flex max-w-[640px] gap-4 rounded-lg border border-destructive/40 bg-paper p-4 md:mt-8 md:p-5">
          <AlertCircle aria-hidden className="mt-0.5 size-[22px] flex-none text-destructive" strokeWidth={1.6} />
          <div className="flex flex-col gap-1">
            <p className="font-semibold">Payment didn’t go through</p>
            <p className="text-[15px] leading-[1.55] text-ink-2">
              You haven’t been charged. Your cart is saved: try again or pick another payment method.
            </p>
            <a href={WHATSAPP_URL} target="_blank" rel="noopener" className="flex min-h-11 items-center self-start text-[15px] font-medium text-cherry hover:text-ink">
              Need help? WhatsApp us
            </a>
          </div>
        </div>
      )}

      <form
        noValidate
        onSubmit={onSubmit}
        onInput={(e) => {
          const name = (e.target as HTMLInputElement).name
          if (invalid[name]) setInvalid((v) => ({ ...v, [name]: '' }))
        }}
        className="mt-8 grid gap-12 md:mt-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:items-start lg:gap-[clamp(32px,5vw,88px)]">
        <aside className="flex flex-col gap-8 lg:sticky lg:top-28 lg:col-start-2 lg:row-start-1">
          <section aria-labelledby="order-title" className="flex flex-col border-y-2 border-ink pt-4 pb-5">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="order-title" className="font-heading text-xl font-semibold tracking-[-0.01em]">
                Your order <span className="font-mono text-sm font-normal text-ash">({count})</span>
              </h2>
              <button type="button" onClick={() => setOpen(true)} className="hit text-[15px] font-medium text-cherry hover:text-ink">
                Edit cart
              </button>
            </div>
            <ul className="mt-5 flex flex-col gap-4">
              {items.map(({ line, coffee, offer }) => (
                <li key={`${line.slug}-${line.size}-${line.grind}`} className="flex items-center gap-3.5">
                  <img src={coffee.image} alt="" className="size-14 flex-none rounded-lg object-cover" />
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate font-heading text-base font-semibold tracking-[-0.01em]">{coffee.name}</span>
                    <span className="text-[13px] text-ash">
                      {itemLabel(line.size, line.grind)}, qty {line.qty}
                    </span>
                    {offer.soldOut && <span className="text-[13px] font-semibold text-cherry">Sold out. Remove it in your cart.</span>}
                  </div>
                  <span className="font-mono text-sm whitespace-nowrap tabular-nums">{formatIDR(offer.price * line.qty)}</span>
                </li>
              ))}
            </ul>
            <dl aria-label="What you pay" className="mt-7 flex flex-col gap-2 font-mono text-[13px] tabular-nums md:text-sm">
              <div className="flex items-baseline justify-between gap-4">
                <dt className="label">Subtotal</dt>
                <dd>{formatIDR(subtotal)}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="label">Shipping</dt>
                <dd className="text-right text-ash">[Rate after your address]</dd>
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-4 border-t border-line pt-3.5 text-[15px]">
                <dt className="font-sans font-semibold">Total</dt>
                <dd className="text-right">
                  {formatIDR(subtotal)} <span className="text-ash">+ shipping</span>
                </dd>
              </div>
            </dl>
          </section>

          <div className="hidden md:block">{submit('pay-note-summary')}</div>
        </aside>

        <div className="flex flex-col gap-12 lg:col-start-1 lg:row-start-1">
          <section aria-labelledby="contact-title" className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <h2 id="contact-title" className={h2}>
                Contact
              </h2>
              <p className="text-[15px] text-ink-2">
                For your receipt and courier updates.
                {!customer && (
                  <>
                    {' '}No account needed.{' '}
                    <Link to="/account" className="text-cherry hover:text-ink">
                      Sign in
                    </Link>
                  </>
                )}
              </p>
            </div>
            <div className="grid gap-3.5 md:grid-cols-2">
              <Field label="Email" name="email" error={invalid.email} type="email" autoComplete="email" defaultValue={customer?.email} required />
              <Field label="Phone (WhatsApp)" name="phone" error={invalid.phone} type="tel" autoComplete="tel" inputMode="tel" defaultValue={address?.phone} required />
            </div>
          </section>

          <section aria-labelledby="ship-title" className="flex flex-col gap-5">
            <h2 id="ship-title" className={h2}>
              Delivery
            </h2>
            <div className="grid gap-3.5 md:grid-cols-2">
              <Field label="Full name" name="name" error={invalid.name} autoComplete="name" defaultValue={address?.name ?? customer?.name} required className="md:col-span-2" />
              <Field label="Street address" name="address" error={invalid.address} autoComplete="street-address" defaultValue={address?.street} required className="md:col-span-2" />
              <Field label="City" name="city" error={invalid.city} autoComplete="address-level2" defaultValue={address?.city} required />
              <Field label="Postal code" name="postal" error={invalid.postal} autoComplete="postal-code" inputMode="numeric" defaultValue={address?.postal} required />
              <label className="flex flex-col gap-2.5 text-[13px] font-medium md:col-span-2">
                Note for the courier (optional)
                <Textarea name="note" rows={3} defaultValue={address?.note} className="border-line-strong bg-paper px-3.5 py-3 text-base font-normal md:text-base" />
              </label>
            </div>
          </section>

          <section aria-labelledby="courier-title" className="flex flex-col gap-5">
            <h2 id="courier-title" className={h2}>
              Courier
            </h2>
            <div className="flex flex-col gap-3 rounded-lg border border-dashed border-line-strong bg-band p-5">
              <span className="flex items-center gap-3 font-medium">
                <Truck aria-hidden className="size-5 text-crema" strokeWidth={1.6} />
                Live rates (not connected yet)
              </span>
              <p className="text-[15px] leading-[1.55] text-ink-2">
                <Ph text="Courier choices and prices for your address appear here. JNE, Sentral Cargo, and instant and same-day. Shipping Monday to Saturday, paid by 3 pm ships the same day. Orders from Rp 300.000 get Rp 15.000 off shipping." />
              </p>
            </div>
          </section>

          <section aria-labelledby="payment-title" className="flex flex-col gap-5">
            <h2 id="payment-title" className={h2}>
              Payment
            </h2>
            <div className="flex flex-col gap-3 rounded-lg border border-line-strong bg-paper p-5">
              <span className="flex items-center gap-3 font-medium">
                <CreditCard aria-hidden className="size-5 text-crema" strokeWidth={1.6} />
                Midtrans
              </span>
              <p className="text-[15px] leading-[1.55] text-ink-2">
                After you tap Pay, a secure Midtrans window opens. Pay with QRIS, GoPay, ShopeePay or a bank transfer to a virtual account (BCA, BNI, BRI, Permata, Mandiri and other banks).
              </p>
            </div>
          </section>

          <div className="md:hidden">{submit('pay-note-form')}</div>
        </div>
      </form>
    </div>
  )
}
