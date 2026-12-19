import { AlertCircle, ArrowLeft, Check, Heart, Mail, MapPin, Package } from 'lucide-react'
import { Fragment, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import {
  createAccount,
  getCoffees,
  getCustomer,
  getOrders,
  getSavedAddresses,
  getWishlist,
  requestPasswordReset,
  resendVerification,
  setNewPassword,
  setSaved,
  signIn,
  signOut,
  verifyEmail,
} from '@/api'
import { toast } from 'sonner'
import { useCart } from '@/cart/cart-context'
import { ProductCard } from '@/components/coffee/product-card'
import { Field } from '@/components/common/field'
import { OrderReviews } from '@/components/order/order-reviews'
import { OrderView } from '@/components/order/order-view'
import { Empty } from '@/components/common/empty'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { labelThumb } from '@/lib/label-image'
import { useContact } from '@/lib/nav'
import { formatIDR } from '@/lib/format'
import { ORDER_STEPS, orderStatusLabel, sizeLabel } from '@/lib/options'
import { PREVIEW } from '@/lib/preview'
import type { Coffee, Customer, PlacedOrder, SavedAddress } from '@/types'


const wrap = 'mx-auto w-full max-w-[1360px] px-6 md:px-14'

const TAB =
  'flex h-11 flex-none items-center rounded-full border border-line-strong px-3.5 text-sm hover:border-ink aria-[current=page]:border-ink aria-[current=page]:bg-ink/14 aria-[current=page]:ring-1 aria-[current=page]:ring-ink aria-[current=page]:ring-inset md:h-12 md:rounded-lg md:border-0 md:text-base md:hover:bg-sand md:aria-[current=page]:bg-sand md:aria-[current=page]:font-semibold md:aria-[current=page]:text-ink'

const TABS = [
  { id: 'orders', short: 'Orders', long: 'Orders' },
  { id: 'wishlist', short: 'Wishlist', long: 'Wishlist' },
  { id: 'addresses', short: 'Addresses', long: 'Saved addresses' },
  { id: 'details', short: 'Details', long: 'Account details' },
] as const

export function AccountPage() {
  const [customer, setCustomer] = useState<Customer | null>()
  const [params] = useSearchParams()
  const orderId = params.get('order')
  const resetToken = params.get('reset') ?? undefined
  const verifyToken = params.get('verify')
  const settled = useRef(false)
  useEffect(() => {
    getCustomer().then((c) => setCustomer(c ?? null))
  }, [])

  useEffect(() => {
    if (customer === undefined) return
    if (!settled.current) {
      settled.current = true
      return
    }
    scrollTo(0, 0)
    const h1 = document.querySelector<HTMLElement>('main h1')
    h1?.setAttribute('tabindex', '-1')
    h1?.focus({ preventScroll: true })
  }, [customer])

  if (customer === undefined)
    return (
      <div aria-busy="true" aria-label="Loading your account" className={`${wrap} flex flex-col gap-4 pt-10 pb-12 md:pt-[clamp(56px,7vw,112px)]`}>
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-32 w-full max-w-[640px]" />
      </div>
    )
  if (verifyToken) return <ConfirmEmail token={verifyToken} customer={customer} onConfirmed={() => customer && setCustomer({ ...customer, verified: true })} />
  if (!customer || resetToken) return <SignIn onSignedIn={setCustomer} resetToken={resetToken} onReset={() => setCustomer(null)} />
  if (orderId) return <AccountOrder id={orderId} />
  return <Dashboard customer={customer} onSignOut={() => signOut().then(() => setCustomer(null))} />
}

type Mode = 'signin' | 'create' | 'forgot' | 'sent' | 'new'

const HEADINGS: Record<Mode, string> = {
  signin: 'Welcome back',
  create: 'Create an account',
  forgot: 'Reset your password',
  sent: 'Check your email',
  new: 'Choose a new password',
}

const FAILED: Record<Mode, string> = {
  signin: 'That didn’t sign you in',
  create: 'Your account wasn’t created',
  forgot: 'The reset link wasn’t sent',
  sent: '',
  new: 'Your password wasn’t changed',
}

function SignIn({ onSignedIn, resetToken, onReset }: { onSignedIn: (c: Customer) => void; resetToken?: string; onReset: () => void }) {
  const contact = useContact()
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState<string>()
  const [notice, setNotice] = useState<string>()
  const [sentTo, setSentTo] = useState('')
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const asked = params.get('mode')
  const mode: Mode = resetToken ? 'new' : asked === 'create' ? 'create' : asked === 'forgot' ? (sentTo ? 'sent' : 'forgot') : 'signin'
  const forWishlist = params.get('tab') === 'wishlist'
  const creating = mode === 'create'
  const choosing = creating || mode === 'new'

  const withMode = (next?: 'create' | 'forgot') => {
    const p = new URLSearchParams(params)
    if (next) p.set('mode', next)
    else p.delete('mode')
    return p
  }

  const switchTo = (next: Mode) => {
    setParams(withMode(next === 'create' || next === 'forgot' ? next : undefined))
    setSentTo('')
    setFailed(undefined)
    setNotice(undefined)
  }

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (pending) return
    const f = new FormData(e.currentTarget)
    const [name, email, password] = ['name', 'email', 'password'].map((k) => String(f.get(k) ?? '').trim())
    setPending(true)
    setFailed(undefined)
    setNotice(undefined)
    try {
      if (mode === 'forgot') {
        await requestPasswordReset(email)
        setSentTo(email)
      } else if (mode === 'new') {
        await setNewPassword(resetToken ?? '', password)
        onReset()
        navigate('/account', { replace: true })
        setNotice('Password changed. Sign in with your new password.')
      } else {
        const customer = creating ? await createAccount(name, email, password) : await signIn(email, password)
        if (asked) setParams(withMode(), { replace: true })
        onSignedIn(customer)
      }
    } catch (err) {
      setFailed(err instanceof Error ? err.message : 'Check your connection and try again.')
    }
    setPending(false)
  }

  const backToSignIn = (
    <p className="text-center text-sm text-ink-2">
      <button type="button" onClick={() => switchTo('signin')} className="min-h-11 font-medium text-ink underline underline-offset-4">
        Back to sign in
      </button>
    </p>
  )

  return (
    <div className={wrap}>
      <section
        aria-labelledby="account-title"
        className="mx-auto flex max-w-[488px] flex-col gap-[26px] pt-10 pb-12 md:pt-[clamp(56px,7vw,112px)] md:pb-[clamp(96px,10vw,160px)]"
      >
        <div className="flex flex-col gap-2.5" role={mode === 'sent' ? 'status' : undefined}>
          <h1 id="account-title" className="text-[34px] tracking-[-0.02em] md:text-[44px]">
            {HEADINGS[mode]}
          </h1>
          {forWishlist && (mode === 'signin' || creating) && (
            <p className="text-[15px] leading-[1.6] text-ink-2 md:text-[17px]">
              {creating ? 'Create an account to keep your saved coffees.' : 'Sign in to see your saved coffees.'}
            </p>
          )}
          {mode === 'forgot' && (
            <p className="text-[15px] leading-[1.6] text-ink-2 md:text-[17px]">
              Enter the email you signed up with. We’ll send a link to choose a new password.
            </p>
          )}
          {mode === 'sent' && (
            <p className="text-[15px] leading-[1.6] text-ink-2 md:text-[17px]">
              If <span className="font-semibold text-ink">{sentTo}</span> has an account, a reset link is on its way. It can take a few
              minutes; check spam too. The link works for 1 hour.
            </p>
          )}
          {mode === 'new' && (
            <p className="text-[15px] leading-[1.6] text-ink-2 md:text-[17px]">Saving it signs you out on your other devices.</p>
          )}
        </div>
        {notice && (
          <div role="status" className="flex gap-4 rounded-lg border border-line-strong bg-paper p-4">
            <Check aria-hidden className="mt-0.5 size-[22px] flex-none text-ink" strokeWidth={1.6} />
            <p className="font-semibold">{notice}</p>
          </div>
        )}
        {failed && (
          <div role="alert" className="flex gap-4 rounded-lg border border-destructive/40 bg-paper p-4">
            <AlertCircle aria-hidden className="mt-0.5 size-[22px] flex-none text-destructive" strokeWidth={1.6} />
            <div className="flex flex-col gap-1">
              <p className="font-semibold">{FAILED[mode]}</p>
              <p className="text-[15px] leading-[1.55] text-ink-2">{failed}</p>
              <a href={contact.wa} target="_blank" rel="noopener" className="flex min-h-11 items-center self-start text-[15px] font-medium link">
                Still stuck? WhatsApp us
              </a>
            </div>
          </div>
        )}
        {mode === 'sent' ? (
          <Button type="button" onClick={() => switchTo('signin')} className="h-13 text-base">
            Back to sign in
          </Button>
        ) : (
          <form key={mode === 'new' ? 'new' : 'account'} onSubmit={submit} className="flex flex-col gap-3.5">
            {creating && <Field label="Name" name="name" autoComplete="name" required />}
            {mode !== 'new' && <Field label="Email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />}
            {mode !== 'forgot' && (
              <Field
                label={mode === 'new' ? 'New password' : 'Password'}
                name="password"
                type="password"
                autoComplete={choosing ? 'new-password' : 'current-password'}
                minLength={choosing ? 8 : undefined}
                aria-describedby={choosing ? 'password-hint' : undefined}
                required
              />
            )}
            {choosing && (
              <p id="password-hint" className="-mt-1.5 text-[13px] text-ash">
                At least 8 characters.
              </p>
            )}
            {mode === 'signin' && (
              <button
                type="button"
                onClick={() => switchTo('forgot')}
                className="flex min-h-11 items-center self-end text-sm underline-offset-4 hover:underline"
              >
                Forgot password?
              </button>
            )}
            <Button type="submit" aria-disabled={pending} className="h-13 text-base aria-disabled:opacity-60">
              {pending
                ? { signin: 'Signing in…', create: 'Creating account…', forgot: 'Sending…', new: 'Saving…', sent: '' }[mode]
                : { signin: 'Sign in', create: 'Create account', forgot: 'Send reset link', new: 'Save new password', sent: '' }[mode]}
            </Button>
          </form>
        )}
        {(mode === 'signin' || creating) && (
          <p className="text-center text-sm text-ink-2">
            {creating ? 'Already have an account?' : 'New here?'}{' '}
            <button type="button" onClick={() => switchTo(creating ? 'signin' : 'create')} className="min-h-11 font-medium text-ink underline underline-offset-4">
              {creating ? 'Sign in' : 'Create an account'}
            </button>
          </p>
        )}
        {(mode === 'forgot' || mode === 'new') && backToSignIn}
      </section>
    </div>
  )
}

function ConfirmEmail({ token, customer, onConfirmed }: { token: string; customer: Customer | null; onConfirmed: () => void }) {
  const [result, setResult] = useState<'ok' | string>()
  const started = useRef(false)
  const navigate = useNavigate()

  useEffect(() => {
    if (started.current) return
    started.current = true
    verifyEmail(token)
      .then(() => {
        setResult('ok')
        onConfirmed()
      })
      .catch((err) => setResult(err instanceof Error ? err.message : 'Check your connection and try again.'))
  }, [token, onConfirmed])

  const ok = result === 'ok' || customer?.verified
  const heading = ok ? 'Email confirmed' : result ? 'That link didn’t work' : 'Confirming your email…'

  return (
    <div className={wrap}>
      <section
        aria-labelledby="account-title"
        aria-busy={!result && !ok}
        className="mx-auto flex max-w-[488px] flex-col gap-[26px] pt-10 pb-12 md:pt-[clamp(56px,7vw,112px)] md:pb-[clamp(96px,10vw,160px)]"
      >
        <div role="status" className="flex flex-col gap-2.5">
          <h1 id="account-title" className="text-[34px] tracking-[-0.02em] md:text-[44px]">
            {heading}
          </h1>
          {(ok || result) && (
            <p className="text-[15px] leading-[1.6] text-ink-2 md:text-[17px]">
              {ok ? 'Order updates and password reset links will reach you there.' : result}
            </p>
          )}
        </div>
        {(ok || result) && (
          <Button type="button" onClick={() => navigate('/account', { replace: true })} className="h-13 text-base">
            {customer ? 'Go to your account' : 'Sign in'}
          </Button>
        )}
      </section>
    </div>
  )
}

function ConfirmBanner({ email }: { email: string }) {
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | string>('idle')

  const resend = async () => {
    if (state === 'sending') return
    setState('sending')
    try {
      await resendVerification()
      setState('sent')
    } catch (err) {
      setState(err instanceof Error ? err.message : 'Check your connection and try again.')
    }
  }

  const failed = !['idle', 'sending', 'sent'].includes(state)
  return (
    <div className="flex gap-4 rounded-lg border border-line-strong bg-paper p-4">
      <Mail aria-hidden className="mt-0.5 size-[22px] flex-none text-ink" strokeWidth={1.6} />
      <div className="flex min-w-0 flex-col gap-1">
        <p className="font-semibold">Confirm your email</p>
        <p role="status" className="text-[15px] leading-[1.55] [overflow-wrap:anywhere] text-ink-2">
          {state === 'sent'
            ? `New link sent to ${email}. It can take a few minutes; check spam too.`
            : failed
              ? state
              : `We sent a link to ${email}. Open it so order updates reach you.`}
        </p>
        {state !== 'sent' && (
          <button
            type="button"
            onClick={resend}
            aria-disabled={state === 'sending'}
            className="flex min-h-11 items-center self-start text-[15px] font-medium link aria-disabled:opacity-60"
          >
            {state === 'sending' ? 'Sending…' : 'Send a new link'}
          </button>
        )}
      </div>
    </div>
  )
}

function Dashboard({ customer, onSignOut }: { customer: Customer; onSignOut: () => void }) {
  const contact = useContact()
  const [params] = useSearchParams()
  const tab = TABS.find((t) => t.id === params.get('tab'))?.id ?? 'orders'

  const extras = (
    <>
      <a href={contact.wa} target="_blank" rel="noopener" className="flex min-h-12 items-center justify-between border-t border-line px-0 text-base md:border-0 md:px-3.5">
        Help &amp; WhatsApp<span aria-hidden className="md:hidden">→</span>
      </a>
      <button type="button" onClick={onSignOut} className="mt-3 flex min-h-11 items-center self-start text-[15px] text-ink-2 underline underline-offset-4 md:px-3.5">
        Sign out
      </button>
    </>
  )

  return (
    <div className={`${wrap} flex flex-col gap-7 pt-10 pb-12 md:grid md:grid-cols-[260px_minmax(0,1fr)] md:items-baseline md:gap-x-[clamp(28px,5vw,80px)] md:pt-[clamp(48px,6vw,88px)] md:pb-[clamp(96px,10vw,160px)]`}>
      <div className="flex flex-col gap-7 md:gap-10">
        <div className="flex flex-col gap-1 md:gap-3">
          <h1 className="text-[28px] break-words md:text-[clamp(36px,3.4vw,44px)] md:tracking-[-0.03em]">
            Hi, {customer.name.trim().split(/\s+/)[0] || customer.name}
          </h1>
          <p className="text-sm break-words text-ink-2 md:text-[15px]">
            {customer.email}
            {customer.sample && <span className="text-ash"> (sample customer, for layout only)</span>}
          </p>
        </div>
        {customer.verified === false && <ConfirmBanner email={customer.email} />}

        <aside className="flex flex-col md:gap-1 md:border-t md:border-ink md:pt-4">
          <nav aria-label="Account sections" className="-mx-6 flex gap-1.5 overflow-x-auto px-6 [scrollbar-width:none] md:mx-0 md:flex-col md:gap-1 md:px-0">
            {TABS.map((t, i) => (
              <Fragment key={t.id}>
                <Link
                  to={`?tab=${t.id}`}
                  replace
                  preventScrollReset
                  aria-current={tab === t.id ? 'page' : undefined}
                  className={TAB}
                >
                  <span className="md:hidden">{t.short}</span>
                  <span className="hidden md:inline">{t.long}</span>
                </Link>
                {PREVIEW && i === 0 && (
                  <Link to="/subscribe/manage" className={TAB}>
                    Subscriptions
                  </Link>
                )}
              </Fragment>
            ))}
          </nav>
          <div className="hidden flex-col md:flex">{extras}</div>
        </aside>
      </div>

      <section aria-labelledby="tab-title" className="flex min-w-0 flex-col gap-3.5 md:gap-5">
        <h2 id="tab-title" className="text-[28px] max-md:sr-only md:mb-1.5">
          {TABS.find((t) => t.id === tab)!.long}
        </h2>
        {tab === 'orders' && <Orders />}
        {tab === 'wishlist' && <Wishlist />}
        {tab === 'addresses' && <Addresses />}
        {tab === 'details' && (
          <>
            <dl className="flex flex-col border-b border-line">
              {[
                ['Name', customer.name],
                ['Email', customer.email],
              ].map(([k, v]) => (
                <div key={k} className="flex min-h-14 items-center justify-between gap-4 border-t border-line py-3">
                  <dt className="label">{k}</dt>
                  <dd className="min-w-0 text-right [overflow-wrap:anywhere]">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="font-mono text-[11px] tracking-[0.02em] text-ash">
              Changing your name or email isn’t built yet. WhatsApp us if it needs changing.
            </p>
          </>
        )}
      </section>

      <div className="flex flex-col border-b border-line md:hidden">{extras}</div>
    </div>
  )
}

function Wishlist() {
  const [saved, setSavedList] = useState<Coffee[]>()
  useEffect(() => {
    Promise.all([getWishlist(), getCoffees()]).then(([slugs, coffees]) =>
      setSavedList(slugs.flatMap((s) => coffees.find((c) => c.slug === s) ?? [])),
    )
  }, [])
  if (!saved) return null
  if (!saved.length)
    return (
      <Empty icon={Heart} title="Nothing saved yet" action={<Link to="/shop">Browse coffee</Link>} outline>
        Tap Save on any coffee and it shows here.
      </Empty>
    )
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-[repeat(auto-fill,minmax(220px,1fr))] md:gap-x-7 md:gap-y-12">
      {saved.map((c) => (
        <li key={c.slug} className="flex flex-col gap-1">
          <ProductCard coffee={c} />
          <button
            type="button"
            onClick={() =>
              setSaved(c.slug, false).then(
                () => setSavedList((list) => list?.filter((x) => x.slug !== c.slug)),
                () => toast(`${c.name} is still saved`, { description: 'We couldn’t reach the store. Try again.' }),
              )
            }
            className="flex min-h-11 items-center self-start text-sm text-ink-2 underline underline-offset-4 hover:text-ink"
          >
            Remove<span className="sr-only"> {c.name}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

function Addresses() {
  const [list, setList] = useState<SavedAddress[]>()
  useEffect(() => {
    getSavedAddresses().then(setList)
  }, [])
  if (!list) return null
  if (!list.length)
    return (
      <Empty icon={MapPin} title="No saved addresses">
        You’ll add one at checkout, and it stays here for next time.
      </Empty>
    )
  return (
    <>
      <ul className="flex flex-col gap-3">
        {list.map((a) => (
          <li key={`${a.street}-${a.postal}`} className={CARD}>
            <address className="text-[15px] leading-[1.6] not-italic">
              <span className="font-semibold">{a.name}</span>
              <br />
              {a.street}
              <br />
              {a.city} {a.postal}
              <br />
              {a.phone}
            </address>
            {a.note && <p className="text-[13px] text-ink-2">Courier note: {a.note}</p>}
          </li>
        ))}
      </ul>
      <p className="font-mono text-[11px] tracking-[0.02em] text-ash">Saved from your last checkout. The next order you place replaces it.</p>
    </>
  )
}

const STEPS = ORDER_STEPS.map((s) => s.status)
const CARD = 'flex flex-col gap-3 rounded-lg border border-line bg-paper p-4 md:gap-4 md:p-6'

const placed = (iso: string) => {
  const d = new Date(iso)
  return d.toDateString() === new Date().toDateString()
    ? 'Placed today'
    : `Placed ${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`
}

function Orders() {
  const contact = useContact()
  const [orders, setOrders] = useState<PlacedOrder[]>()
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const { add, setOpen } = useCart()
  useEffect(() => {
    getOrders()
      .then(setOrders)
      .catch(() => setFailed(true))
  }, [attempt])

  if (failed)
    return (
      <div role="alert" className="flex gap-4 rounded-lg border border-destructive/40 bg-paper p-4 md:p-6">
        <AlertCircle aria-hidden className="mt-0.5 size-[22px] flex-none text-destructive" strokeWidth={1.6} />
        <div className="flex flex-col gap-1">
          <p className="font-semibold">Your orders didn’t load</p>
          <p className="text-[15px] leading-[1.55] text-ink-2">Check your connection and try again.</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-1">
            <Button
              variant="outline"
              className="h-11 px-4 text-[15px]"
              onClick={() => {
                setFailed(false)
                setAttempt((n) => n + 1)
              }}
            >
              Try again
            </Button>
            <a href={contact.wa} target="_blank" rel="noopener" className="flex min-h-11 items-center text-[15px] font-medium link">
              Still stuck? WhatsApp us
            </a>
          </div>
        </div>
      </div>
    )
  if (!orders)
    return (
      <div aria-busy="true" aria-label="Loading orders" className={CARD}>
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-44" />
          </div>
          <Skeleton className="h-[26px] w-24 rounded-full md:h-7" />
        </div>
        <Skeleton className="size-13 rounded-lg md:size-16" />
        <Skeleton className="h-1" />
      </div>
    )
  if (!orders.length)
    return (
      <Empty icon={Package} title="No orders yet" action={<Link to="/shop">Shop coffee</Link>}>
        When you order, you’ll follow it here, from roasting to your door.
      </Empty>
    )

  const details = (id: string) => (
    <Link to={`?order=${id}`} aria-describedby={`order-${id}`} className="flex min-h-11 items-center gap-1 font-medium link">
      Details
    </Link>
  )

  return orders.map((o) => {
    const done = o.status === 'delivered' || o.status === 'cancelled'
    const step = STEPS.indexOf(o.status)
    const items = o.lines.reduce((n, l) => n + l.qty, 0)
    return (
      <article key={o.id} className={CARD}>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div className="flex flex-col gap-1">
            <h3 id={`order-${o.id}`} className="font-mono text-[13px] font-normal md:text-sm">Order #{o.id}</h3>
            <p className="text-[13px] text-ink-2 md:text-sm">
              {placed(o.placedAt)}, {items} {items === 1 ? 'item' : 'items'}
            </p>
          </div>
          <span className="flex h-[26px] items-center gap-1.5 rounded-full bg-sand px-2.5 text-xs font-medium md:h-7 md:px-3 md:text-[13px]">
            {o.status === 'delivered' ? (
              <Check aria-hidden className="size-3.5 text-success" strokeWidth={2.2} />
            ) : (
              o.status !== 'cancelled' && <span aria-hidden className="size-1.5 rounded-full bg-cherry" />
            )}
            {orderStatusLabel(o.status)}
          </span>
        </div>

        {done ? (
          <>
            <p className="text-[15px]">
              {o.lines.map((l) => `${l.name}, ${sizeLabel(l.size)}`).join(', ')}
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
              <span className="mr-auto font-mono text-[15px]">{formatIDR(o.total)}</span>
              {details(o.id)}
              {o.status === 'delivered' && (
                <Link to={`?order=${o.id}#reviews`} aria-describedby={`order-${o.id}`} className="flex min-h-11 items-center font-medium link">
                  Review
                </Link>
              )}
              <button
                type="button"
                aria-describedby={`order-${o.id}`}
                onClick={() => {
                  o.lines.forEach(({ slug, size, grind, qty }) => add({ slug, size, grind, qty }))
                  setOpen(true)
                }}
                className="flex min-h-11 items-center gap-1 font-medium link"
              >
                Buy again
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-1.5 md:gap-2.5">
              {o.lines.map((l, i) => (
                <img key={i} src={labelThumb(l.image)} alt={l.name} className="size-13 rounded-lg object-cover md:size-16" />
              ))}
              <span className="ml-auto font-mono md:text-base">{formatIDR(o.total)}</span>
            </div>
            <ol aria-label="Order progress" className="grid grid-cols-4 gap-1 md:gap-1.5">
              {STEPS.map((s, i) => (
                <li key={s} aria-current={i === step ? 'step' : undefined} className="flex flex-col gap-2.5 md:gap-2">
                  <span className={`h-1 rounded-full ${i < step ? 'bg-ink/45' : i === step ? 'bg-cherry' : 'bg-line'}`} />
                  <span className={`text-[11px] md:text-[13px] ${i === step ? 'font-semibold' : i > step ? 'text-ash' : ''}`}>
                    {orderStatusLabel(s)}
                    {i < step && <span className="sr-only">, done</span>}
                  </span>
                </li>
              ))}
            </ol>
            <div className="-mb-2 flex justify-end">{details(o.id)}</div>
          </>
        )}
      </article>
    )
  })
}

function AccountOrder({ id }: { id: string }) {
  const [order, setOrder] = useState<PlacedOrder | null>()
  useEffect(() => {
    getOrders().then((all) => setOrder(all.find((o) => o.id === id) ?? null))
  }, [id])
  const back = (
    <Link
      to="/account?tab=orders"
      className="-ml-1 flex min-h-11 items-center gap-1.5 self-start px-1 text-[15px] font-medium link"
    >
      <ArrowLeft aria-hidden className="size-4" strokeWidth={1.8} />
      All orders
    </Link>
  )
  if (order === undefined) return null
  if (!order)
    return (
      <div className={`${wrap} flex flex-col gap-3 pt-10 pb-12 md:pt-[clamp(48px,6vw,88px)]`}>
        {back}
        <h1 className="text-[28px] md:text-[clamp(36px,3.4vw,44px)]">Order not found</h1>
        <p className="text-ink-2">We couldn’t find order {id} on this account.</p>
      </div>
    )
  return (
    <OrderView
      order={order}
      progressTitle="Progress"
      header={
        <header className="flex flex-col gap-3">
          {back}
          <p className="label">
            Order <span className="text-ink">{order.id}</span>
            {order.sample && ' (sample order)'}
          </p>
          <h1 className="text-[40px] leading-[1.02] tracking-[-0.03em] md:text-[clamp(44px,4.8vw,72px)]">
            {orderStatusLabel(order.status)}
          </h1>
        </header>
      }
    >
      {order.status === 'delivered' && <OrderReviews lines={order.lines} />}
    </OrderView>
  )
}
