import { useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { adminSignIn, isEmail, requestAdminPasswordReset, setAdminPassword } from '@/api/admin'
import { NoIndex } from '@/components/admin/admin-layout'
import { useAdminTitle } from '@/lib/admin-route'
import { Input } from '@/components/ui/input'
import { fieldClass } from '@/lib/admin'

type View = 'signin' | 'reset' | 'sent' | 'new' | 'done'

const MIN_PASSWORD = 12
const TITLES: Record<View, string> = {
  signin: 'Sign in',
  reset: 'Reset password',
  sent: 'Check your email',
  new: 'Choose a new password',
  done: 'Password changed',
}

const btn =
  'flex min-h-13 w-full items-center justify-center rounded-[4px] border border-ink bg-ink font-semibold text-stone transition-colors duration-150 hover:bg-ink-2'
const linkBtn = 'min-h-11 px-1 text-sm font-medium text-cherry underline underline-offset-3 hover:text-ink'

export function SignInPage() {
  const [params] = useSearchParams()
  const [resetToken, setResetToken] = useState(params.get('reset') ?? '')
  const [view, setView] = useState<View>(resetToken ? 'new' : 'signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [keep, setKeep] = useState(false)
  const [tried, setTried] = useState(false)
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()
  useAdminTitle(TITLES[view])

  const emailErr = !tried ? '' : !email.trim() ? 'Enter your email.' : !isEmail(email) ? 'Enter an email like name@example.com.' : ''
  const pwErr = !tried
    ? ''
    : view === 'signin' && !password
      ? 'Enter your password.'
      : view === 'new' && password.length < MIN_PASSWORD
        ? `Use at least ${MIN_PASSWORD} characters.`
        : ''

  const go = (v: View) => {
    setView(v)
    setTried(false)
    setFormError('')
    setPassword('')
    setShow(false)
  }

  const attempt = async (work: () => Promise<void>) => {
    if (busy) return
    setBusy(true)
    setFormError('')
    try {
      await work()
    } catch (err) {
      setPassword('')
      setTried(false)
      setFormError(err instanceof Error ? err.message : 'Something went wrong. Try again.')
    }
    setBusy(false)
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!isEmail(email) || !password) return setTried(true)
    attempt(async () => {
      await adminSignIn(email, password, keep)
      const next = params.get('next')
      navigate(next?.startsWith('/admin') ? next : '/admin', { replace: true })
    })
  }

  const sendReset = (e: FormEvent) => {
    e.preventDefault()
    if (!isEmail(email)) return setTried(true)
    attempt(async () => {
      await requestAdminPasswordReset(email)
      go('sent')
    })
  }

  const saveNew = (e: FormEvent) => {
    e.preventDefault()
    if (password.length < MIN_PASSWORD) return setTried(true)
    attempt(async () => {
      await setAdminPassword(resetToken, password)
      setResetToken('')
      navigate('/admin/sign-in', { replace: true })
      go('done')
    })
  }

  const errorBox = formError && (
    <p role="alert" className="rounded-[4px] border border-cherry px-3.5 py-3 text-sm text-cherry">
      {formError}
    </p>
  )

  const emailField = (id: string) => (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        Email
      </label>
      <Input
        id={id}
        type="email"
        autoComplete="username"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        aria-invalid={!!emailErr}
        aria-describedby={emailErr ? `${id}-err` : undefined}
        className={fieldClass}
      />
      {emailErr && (
        <span id={`${id}-err`} className="text-[13px] font-medium text-cherry">
          {emailErr}
        </span>
      )}
    </div>
  )

  const passwordField = (label: string, autoComplete: string, hint?: string) => (
    <div className="flex flex-col gap-1.5">
      <label htmlFor="pw" className="text-sm font-semibold">
        {label}
      </label>
      <div className="relative">
        <Input
          id="pw"
          type={show ? 'text' : 'password'}
          autoComplete={autoComplete}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={!!pwErr}
          aria-describedby={[pwErr && 'pw-err', hint && 'pw-hint'].filter(Boolean).join(' ') || undefined}
          className={`${fieldClass} pr-19`}
        />
        <button
          type="button"
          onClick={() => setShow(!show)}
          aria-pressed={show}
          aria-label="Show password"
          className="absolute top-0.5 right-0.5 min-h-11 min-w-16 rounded-[4px] text-sm font-semibold"
        >
          {show ? 'Hide' : 'Show'}
        </button>
      </div>
      {hint && (
        <span id="pw-hint" className="text-[13px] text-ash">
          {hint}
        </span>
      )}
      {pwErr && (
        <span id="pw-err" className="text-[13px] font-medium text-cherry">
          {pwErr}
        </span>
      )}
    </div>
  )

  const backToSignIn = (
    <div className="flex justify-center border-t border-sand pt-2">
      <button type="button" onClick={() => go('signin')} className={linkBtn}>
        Back to sign in
      </button>
    </div>
  )

  return (
    <div className="admin flex min-h-dvh flex-col items-center gap-7 bg-stone px-4 pt-[clamp(32px,8vh,96px)] pb-12 text-[15px] text-ink">
      <NoIndex />
      <img src="/images/logo.webp" alt="Gustavo Coffee Roastery" className="h-11 w-auto" />
      <main className="flex w-full max-w-[420px] flex-col gap-6 rounded-[4px] border bg-paper px-[clamp(20px,5vw,40px)] pt-9 pb-8">
        {view === 'signin' && (
          <form noValidate onSubmit={submit} className="flex flex-col gap-6">
            <h1 className="text-[32px] leading-tight">Sign in to the admin</h1>
            {errorBox}
            <div className="flex flex-col gap-4.5">
              {emailField('email')}
              {passwordField('Password', 'current-password')}
              <label className="flex min-h-11 items-center gap-3 text-sm">
                <input type="checkbox" checked={keep} onChange={() => setKeep(!keep)} className="size-[22px] accent-ink" />
                Keep me signed in on this device
              </label>
            </div>
            <button type="submit" aria-disabled={busy} className={btn}>
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
            <div className="flex justify-center border-t border-sand pt-2">
              <button type="button" onClick={() => go('reset')} className={linkBtn}>
                Forgot your password?
              </button>
            </div>
          </form>
        )}

        {view === 'reset' && (
          <form noValidate onSubmit={sendReset} className="flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <h1 className="text-[32px] leading-tight">Reset your password</h1>
              <p className="text-ink-2">Enter the email you sign in with. We'll send a link to set a new password.</p>
            </div>
            {errorBox}
            {emailField('reset-email')}
            <button type="submit" aria-disabled={busy} className={btn}>
              {busy ? 'Sending…' : 'Send reset link'}
            </button>
            {backToSignIn}
          </form>
        )}

        {view === 'sent' && (
          <>
            <div role="status" className="flex flex-col gap-2">
              <h1 className="text-[32px] leading-tight">Check your email</h1>
              <p className="text-ink-2">
                If <strong className="font-semibold text-ink">{email.trim()}</strong> has an admin account, a reset link is on its way. It
                can take a few minutes; check spam too. The link works for 1 hour.
              </p>
            </div>
            <button type="button" onClick={() => go('signin')} className={btn}>
              Back to sign in
            </button>
          </>
        )}

        {view === 'new' && (
          <form noValidate onSubmit={saveNew} className="flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <h1 className="text-[32px] leading-tight">Choose a new password</h1>
              <p className="text-ink-2">Saving it signs the admin out on every device.</p>
            </div>
            {errorBox}
            {passwordField('New password', 'new-password', `At least ${MIN_PASSWORD} characters.`)}
            <button type="submit" aria-disabled={busy} className={btn}>
              {busy ? 'Saving…' : 'Save new password'}
            </button>
            {backToSignIn}
          </form>
        )}

        {view === 'done' && (
          <>
            <div role="status" className="flex flex-col gap-2">
              <h1 className="text-[32px] leading-tight">Password changed</h1>
              <p className="text-ink-2">Sign in with your new password.</p>
            </div>
            <button type="button" onClick={() => go('signin')} className={btn}>
              Sign in
            </button>
          </>
        )}
      </main>
      <a href="/" className="flex min-h-11 items-center text-sm font-medium text-cherry underline underline-offset-3 hover:text-ink">
        Back to the shop
      </a>
    </div>
  )
}
