import { CreditCard, Lock } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { getCoffees, getCustomer, getSavedAddresses } from '@/api'
import { Field } from '@/components/common/field'
import { AreaPicker, CourierOptions } from '@/components/order/shipping'
import { Ph } from '@/components/common/ph'
import { PlanSummary } from '@/components/subscription/plan-summary'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { formatIDR } from '@/lib/format'
import { sizeLabel } from '@/lib/options'
import { shippingCharge, useShippingQuote } from '@/lib/shipping'
import { deliveryDates, formatDay, frequencyLabel, nextShipDay, planFromParams, planPrice, planToParams } from '@/lib/subscription'
import type { Coffee, Customer, SavedAddress, ShippingArea } from '@/types'

const wrap = 'mx-auto w-full max-w-[1360px] px-6 md:px-14'
const h2 = 'font-heading text-[22px] leading-tight font-semibold tracking-[-0.015em] md:text-2xl'

export function SubscribeCheckoutPage() {
  const [params] = useSearchParams()
  const plan = planFromParams(params)
  const [coffees, setCoffees] = useState<Coffee[]>()
  const [customer, setCustomer] = useState<Customer>()
  const [address, setAddress] = useState<SavedAddress>()
  const [area, setArea] = useState<ShippingArea>()
  const fields = useRef<HTMLDivElement>(null)
  useEffect(() => {
    Promise.all([getCoffees(), getCustomer(), getSavedAddresses()]).then(([c, who, saved]) => {
      setCustomer(who)
      setAddress(saved[0])
      setArea((a) => a ?? saved[0]?.area)
      setCoffees(c)
    })
  }, [])
  const chooser = plan.coffee === 'roasters-choice'
  const lines = plan.coffee && !chooser ? [{ slug: plan.coffee, size: plan.size, grind: plan.grind, qty: plan.qty }] : []
  const { quote, error: quoteError, option, setOption } = useShippingQuote(area, lines)

  if (!coffees)
    return (
      <section aria-busy="true" className={`${wrap} py-16`}>
        <h1 className="sr-only">Check out</h1>
      </section>
    )
  const coffee = coffees.find((c) => c.slug === plan.coffee)
  if (!plan.coffee || (!coffee && plan.coffee !== 'roasters-choice')) {
    return (
      <section className={`${wrap} flex flex-col items-start gap-4 py-16 md:py-24`}>
        <h1 className="text-4xl md:text-6xl">Nothing to check out yet</h1>
        <p className="text-ink-2">Build a subscription first. It takes five choices.</p>
        <Button asChild className="h-12 px-5 text-[15px]">
          <Link to="/subscribe/build">Build your subscription</Link>
        </Button>
      </section>
    )
  }
  if (coffee && (!coffee.sizes.includes(plan.size) || coffee.offers[plan.size]?.soldOut)) {
    return (
      <section className={`${wrap} flex flex-col items-start gap-4 py-16 md:py-24`}>
        <h1 className="text-4xl md:text-6xl">{coffee.soldOut ? `${coffee.name} is sold out` : `${sizeLabel(plan.size)} isn’t available`}</h1>
        <p className="text-ink-2">
          {coffee.soldOut
            ? 'Pick another coffee. The rest of your plan stays as it is.'
            : `${coffee.name} isn’t available in ${sizeLabel(plan.size)} right now. Pick another size.`}
        </p>
        <Button asChild className="h-12 px-5 text-[15px]">
          <Link to={`/subscribe/build?${planToParams(plan)}`}>Change your plan</Link>
        </Button>
      </section>
    )
  }

  const first = nextShipDay()
  const upcoming = deliveryDates(first, plan.every, 3)
  const price = planPrice(plan, coffee)
  const rhythm = frequencyLabel(plan.every).toLowerCase()
  const edit = `/subscribe/build?${planToParams(plan)}`
  const chosen = quote?.options.find((o) => o.id === option)
  const shipping = chosen && shippingCharge(chosen.cost, quote)

  const pickArea = (a: ShippingArea) => {
    setArea(a)
    for (const [name, value] of [['city', a.city], ['postal', a.postal]]) {
      const input = fields.current?.querySelector<HTMLInputElement>(`[name="${name}"]`)
      if (value && input) input.value = value
    }
  }

  const submit = (
    <div className="flex flex-col gap-3">
      <p className="text-[13px] leading-[1.55] text-ink-2">
        Your subscription renews {rhythm} until you pause or cancel it from your subscription page.
      </p>
      <Button disabled className="h-13 gap-2 text-base" aria-describedby="not-connected">
        <Lock aria-hidden className="size-[18px]" strokeWidth={1.6} />
        Start subscription
      </Button>
      <p id="not-connected" className="text-center font-mono text-[11px] tracking-[0.02em] text-ash">
        Opens when payments are connected. Nothing is charged.
      </p>
    </div>
  )

  return (
    <div className={`${wrap} pt-8 pb-14 md:pt-[clamp(40px,5vw,80px)] md:pb-[clamp(96px,10vw,160px)]`}>
      <h1 className="text-[36px] leading-none tracking-[-0.03em] md:text-[clamp(40px,4.4vw,64px)]">Check out</h1>

      <div className="mt-8 grid gap-12 md:mt-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:items-start lg:gap-[clamp(32px,5vw,88px)]">
        <aside className="flex flex-col gap-8 lg:sticky lg:top-28 lg:col-start-2 lg:row-start-1">
          <PlanSummary
            plan={plan}
            coffee={coffee}
            first={first}
            plain
            action={
              <Link to={edit} className="hit text-[15px] font-medium text-cherry hover:text-ink">
                Change plan
              </Link>
            }
          >
            <dl aria-label="What you pay" className="mt-7 flex flex-col gap-2 font-mono text-[13px] tabular-nums md:text-sm">
              <div className="flex items-baseline justify-between gap-4">
                <dt className="label">Subscriber price</dt>
                <dd className="text-right text-ash">[To confirm]</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="label">Shipping</dt>
                <dd className={`text-right ${shipping === undefined ? 'text-ash' : ''}`}>
                  {shipping === undefined ? 'After your area' : `${formatIDR(shipping)} per delivery`}
                </dd>
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-4 border-t border-line pt-3.5 text-[15px]">
                <dt className="font-sans font-semibold">Due today</dt>
                <dd className="text-right text-ash">[First charge: to confirm]</dd>
              </div>
            </dl>
          </PlanSummary>

          <section aria-label="After the first delivery" className="-mt-2 flex flex-col gap-3">
            <p className="text-[15px] leading-[1.55]">
              Then{' '}
              <span className="font-mono tabular-nums">{price === undefined ? '[price]' : `from ${formatIDR(price)}`}</span> plus
              shipping, <b className="font-semibold">{rhythm}</b>.
            </p>
            <ul className="flex flex-col gap-1.5 font-mono text-[13px] text-ink-2 tabular-nums">
              {upcoming.map((d, i) => (
                <li key={d.toISOString()} className="flex justify-between gap-3">
                  <span>Delivery {i + 1}</span>
                  <span>Ships {formatDay(d, true)}</span>
                </li>
              ))}
            </ul>
            <p className="text-[13px] text-ash">
              <Ph text="Charged [when each delivery ships, or monthly: to confirm]. Example dates; cut-off [to confirm]." />
            </p>
          </section>

          <div className="hidden md:block">{submit}</div>
        </aside>

        <div className="flex flex-col gap-12 lg:col-start-1 lg:row-start-1">
          <section aria-labelledby="ship-title" className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <h2 id="ship-title" className={h2}>
                Delivery
              </h2>
              <p className="text-[15px] text-ink-2">Where every bag goes. You can change it before any delivery.</p>
            </div>
            <div ref={fields} className="grid gap-3.5 md:grid-cols-2">
              <Field label="Full name" name="name" autoComplete="name" defaultValue={address?.name ?? customer?.name} required />
              <Field label="Phone (WhatsApp)" name="phone" type="tel" autoComplete="tel" inputMode="tel" defaultValue={address?.phone} required />
              <Field label="Email" name="email" type="email" autoComplete="email" defaultValue={customer?.email} required className="md:col-span-2" />
              <Field label="Street address" name="address" autoComplete="street-address" defaultValue={address?.street} required className="md:col-span-2" />
              <AreaPicker area={area} onPick={pickArea} onClear={() => setArea(undefined)} />
              <Field label="City" name="city" autoComplete="address-level2" defaultValue={address?.city} required />
              <Field label="Postal code" name="postal" autoComplete="postal-code" inputMode="numeric" defaultValue={address?.postal} required />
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
            <p className="-mt-2 text-[15px] leading-[1.55] text-ink-2">
              JNE or Sentral Cargo, anywhere in Indonesia. Prices are for one delivery of your plan today.
            </p>
            {chooser ? (
              <p className="rounded-lg border border-dashed border-line-strong bg-band p-5 text-[15px] text-ink-2">
                <Ph text="Roaster's choice changes coffee each time, so shipping is quoted per delivery [to confirm]." />
              </p>
            ) : (
              <CourierOptions area={area} quote={quote} error={quoteError} option={option} onPick={setOption} />
            )}
          </section>

          <section aria-labelledby="payment-title" className="flex flex-col gap-5">
            <h2 id="payment-title" className={h2}>
              Payment
            </h2>
            <div className="flex flex-col gap-3 rounded-lg border border-dashed border-line-strong bg-band p-5">
              <span className="flex items-center gap-3 font-medium">
                <CreditCard aria-hidden className="size-5 text-crema" strokeWidth={1.6} />
                Midtrans (not connected yet)
              </span>
              <p className="text-[15px] leading-[1.55] text-ink-2">
                <Ph text="Recurring payments need a saved card or e-wallet. Which methods support it: [to confirm with Midtrans]." />
              </p>
            </div>
          </section>

          <div className="md:hidden">{submit}</div>
        </div>
      </div>
    </div>
  )
}
