import { useCallback, useEffect, useRef, useState, type ChangeEvent, type ComponentProps, type MouseEvent, type ReactNode } from 'react'
import { Check, Plus, UserPlus, X } from 'lucide-react'
import { getAdminSession, getSettings, resetSampleData, saveSettings, settingsErrors } from '@/api/admin'
import { ApiError } from '@/api/http'
import { ConfirmDialog } from '@/components/admin/confirm-dialog'
import { Fl, PageLoad, Switch } from '@/components/admin/form-parts'
import { useAdminProducts } from '@/components/admin/products-provider'
import { LeaveGuard } from '@/components/common/leave-guard'
import { Ph } from '@/components/common/ph'
import { btnGhost, btnInk, btnSaved, fieldClass, floatBar, money, moneyText, parseMoney, pillBtn } from '@/lib/admin'
import { useAdminTitle } from '@/lib/admin-route'
import { useMedia } from '@/lib/use-media'
import { cn } from '@/lib/utils'
import type { AdminNotice, PaymentMethod, StoreSettings } from '@/types'

export function SettingsPage() {
  useAdminTitle('Settings')
  const [data, setData] = useState<{ settings: StoreSettings; me: string }>()
  const [error, setError] = useState('')
  const load = useCallback(() => {
    Promise.all([getSettings(), getAdminSession()])
      .then(([settings, session]) => setData({ settings, me: session?.email ?? '' }))
      .catch((e) => setError(e instanceof ApiError ? e.message : 'Check the connection and try again.'))
  }, [])
  useEffect(load, [load])
  if (!data)
    return (
      <PageLoad
        error={error}
        onRetry={() => {
          setError('')
          load()
        }}
      />
    )
  return <Settings initial={data.settings} me={data.me} />
}

const SECTIONS = [
  { id: 'store', label: 'Store details', short: 'Store' },
  { id: 'prices', label: 'Prices', short: 'Prices' },
  { id: 'shipping', label: 'Shipping', short: 'Shipping', todo: true },
  { id: 'payment', label: 'Payment', short: 'Payment' },
  { id: 'staff', label: 'Staff', short: 'Staff' },
  { id: 'notifications', label: 'Notifications', short: 'Emails' },
]

const TO_DECIDE = [
  ['shipping', 'Which Komship plan, and which courier for instant and same-day'],
  ['staff', 'Who else needs admin access'],
]

const RATES = [
  ['flat', 'Flat rates by zone', 'You set one price per area. Simple and predictable.'],
  ['live', 'Live courier rates', 'RajaOngkir quotes each courier at checkout.'],
] as const

const METHODS: [PaymentMethod, string][] = [
  ['qris', 'QRIS'],
  ['ewallet', 'E-wallets'],
  ['va', 'Bank transfer (virtual account)'],
  ['card', 'Credit and debit cards'],
]

const NOTICES: [AdminNotice, string, string][] = [
  ['low', 'Low stock', 'When a coffee drops to its alert level, set per coffee on its edit page.'],
  ['sold', 'Sold out', 'When a size hits 0 and shows “Sold out” on the shop.'],
  ['paid', 'New paid order', 'One email per order, with the bags to pack.'],
  ['sheet', 'Morning roast sheet', 'Today’s roast sheet at 7 am (Jakarta time), Monday to Saturday, when there are paid orders to roast.'],
]

const field = cn(fieldClass, 'w-full border')
const optional = <span className="font-normal text-ash"> (optional)</span>
const stateTag = 'rounded-full border border-cherry px-2.5 py-0.5 font-mono text-[11px] tracking-[0.06em] whitespace-nowrap text-cherry uppercase'
const dashed = 'rounded-[4px] border border-dashed border-line-strong p-4 text-sm text-ink-2'

function Settings({ initial, me }: { initial: StoreSettings; me: string }) {
  const { notify } = useAdminProducts()
  const wide = useMedia('(min-width: 768px)')
  const [saved, setSaved] = useState(initial)
  const [form, setForm] = useState(initial)
  const [tried, setTried] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [busy, setBusy] = useState(false)
  const [justSaved, setJustSaved] = useState(false)
  const [error, setError] = useState('')
  const [focusTick, setFocusTick] = useState(0)
  const focusNext = useRef<string>(undefined)
  const heading = useRef<HTMLHeadingElement>(null)

  const dirty = JSON.stringify(form) !== JSON.stringify(saved)
  const showBar = dirty || justSaved || !!error
  const errors = tried ? settingsErrors(filled(form)) : {}

  useEffect(() => {
    if (!justSaved) return
    const t = setTimeout(() => setJustSaved(false), 2000)
    return () => clearTimeout(t)
  }, [justSaved])

  useEffect(() => {
    const key = focusNext.current
    if (!key) return
    focusNext.current = undefined
    document.querySelector<HTMLElement>(`[data-focus="${key}"]`)?.focus()
  }, [form, focusTick])

  const set = (change: Partial<StoreSettings>) => {
    setForm((f) => ({ ...f, ...change }))
    setError('')
  }
  const text = (key: 'name' | 'email' | 'whatsapp' | 'days' | 'address' | 'city' | 'notifyEmail') => ({
    value: form[key],
    onChange: (e: ChangeEvent<HTMLInputElement>) => set({ [key]: e.target.value }),
    'data-focus': key,
    'aria-invalid': key in errors || undefined,
  })
  const zone = (id: string, change: Partial<StoreSettings['zones'][number]>) => set({ zones: form.zones.map((z) => (z.id === id ? { ...z, ...change } : z)) })

  const addZone = () => {
    const id = crypto.randomUUID()
    focusNext.current = `zone:${id}`
    set({ zones: [...form.zones, { id, name: '', days: '' }] })
  }

  const removeZone = (i: number) => {
    const next = form.zones.toSpliced(i, 1)
    focusNext.current = next.length ? `zone:${next[Math.max(0, i - 1)].id}` : 'add-zone'
    set({ zones: next })
  }

  const save = async () => {
    const bad = Object.keys(settingsErrors(filled(form)))[0]
    if (bad) {
      setTried(true)
      focusNext.current = bad
      setFocusTick((n) => n + 1)
      return
    }
    setBusy(true)
    try {
      const next = await saveSettings(filled(form))
      setSaved(next)
      setForm((cur) => (cur === form ? next : cur))
      setTried(false)
      setError('')
      setJustSaved(true)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const discard = () => {
    setForm(saved)
    setTried(false)
    setError('')
    setConfirm(false)
    notify('Changes discarded')
  }

  const jump = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault()
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    document.getElementById(id)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
    document.getElementById(`${id}-h`)?.focus({ preventScroll: true })
  }

  const toDecide = (
    <section aria-labelledby="decide-h" className="mx-4 flex flex-col gap-1.5 rounded-[4px] border p-4 md:mx-0 md:px-6 md:py-5">
      <h2 id="decide-h" className="font-sans text-[15px] font-semibold tracking-normal">
        Still to decide with Gustavo
      </h2>
      <p className="text-[13px] text-ash">Until then each setting below keeps the default shown.</p>
      <ul className="mt-1 list-disc pl-[18px] text-sm md:[columns:2_280px] md:gap-x-8">
        {TO_DECIDE.map(([id, label]) => (
          <li key={label}>
            <a href={`#${id}`} onClick={(e) => jump(e, id)} className="inline-flex min-h-11 items-center text-cherry underline underline-offset-3 hover:text-ink md:min-h-8">
              {label}
            </a>
          </li>
        ))}
      </ul>
    </section>
  )

  const pills = (
    <nav aria-label="Settings sections" className="flex gap-2 overflow-x-auto px-6 [scrollbar-width:none] md:flex-wrap md:px-0 @min-[900px]:hidden">
      {SECTIONS.map((s) => (
        <a key={s.id} href={`#${s.id}`} onClick={(e) => jump(e, s.id)} className={pillBtn}>
          {wide ? s.label : s.short}
        </a>
      ))}
    </nav>
  )

  const side = (
    <nav aria-label="Settings sections" className="sticky top-6 hidden flex-col gap-0.5 @min-[900px]:flex">
      {SECTIONS.map((s) => (
        <a
          key={s.id}
          href={`#${s.id}`}
          onClick={(e) => jump(e, s.id)}
          className="flex min-h-11 items-center gap-2 rounded-[4px] px-3 text-sm font-medium whitespace-nowrap text-ink-2 transition-colors duration-150 hover:bg-sand hover:text-ink"
        >
          {s.label}
          {s.todo && <span className="ml-auto font-mono text-[11px] text-cherry">To set up</span>}
        </a>
      ))}
    </nav>
  )

  const sections = (
    <div className="flex min-w-0 flex-col gap-4 md:gap-6">
      <Card id="store" title="Store details" hint="Name, email, WhatsApp and service days show in the shop footer, its WhatsApp links and every email. Address and city aren't shown anywhere yet.">
        <div className="grid gap-5 md:grid-cols-2">
          <Fl label="Store name" error={errors.name}>
            <input type="text" autoComplete="organization" {...text('name')} className={field} />
          </Fl>
          <Fl label="Contact email" error={errors.email}>
            <input type="email" autoComplete="email" {...text('email')} className={field} />
          </Fl>
          <Fl label="WhatsApp" hint="Every WhatsApp link in the shop and the emails.">
            <input type="tel" autoComplete="tel" {...text('whatsapp')} className={cn(field, 'font-mono')} />
          </Fl>
          <Fl label="Service days" hint="Shown in the shop's top strip and footer, like “Monday to Saturday”.">
            <input type="text" {...text('days')} className={field} />
          </Fl>
          <Fl label="Roastery address" hint="Also the ship-from address.">
            <input type="text" autoComplete="street-address" placeholder="[Roastery address]" {...text('address')} className={field} />
          </Fl>
          <Fl label="City">
            <input type="text" autoComplete="address-level2" placeholder="[City]" {...text('city')} className={field} />
          </Fl>
        </div>
        <div className="grid gap-5 border-t border-sand pt-4 md:grid-cols-2 md:pt-6">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold">Shop languages</span>
            <p className="flex min-h-11 items-center text-[15px]">English (default) and Bahasa Indonesia</p>
            <span className="text-[13px] text-ash">Indonesian lives under /id/. Not built yet.</span>
          </div>
        </div>
      </Card>

      <Card id="prices" title="Prices">
        <div className="grid gap-5 md:grid-cols-2">
          <Fl label="Discount on every coffee, %" hint="Taken off each size's price in the shop and at checkout, with the regular price struck through. 0 turns it off." error={errors.discount}>
            <input
              type="text"
              inputMode="numeric"
              data-focus="discount"
              value={Number.isInteger(form.discount) ? form.discount : ''}
              onChange={(e) => /^\d{0,2}$/.test(e.target.value) && set({ discount: e.target.value ? Number(e.target.value) : NaN })}
              aria-invalid={'discount' in errors || undefined}
              className={cn(field, 'font-mono')}
            />
          </Fl>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold">Price format</span>
            <p className="flex min-h-11 items-center font-mono text-[15px]">Rp 95.000</p>
          </div>
        </div>
      </Card>

      <Card id="shipping" title="Shipping and couriers" tag="Not set up">
        <fieldset className="flex flex-col">
          <legend className="pb-2.5 text-sm font-semibold">How shipping is priced</legend>
          <div className="grid gap-2 md:grid-cols-2 md:gap-3">
            {RATES.map(([id, label, hint]) => (
              <label
                key={id}
                className="flex cursor-pointer items-start gap-3 rounded-[4px] border bg-paper p-3.5 has-checked:border-ink has-checked:ring-1 has-checked:ring-ink has-checked:ring-inset md:p-4"
              >
                <input type="radio" name="rates" checked={form.rates === id} onChange={() => set({ rates: id })} className="mt-0.5 size-[22px] shrink-0 accent-ink md:size-5" />
                <span className="flex flex-col gap-1">
                  <span className="font-semibold">{label}</span>
                  <span className="text-[13px] text-ash">{hint}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {form.rates === 'live' ? (
          <p className={dashed}>
            <Ph text="Live rates come from Komship (RajaOngkir) once it is connected, with automatic waybills and pickup. Plan: [Komship plan]" />
          </p>
        ) : (
          <div className="flex flex-col gap-2.5">
            <div aria-hidden="true" className="hidden grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_44px] gap-3 border-b pb-2.5 font-mono text-[11px] tracking-[0.08em] text-ash uppercase md:grid">
              <span>Zone</span>
              <span>Rate</span>
              <span>Delivery time</span>
            </div>
            {form.zones.length ? (
              <ul aria-label="Shipping zones" className="flex flex-col gap-2.5 md:gap-0">
                {form.zones.map((z, i) => (
                  <li
                    key={z.id}
                    className="grid grid-cols-[minmax(0,1fr)_44px] gap-3 rounded-[4px] bg-stone p-3.5 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_44px] md:items-center md:rounded-none md:border-b md:border-sand md:bg-transparent md:px-0 md:py-3"
                  >
                    <ZoneField label="Zone" className="max-md:col-span-2" error={errors[`zone:${z.id}`]}>
                      <input type="text" data-focus={`zone:${z.id}`} placeholder="[Zone]" value={z.name} onChange={(e) => zone(z.id, { name: e.target.value })} aria-invalid={!!errors[`zone:${z.id}`] || undefined} className={field} />
                    </ZoneField>
                    <ZoneField label="Rate" className="max-md:col-span-2">
                      <Rp placeholder="[Rate]" value={z.rate} onValue={(rate) => zone(z.id, { rate })} />
                    </ZoneField>
                    <ZoneField label="Delivery time" className="max-md:col-start-1">
                      <input type="text" placeholder="[Days]" value={z.days} onChange={(e) => zone(z.id, { days: e.target.value })} className={field} />
                    </ZoneField>
                    <button
                      type="button"
                      aria-label={`Remove zone ${z.name.trim() || i + 1}`}
                      onClick={() => removeZone(i)}
                      className="flex size-11 items-center justify-center self-end rounded-[4px] text-ink-2 transition-colors duration-150 hover:bg-sand hover:text-ink max-md:mb-0.5 md:self-center"
                    >
                      <X className="size-[18px]" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={dashed}>No zones yet.</p>
            )}
            <button type="button" data-focus="add-zone" onClick={addZone} className={cn(btnGhost, 'min-h-12 md:min-h-11 md:self-start')}>
              <Plus className="size-[18px]" strokeWidth={2} />
              Add zone
            </button>
          </div>
        )}

        <div className="flex flex-col gap-2.5 border-t border-sand pt-4">
          <span className="text-sm font-semibold">Couriers</span>
          <p className="text-[15px]">
            JNE, Sentral Cargo, and instant and same-day: <Ph text="[Instant courier]" />
          </p>
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          <Fl label={<>Order cut-off{optional}</>} hint="Orders paid before this ship the same working day.">
            <input type="time" value={form.cutoff} onChange={(e) => set({ cutoff: e.target.value })} className={cn(field, 'font-mono')} />
          </Fl>
          <Fl label={<>Shipping discount from{optional}</>} hint="Order total that earns the discount. Empty means none.">
            <Rp placeholder="[Amount]" value={form.shipOffFrom} onValue={(shipOffFrom) => set({ shipOffFrom })} />
          </Fl>
          <Fl label={<>Shipping discount{optional}</>} hint="Taken off the shipping cost.">
            <Rp placeholder="[Amount]" value={form.shipOff} onValue={(shipOff) => set({ shipOff })} />
          </Fl>
        </div>
      </Card>

      <Card id="payment" title="Payment" tag="Not connected">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[4px] bg-stone p-4 md:p-5">
          <span className="flex max-w-[520px] flex-col gap-1">
            <span className="font-semibold">Midtrans, not connected yet</span>
            <span className="text-sm text-ink-2">Customers can’t pay until it’s connected. That comes with the backend.</span>
          </span>
          <button type="button" disabled aria-describedby="pay-why" className={btnGhost}>
            Connect Midtrans
          </button>
          <span id="pay-why" className="sr-only">
            Available once the backend is built
          </span>
        </div>
        <fieldset className="flex flex-col">
          <legend className="pb-2 text-sm font-semibold">Payment methods to offer</legend>
          {METHODS.map(([id, label]) => (
            <label key={id} className="flex min-h-12 cursor-pointer items-center gap-3 text-[15px] md:min-h-11">
              <input
                type="checkbox"
                checked={form.methods.includes(id)}
                onChange={() => set({ methods: form.methods.includes(id) ? form.methods.filter((m) => m !== id) : [...form.methods, id] })}
                className="size-6 shrink-0 accent-ink md:size-5"
              />
              {label}
            </label>
          ))}
        </fieldset>
      </Card>

      <Card
        id="staff"
        title="Staff"
        action={
          <>
            <button type="button" disabled aria-describedby="staff-why" className={btnGhost}>
              <UserPlus className="size-[18px]" />
              Invite staff
            </button>
            <span id="staff-why" className="sr-only">
              Staff accounts come with the backend
            </span>
          </>
        }
      >
        <ul>
          <li className="flex flex-wrap items-center gap-3.5 border-y border-sand py-3.5">
            <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-roast font-mono text-xs text-stone">
              GC
            </span>
            <span className="flex min-w-0 flex-1 basis-44 flex-col">
              <span className="font-semibold">
                Store admin <span className="font-normal text-ash">(you)</span>
              </span>
              <span className="truncate text-sm text-ash">{me}</span>
            </span>
            <span className="rounded-full bg-ink px-2.5 py-0.5 font-mono text-[11px] tracking-[0.06em] text-paper uppercase">Full access</span>
          </li>
        </ul>
        <dl className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-1">
            <dt className="text-sm font-semibold">Full access</dt>
            <dd className="text-[13px] text-ash">Everything, including prices, settings and staff.</dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-sm font-semibold">Orders and packing</dt>
            <dd className="text-[13px] text-ash">Roast sheet, orders and stock counts. No prices or settings.</dd>
          </div>
        </dl>
      </Card>

      <Card id="notifications" title="Notifications" hint="Emails to the store when an order is paid or stock runs low.">
        <div className="md:max-w-[420px]">
          <Fl label="Send emails to" hint="Empty sends them to every admin’s sign-in email." error={errors.notifyEmail}>
            <input type="email" autoComplete="email" {...text('notifyEmail')} className={field} />
          </Fl>
        </div>
        <ul className="flex flex-col">
          {NOTICES.map(([id, label, hint]) => (
            <li key={id} className="flex items-center justify-between gap-4 border-t border-sand py-3">
              <span className="flex flex-col gap-0.5">
                <span id={`nt-${id}`} className="font-semibold md:text-[15px]">
                  {label}
                </span>
                <span id={`nt-${id}-hint`} className="text-[13px] text-ash">
                  {hint}
                </span>
              </span>
              <Switch
                on={form.notices[id]}
                aria-labelledby={`nt-${id}`}
                aria-describedby={`nt-${id}-hint`}
                onClick={() => set({ notices: { ...form.notices, [id]: !form.notices[id] } })}
              />
            </li>
          ))}
        </ul>
      </Card>

      {import.meta.env.DEV && (
        <Card id="sample" title="Sample data" hint="Products, stock, categories, orders and settings are saved on the store server.">
          <div>
            <button type="button" onClick={() => setResetting(true)} className={btnGhost}>
              Reset sample data
            </button>
          </div>
        </Card>
      )}
    </div>
  )

  const saveBar = showBar && (
    <div className={cn(floatBar, 'gap-y-2 py-3 md:py-3.5')}>
      <span role={error ? 'alert' : 'status'} className={cn('flex items-center gap-2 text-sm', error || dirty ? 'text-cherry' : 'font-semibold text-success')}>
        <span className={cn('size-2 shrink-0 rounded-full', error || dirty ? 'bg-cherry' : 'bg-success')} />
        {error || (dirty ? 'Unsaved changes' : 'All changes saved')}
      </span>
      <span className="flex flex-1 justify-end gap-2.5">
        <button type="button" disabled={!dirty} onClick={() => setConfirm(true)} className={btnGhost}>
          Discard{wide ? ' changes' : ''}
        </button>
        <button type="button" disabled={busy} onClick={save} className={cn(justSaved && !dirty ? btnSaved : btnInk, 'md:min-w-28')}>
          {justSaved && !dirty ? (
            <>
              <Check className="size-[18px]" strokeWidth={2.5} />
              Saved
            </>
          ) : (
            'Save'
          )}
        </button>
      </span>
    </div>
  )

  return (
    <div className="mx-auto flex w-full max-w-[1180px] flex-col pt-6 @container md:min-h-dvh md:px-[clamp(20px,4vw,56px)] md:pt-11">
      <div className="flex flex-col gap-4 pb-6 md:gap-7 md:pb-10">
        <header className="flex max-w-[680px] flex-col gap-2 px-6 md:gap-2.5 md:px-0">
          <h1 ref={heading} tabIndex={-1} className="text-4xl leading-[1.1] md:text-[44px] md:leading-[1.05]">
            Settings
          </h1>
          <p className="text-ink-2 md:text-base">
            Store details, shipping, payment, staff and emails. Shipping and payment stay off until the backend is built, and nothing here reaches the shop yet.
          </p>
        </header>
        {toDecide}
        {pills}
        <div className="grid items-start gap-6 @min-[900px]:grid-cols-[200px_minmax(0,1fr)] @min-[900px]:gap-8">
          {side}
          {sections}
        </div>
      </div>
      {saveBar &&
        (wide ? (
          <div data-save-bar className="page-in sticky bottom-0 z-10 mt-auto pb-6">
            {saveBar}
          </div>
        ) : (
          <div data-save-bar="tabs" className="page-in sticky bottom-[calc(80px+env(safe-area-inset-bottom))] z-20 px-3 pb-3">
            {saveBar}
          </div>
        ))}
      <ConfirmDialog
        open={confirm}
        title="Discard your changes?"
        body="Every setting you changed since the last save goes back to how it was."
        cancel="Keep editing"
        ok="Discard changes"
        returnFocus={heading}
        onClose={() => setConfirm(false)}
        onOk={discard}
      />
      {import.meta.env.DEV && <ConfirmDialog
        open={resetting}
        title="Reset all sample data?"
        body="Products, stock, categories, orders and settings go back to the samples the site started with, here and on the shop."
        ok="Reset sample data"
        returnFocus={heading}
        onClose={() => setResetting(false)}
        onOk={() =>
          resetSampleData()
            .then(() => location.reload())
            .catch((e) => {
              setResetting(false)
              notify(`Sample data not reset. ${e instanceof ApiError ? e.message : 'Try again.'}`)
            })
        }
      />}
      <LeaveGuard when={dirty} text="Your settings aren’t saved yet. If you leave, the changes are lost." />
    </div>
  )
}

function Card({ id, title, hint, tag, action, children }: { id: string; title: string; hint?: string; tag?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="mx-4 flex scroll-mt-4 flex-col gap-4 rounded-[4px] border bg-paper px-4 py-5 md:mx-0 md:scroll-mt-6 md:gap-6 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <h2 id={`${id}-h`} tabIndex={-1} className="text-2xl">
            {title}
          </h2>
          {hint && <p className="text-[13px] text-ash">{hint}</p>}
        </div>
        {tag && <span className={stateTag}>{tag}</span>}
        {action}
      </div>
      {children}
    </section>
  )
}

const filled = (s: StoreSettings) => ({ ...s, zones: s.zones.filter((z) => z.name.trim() || z.rate !== undefined || z.days.trim()) })

function ZoneField({ label, className, error, children }: { label: string; className?: string; error?: string; children: ReactNode }) {
  return (
    <label className={cn('flex min-w-0 flex-col gap-2', className)}>
      <span className="text-sm font-semibold md:sr-only">{label}</span>
      {children}
      {error && <span className="text-[13px] text-cherry">{error}</span>}
    </label>
  )
}

function Rp({ value, onValue, ...props }: { value?: number; onValue: (n?: number) => void } & Omit<ComponentProps<'input'>, 'value' | 'onChange'>) {
  return (
    <span className="flex h-12 overflow-hidden rounded-[4px] border border-line-strong bg-paper focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink">
      <span aria-hidden="true" className="flex items-center border-r bg-stone px-2.5 font-mono text-[13px] text-ink-2">
        Rp
      </span>
      <input
        inputMode="numeric"
        value={moneyText(value)}
        onChange={(e) => onValue(parseMoney(money(e, moneyText(value))))}
        className="min-w-0 flex-1 bg-transparent px-3.5 font-mono text-base text-ink placeholder:text-ash focus-visible:outline-none"
        {...props}
      />
    </span>
  )
}
