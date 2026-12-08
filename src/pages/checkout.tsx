import { AlertCircle, CreditCard, Lock, TriangleAlert, Truck } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { cancelUnpaidOrder, getCoffees, getCustomer, getSavedAddresses, getShippingAreas, getShippingQuote, payOrder, placeOrder } from '@/api'
import { useCart } from '@/cart/cart-context'
import { Field } from '@/components/common/field'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { useContact } from '@/lib/nav'
import { formatIDR } from '@/lib/format'
import { itemLabel } from '@/lib/options'
import { openSnap } from '@/lib/snap'
import type { Coffee, Customer, SavedAddress, ShippingArea, ShippingQuote } from '@/types'

const wrap = 'mx-auto w-full max-w-[1360px] px-6 md:px-14'
const h2 = 'font-heading text-[22px] leading-tight font-semibold tracking-[-0.015em] md:text-2xl'

const DRAFT = 'gustavo-checkout-draft'
const FIELDS = ['email', 'phone', 'name', 'address', 'city', 'postal', 'note'] as const
type Draft = Partial<Record<(typeof FIELDS)[number], string>> & { area?: ShippingArea }

function readDraft(): Draft {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(DRAFT) ?? '{}')
    if (!saved || typeof saved !== 'object') return {}
    const d = saved as Record<string, unknown>
    const text = Object.fromEntries(FIELDS.flatMap((k) => (typeof d[k] === 'string' ? [[k, d[k]]] : [])))
    const area = d.area as ShippingArea | undefined
    return { ...text, area: typeof area?.id === 'number' && typeof area.label === 'string' ? area : undefined }
  } catch {
    return {}
  }
}

function writeDraft(form: HTMLFormElement | null, area: ShippingArea | undefined) {
  if (!form) return
  const f = new FormData(form)
  try {
    sessionStorage.setItem(DRAFT, JSON.stringify({ ...Object.fromEntries(FIELDS.map((k) => [k, String(f.get(k) ?? '')])), area }))
  } catch {
  }
}

export function CheckoutPage() {
  const contact = useContact()
  const { lines, count, setOpen } = useCart()
  const [params, setParams] = useSearchParams()
  const [coffees, setCoffees] = useState<Coffee[]>()
  const [customer, setCustomer] = useState<Customer>()
  const [address, setAddress] = useState<SavedAddress>()
  const [placing, setPlacing] = useState(false)
  const [error, setError] = useState<string>()
  const [invalid, setInvalid] = useState<Record<string, string>>({})
  const [draft] = useState(readDraft)
  const [area, setArea] = useState<ShippingArea | undefined>(draft.area)
  const [quoted, setQuoted] = useState<{ key: string; quote?: ShippingQuote; error?: string }>({ key: '' })
  const [option, setOption] = useState<string>()
  const busy = useRef(false)
  const formRef = useRef<HTMLFormElement>(null)
  const navigate = useNavigate()
  const cartKey = JSON.stringify(lines)
  useEffect(() => {
    Promise.all([getCoffees(), getCustomer(), getSavedAddresses()]).then(([c, who, saved]) => {
      setCustomer(who)
      setAddress(saved[0])
      setArea((a) => a ?? saved[0]?.area)
      setCoffees(c)
    })
  }, [])
  const quoteKey = area ? `${area.id}|${cartKey}` : ''
  useEffect(() => {
    if (!area) return
    let live = true
    const key = `${area.id}|${cartKey}`
    getShippingQuote(area, JSON.parse(cartKey)).then(
      (q) => {
        if (!live) return
        setQuoted({ key, quote: q })
        setOption((o) => (q.options.some((x) => x.id === o) ? o : q.options.toSorted((a, b) => a.cost - b.cost)[0]?.id))
      },
      (e: Error) => live && setQuoted({ key, error: e.message }),
    )
    return () => {
      live = false
    }
  }, [area, cartKey])
  const quote = quoted.key === quoteKey ? quoted.quote : undefined
  const quoteError = quoted.key === quoteKey ? quoted.error : undefined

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
  const chosen = quote?.options.find((o) => o.id === option)
  const charge = (cost: number) => Math.max(0, cost - (quote?.off ?? 0))
  const shipping = chosen && charge(chosen.cost)
  const total = subtotal + (shipping ?? 0)

  const pickArea = (a: ShippingArea) => {
    setArea(a)
    setInvalid((v) => ({ ...v, area: '' }))
    const form = formRef.current
    for (const [name, value] of [['city', a.city], ['postal', a.postal]])
      if (value && form) (form.elements.namedItem(name) as HTMLInputElement).value = value
    writeDraft(form, a)
  }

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
    if (!area) bad.area = 'Search for your area and pick it from the list.'
    else if (!chosen) bad.option = quoteError ?? 'Pick a delivery option.'
    setInvalid(bad)
    const first = Object.keys(bad)[0]
    if (first) return first === 'area' || first === 'option' ? document.getElementById(`${first}-field`)?.focus() : (form.elements.namedItem(first) as HTMLElement).focus()
    busy.current = true
    setPlacing(true)
    setError(undefined)
    if (params.has('payment')) setParams({}, { replace: true })
    let placed: string | undefined
    try {
      const order = await placeOrder({
        lines: items.map(({ line }) => line),
        contact: { email: get('email'), phone: get('phone') },
        address: { name: get('name'), street: get('address'), city: get('city'), postal: get('postal'), note: get('note') || undefined, area },
        option: chosen!.id,
      })
      placed = order.id
      const result = await openSnap(await payOrder(order.id))
      if (result === 'paid' || result === 'pending') {
        sessionStorage.removeItem(DRAFT)
        return navigate(`/order/${order.id}/thanks`)
      }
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
              <span className="font-semibold">Your order wasn’t placed.</span> {error}{' '}
              <a href={contact.wa} target="_blank" rel="noopener" className="font-medium text-cherry hover:text-ink">
                Need help? WhatsApp us
              </a>
            </span>
          </p>
        )}
      </div>
      <Button type="submit" aria-disabled={placing || soldOut} className="h-13 gap-2 text-base aria-disabled:opacity-60" aria-describedby={note}>
        <Lock aria-hidden className="size-[18px]" strokeWidth={1.6} />
        {placing ? 'Opening payment…' : `Pay ${formatIDR(total)}`}
      </Button>
      <p id={note} className="text-center text-[13px] leading-[1.5] text-ink-2">
        {soldOut ? 'Remove the sold-out coffee first. ' : ''}
        {chosen ? `Includes ${chosen.name} ${chosen.service} shipping.` : 'Pick your area to add shipping.'}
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
            <a href={contact.wa} target="_blank" rel="noopener" className="flex min-h-11 items-center self-start text-[15px] font-medium text-cherry hover:text-ink">
              Need help? WhatsApp us
            </a>
          </div>
        </div>
      )}

      <form
        ref={formRef}
        noValidate
        onSubmit={onSubmit}
        onInput={(e) => {
          const name = (e.target as HTMLInputElement).name
          if (invalid[name]) setInvalid((v) => ({ ...v, [name]: '' }))
          if ((FIELDS as readonly string[]).includes(name)) writeDraft(e.currentTarget, area)
        }}
        className="mt-8 grid gap-12 md:mt-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:items-start lg:gap-[clamp(32px,5vw,88px)]">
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
              <Field label="Email" name="email" error={invalid.email} type="email" autoComplete="email" defaultValue={draft.email || customer?.email} required />
              <Field label="Phone (WhatsApp)" name="phone" error={invalid.phone} type="tel" autoComplete="tel" inputMode="tel" defaultValue={draft.phone || address?.phone} required />
            </div>
          </section>

          <section aria-labelledby="ship-title" className="flex flex-col gap-5">
            <h2 id="ship-title" className={h2}>
              Delivery
            </h2>
            <div className="grid gap-3.5 md:grid-cols-2">
              <Field label="Full name" name="name" error={invalid.name} autoComplete="name" defaultValue={draft.name || (address?.name ?? customer?.name)} required className="md:col-span-2" />
              <Field label="Street address" name="address" error={invalid.address} autoComplete="street-address" defaultValue={draft.address || address?.street} required className="md:col-span-2" />
              <AreaPicker area={area} onPick={pickArea} onClear={() => {
                  setArea(undefined)
                  writeDraft(formRef.current, undefined)
                }} error={invalid.area} />
              <Field label="City" name="city" error={invalid.city} autoComplete="address-level2" defaultValue={draft.city || address?.city} required />
              <Field label="Postal code" name="postal" error={invalid.postal} autoComplete="postal-code" inputMode="numeric" defaultValue={draft.postal || address?.postal} required />
              <label className="flex flex-col gap-2.5 text-[13px] font-medium md:col-span-2">
                Note for the courier (optional)
                <Textarea name="note" rows={3} defaultValue={draft.note || address?.note} className="border-line-strong bg-paper px-3.5 py-3 text-base font-normal md:text-base" />
              </label>
            </div>
          </section>

          <section aria-labelledby="courier-title" className="flex flex-col gap-5">
            <h2 id="courier-title" className={h2}>
              Courier
            </h2>
            <p className="-mt-2 text-[15px] leading-[1.55] text-ink-2">Shipping Monday to Saturday: paid by 3 pm ships the same day. Orders from Rp 300.000 get Rp 15.000 off shipping.</p>
            {!area ? (
              <p className="flex items-center gap-3 rounded-lg border border-dashed border-line-strong bg-band p-5 text-[15px] text-ink-2">
                <Truck aria-hidden className="size-5 flex-none text-crema" strokeWidth={1.6} />
                Pick your area above to see couriers and prices.
              </p>
            ) : quoteError ? (
              <p role="alert" className="flex gap-2.5 rounded-lg border border-destructive/40 bg-paper p-4 text-[15px]">
                <AlertCircle aria-hidden className="mt-0.5 size-[18px] flex-none text-destructive" strokeWidth={1.6} />
                {quoteError}
              </p>
            ) : !quote ? (
              <p aria-live="polite" className="rounded-lg border border-line p-5 text-[15px] text-ash">
                Checking couriers…
              </p>
            ) : !quote.options.length ? (
              <p role="alert" className="rounded-lg border border-line p-5 text-[15px] text-ink-2">
                No courier delivers to this area. Check the area, or{' '}
                <a href={contact.wa} target="_blank" rel="noopener" className="text-cherry hover:text-ink">
                  WhatsApp us
                </a>
                .
              </p>
            ) : (
              <fieldset id="option-field" tabIndex={-1} aria-describedby={invalid.option ? 'option-error' : undefined} className="flex flex-col gap-2.5">
                <legend className="sr-only">Delivery option</legend>
                {quote.options.map((o) => (
                  <label
                    key={o.id}
                    className="flex cursor-pointer items-center gap-3.5 rounded-lg border border-line-strong bg-paper p-4 has-checked:border-ink has-checked:ring-1 has-checked:ring-ink has-checked:ring-inset has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
                  >
                    <input type="radio" name="option" checked={option === o.id} onChange={() => setOption(o.id)} className="size-5 flex-none accent-ink" />
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="font-medium">
                        {o.name} {o.service}
                      </span>
                      {o.etd && <span className="text-[13px] text-ash">{arrives(o.etd)}</span>}
                    </span>
                    <span className="flex flex-col items-end font-mono text-sm tabular-nums">
                      {formatIDR(charge(o.cost))}
                      {charge(o.cost) < o.cost && <s className="text-[12px] text-ash">{formatIDR(o.cost)}</s>}
                    </span>
                  </label>
                ))}
                {invalid.option && (
                  <span id="option-error" className="flex items-center gap-1.5 text-[13px] text-cherry">
                    <TriangleAlert aria-hidden className="size-4 shrink-0" />
                    {invalid.option}
                  </span>
                )}
              </fieldset>
            )}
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

          <div className="lg:hidden">{submit('pay-note-form')}</div>
        </div>

        <aside className="order-first flex flex-col gap-8 lg:order-none lg:sticky lg:top-28 lg:col-start-2 lg:row-start-1">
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
                <dd className={`text-right ${shipping === undefined ? 'text-ash' : ''}`}>{shipping === undefined ? 'After your area' : formatIDR(shipping)}</dd>
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-4 border-t border-line pt-3.5 text-[15px]">
                <dt className="font-sans font-semibold">Total</dt>
                <dd className="text-right">
                  {formatIDR(total)}
                  {shipping === undefined && <span className="text-ash"> + shipping</span>}
                </dd>
              </div>
            </dl>
          </section>

          <div className="hidden lg:block">{submit('pay-note-summary')}</div>
        </aside>
      </form>
    </div>
  )
}

function arrives(etd: string) {
  const d = etd.replace(/\s*(days?|hari)\s*$/i, '')
  return d === '0' ? 'Same day' : d === '1' ? 'About 1 day' : `About ${d} days`
}

function AreaPicker({ area, onPick, onClear, error }: { area?: ShippingArea; onPick: (a: ShippingArea) => void; onClear: () => void; error?: string }) {
  const [q, setQ] = useState('')
  const [result, setResult] = useState<{ term: string; list?: ShippingArea[]; error?: string }>({ term: '' })
  const term = q.trim()
  const found = result.term === term ? result.list : undefined
  const failed = result.term === term ? result.error : undefined

  useEffect(() => {
    if (term.length < 3) return
    let live = true
    const t = setTimeout(() => {
      getShippingAreas(term).then(
        (list) => live && setResult({ term, list }),
        (e: Error) => live && setResult({ term, error: e.message }),
      )
    }, 400)
    return () => {
      live = false
      clearTimeout(t)
    }
  }, [term])

  if (area)
    return (
      <div className="flex flex-col gap-2.5 text-[13px] font-medium md:col-span-2">
        <span id="area-label">Area</span>
        <div className="flex items-center justify-between gap-3 rounded-md border border-line-strong bg-paper px-3.5 py-2.5">
          <span aria-labelledby="area-label" className="text-[15px] font-normal">
            {area.label}
          </span>
          <button
            type="button"
            id="area-field"
            onClick={() => {
              onClear()
              setQ('')
            }}
            className="hit flex-none text-[15px] text-cherry hover:text-ink"
          >
            Change
          </button>
        </div>
      </div>
    )

  return (
    <div className="flex flex-col gap-2.5 md:col-span-2">
      <label className="flex flex-col gap-2.5 text-[13px] font-medium">
        Area for shipping
        <Input
          id="area-field"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Kelurahan, kecamatan or postal code"
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby="area-help"
          className="h-13 border-line-strong bg-paper px-3.5 text-base font-normal md:text-base"
        />
      </label>
      <p id="area-help" aria-live="polite" className={`flex items-center gap-1.5 text-[13px] ${error || failed ? 'text-cherry' : 'text-ash'}`}>
        {(error || failed) && <TriangleAlert aria-hidden className="size-4 shrink-0" />}
        {failed ??
          (term.length < 3
            ? (error ?? 'Type at least 3 letters, then pick your area from the list.')
            : !found
              ? 'Searching…'
              : found.length
                ? `${found.length} ${found.length === 1 ? 'area' : 'areas'} found. Pick yours.`
                : 'No area found. Try your kecamatan or postal code.')}
      </p>
      {!!found?.length && (
        <ul aria-label="Areas" className="flex flex-col overflow-hidden rounded-md border border-line-strong bg-paper">
          {found.map((a) => (
            <li key={a.id} className="border-b border-line last:border-b-0">
              <button type="button" onClick={() => onPick(a)} className="flex min-h-11 w-full items-center px-3.5 py-2.5 text-left text-[15px] hover:bg-band focus-visible:bg-band">
                {a.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
