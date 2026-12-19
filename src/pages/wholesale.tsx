import { ArrowRight, Mail, MessageCircle } from 'lucide-react'
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { getCoffees, sendWholesaleInquiry } from '@/api'
import { Field } from '@/components/common/field'
import { LeaveGuard } from '@/components/common/leave-guard'
import { Ph } from '@/components/common/ph'
import { PhotoHero, heroPill, heroPillIcon } from '@/components/common/photo-hero'
import { PhotoPlaceholder } from '@/components/common/photo-placeholder'
import { Textarea } from '@/components/ui/textarea'
import { labelSet } from '@/lib/label-image'
import { useContact } from '@/lib/nav'
import { PREVIEW } from '@/lib/preview'
import type { Coffee, WholesaleInquiry } from '@/types'


const wrap = 'mx-auto w-full max-w-[1360px] px-6 md:px-14'
const h2 = 'text-[28px] leading-[1.1] tracking-[-0.015em] md:text-[clamp(28px,3vw,44px)] md:leading-[1.05] md:tracking-[-0.02em]'
const PARTNER_TYPES = ['Cafés', 'Restaurants', 'Hotels', 'Offices', 'Barbershops', 'Padel venues']
const LOTS = [
  { slug: 'peach-jelly', use: 'Filter, a crowd-pleaser' },
  { slug: 'sweet-iced-tea', use: 'Filter for iced menus' },
  { slug: 'abdul-aziz-thohari', use: 'Filter for a signature brew bar' },
]
const PARTNERS = [
  { name: 'The Code Specialty Coffee', logo: '/images/partners/the-code.webp', className: 'h-10 md:h-14' },
  { name: 'Blackdrip', logo: '/images/partners/blackdrip.webp', className: 'h-14 md:h-20' },
  { name: 'Gabriel’s', logo: '/images/partners/gabriels.webp', className: 'h-12 md:h-17' },
]
const BUSINESS_TYPES = ['Café', 'Restaurant', 'Hotel', 'Office', 'Retail', 'Barbershop', 'Padel venue', 'Other']
const SETUPS = ['Espresso machine', 'Manual brew bar', 'Batch brewer', 'Starting from scratch']
const VOLUMES = ['Under 10 kg', '10–30 kg', '30–60 kg', 'Over 60 kg', 'Not sure yet']

export function WholesalePage() {
  const contact = useContact()
  const [coffees, setCoffees] = useState<Coffee[]>([])
  useEffect(() => {
    getCoffees().then(setCoffees)
  }, [])
  const lots = LOTS.flatMap((l) => {
    const coffee = coffees.find((c) => c.slug === l.slug)
    return coffee ? [{ ...l, coffee }] : []
  })

  return (
    <>
      <PhotoHero
        image={{
          src: '/images/wholesale-event-bar.webp',
          alt: 'A Gustavo barista brewing coffee behind the bar at an event',
        }}
        kicker="Wholesale for cafés, hotels and offices"
        title="Coffee for your café, restaurant, hotel, or padel court."
        text="We partner with forward-thinking businesses to bring high-quality coffee to every cup."
      >
        <a href="#inquiry" className={heroPill}>
          Talk to our team
          <span aria-hidden className={heroPillIcon}>
            <ArrowRight className="size-5" strokeWidth={1.6} />
          </span>
        </a>
        <a href={contact.wa} className="hit text-[15px] font-medium underline underline-offset-4">
          or WhatsApp {contact.whatsapp}
        </a>
      </PhotoHero>

      <section className={`${wrap} flex flex-col gap-[22px] pt-6 md:flex-row md:flex-wrap md:items-center md:gap-4 md:pt-[clamp(24px,3vw,40px)]`}>
        <h2 className="label md:mr-3">Who we roast for</h2>
        <ul className="flex flex-wrap gap-2 md:contents">
          {PARTNER_TYPES.map((t) => (
            <li key={t} className="flex h-10 items-center rounded-full border border-line bg-paper px-3.5 text-sm md:h-[42px] md:px-[18px] md:text-[15px]">
              {t}
            </li>
          ))}
        </ul>
      </section>

      <section className={`${wrap} flex flex-col gap-[22px] pt-10 md:gap-8 md:pt-[clamp(56px,6vw,96px)]`}>
        <div className="flex flex-col gap-2.5 md:flex-row md:flex-wrap md:items-end md:justify-between md:gap-6">
          <div className="flex flex-col gap-2.5 md:gap-3">
            <span className="label">Wholesale coffee</span>
            <h2 className={h2}>Current lots for partners</h2>
          </div>
          <p className="order-last max-w-[46ch] text-[13px] leading-[1.7] text-ink-2 md:order-none md:text-[15px]">
            <Ph text="Wholesale pricing by volume, shared after a quick call. [Confirm which lots are available wholesale.]" />
          </p>
        </div>
        <ul className="-mx-6 flex gap-3 overflow-x-auto px-6 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-[repeat(auto-fit,minmax(240px,1fr))] md:gap-7 md:overflow-visible md:px-0">
          {PREVIEW && <li className="flex w-50 flex-none flex-col gap-3 md:w-auto">
            <PhotoPlaceholder className="aspect-square">[House espresso]</PhotoPlaceholder>
            <b className="md:font-heading md:text-xl md:font-semibold">[Espresso blend]</b>
            <span className="text-[13px] text-ink-2 md:text-[15px]">For milk drinks</span>
          </li>}
          {lots.map(({ coffee: c, use }) => (
            <li key={c.slug} className="w-50 flex-none md:w-auto">
              <Link to={`/coffee/${c.slug}`} className="group flex flex-col gap-3">
                <img src={c.image} srcSet={labelSet(c.image)} sizes="auto, (min-width: 768px) 25vw, 200px" loading="lazy" alt="" className="aspect-square w-full rounded-lg object-cover" />
                <b className="group-hover:underline md:font-heading md:text-xl md:font-semibold">{c.name}</b>
                <span className="text-[13px] text-ink-2 md:text-[15px]">{use}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className={`${wrap} flex flex-col gap-5 pt-18 md:pt-[clamp(56px,6vw,96px)]`}>
        <h2 className="label">Our partners</h2>
        <ul className="grid grid-cols-3 gap-1.5 md:gap-2.5">
          {PARTNERS.map((p) => (
            <li key={p.name} className="flex h-24 items-center justify-center rounded-lg border border-line bg-paper px-3 md:h-40">
              <img src={p.logo} alt={p.name} loading="lazy" className={`${p.className} w-auto max-w-full object-contain`} />
            </li>
          ))}
        </ul>
      </section>

      <section id="inquiry" className={`${wrap} scroll-mt-20 pt-18 pb-14 md:pt-[clamp(56px,6vw,96px)] md:pb-[clamp(72px,7vw,112px)]`}>
        <div className="flex flex-col overflow-hidden rounded-lg border border-line bg-paper md:flex-row md:flex-wrap">
          <aside className="flex min-w-0 flex-col justify-between gap-[22px] room px-[22px] py-7 text-ink/90 md:flex-[1_1_340px] md:gap-10 md:p-[clamp(32px,4vw,56px)]">
            <div className="flex flex-col gap-3.5 md:gap-[18px]">
              <span className="label text-ink/65">Wholesale inquiry</span>
              <h2 className={`${h2} text-ink`}>Let's talk coffee for your business</h2>
              <p className="text-[15px] leading-[1.7] text-ink/80 md:text-[17px] md:leading-[1.75]">
                A few details help us suggest the right coffees for your menu and equipment. No commitment.
              </p>
            </div>
            <div className="flex flex-col gap-2 md:gap-2.5">
              <span className="label hidden text-ink/65 md:block">Prefer to talk directly?</span>
              <ContactLink href={contact.wa} icon={<MessageCircle />} title="WhatsApp" detail={contact.whatsapp} />
              <ContactLink href={`mailto:${contact.email}`} icon={<Mail />} title="Email" detail={contact.email} />
              <span className="pt-1 text-xs text-ink/60 md:pt-1.5 md:text-[13px]">
                <Ph text="Monday to Saturday, [typical reply time]" />
              </span>
            </div>
          </aside>
          <InquiryForm />
        </div>
      </section>
    </>
  )
}

function ContactLink({ href, icon, title, detail }: { href: string; icon: ReactNode; title: string; detail: string }) {
  return (
    <a
      href={href}
      className="flex min-h-15 items-center gap-3 rounded-lg border border-ink/20 px-3.5 py-3 text-ink transition-colors duration-160 ease-out hover:border-ink/60 [&>svg]:size-5 [&>svg]:flex-none [&>svg]:stroke-[1.6]"
    >
      {icon}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <b className="text-[15px] font-semibold">{title}</b>
        <span className="text-[13px] [overflow-wrap:anywhere] text-ink/80 md:text-sm">{detail}</span>
      </span>
      <span aria-hidden>→</span>
    </a>
  )
}

function InquiryForm() {
  const [sent, setSent] = useState<{ saved: boolean; continueUrl: string }>()
  const [sending, setSending] = useState(false)
  const [dirty, setDirty] = useState(false)

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setDirty(false)
    const f = new FormData(e.currentTarget)
    const get = (k: string) => (f.get(k) as string | null) ?? ''
    const inquiry: WholesaleInquiry = {
      name: get('name'),
      company: get('company'),
      email: get('email'),
      phone: get('phone'),
      businessType: get('businessType') || undefined,
      city: get('city'),
      setup: get('setup') || undefined,
      volume: get('volume') || undefined,
      notes: get('notes'),
    }
    setSending(true)
    const result = await sendWholesaleInquiry(inquiry)
    if (!result.saved) window.open(result.continueUrl, '_blank', 'noopener')
    setSent(result)
  }

  const pane = 'flex min-w-0 flex-col px-5 py-7 md:flex-[1.5_1_480px] md:p-[clamp(32px,4vw,56px)]'

  if (sent) {
    return (
      <div className={`${pane} justify-center gap-4`} role="status">
        <span className="label">{sent.saved ? 'Inquiry sent' : 'Inquiry ready'}</span>
        <h3 className="font-heading text-2xl font-semibold md:text-3xl">{sent.saved ? 'Thanks, we have your inquiry.' : 'Almost there: send it in WhatsApp.'}</h3>
        <p className="leading-[1.7] text-ink-2">
          {sent.saved
            ? 'We’ll reply by email or WhatsApp, Monday to Saturday.'
            : 'We opened WhatsApp with your details filled in. Press send there and we’ll reply Monday to Saturday.'}
        </p>
        <a href={sent.continueUrl} target="_blank" rel="noopener" className="flex min-h-11 items-center self-start font-medium link">
          {sent.saved ? 'Rather talk now? Send it in WhatsApp' : 'WhatsApp didn’t open? Open it here'}
        </a>
      </div>
    )
  }

  return (
    <form onSubmit={submit} onChange={() => setDirty(true)} className={`${pane} gap-8 md:gap-9`}>
      <LeaveGuard when={dirty} what="Your inquiry" />
      <Step n={1} title="About you">
        <div className="grid gap-4 md:grid-cols-[repeat(auto-fit,minmax(220px,1fr))]">
          <Field label="Your name" name="name" autoComplete="name" required />
          <Field label="Company" name="company" autoComplete="organization" />
          <Field label="Email" name="email" type="email" autoComplete="email" required />
          <Field label="Phone / WhatsApp" name="phone" type="tel" autoComplete="tel" placeholder="+62" />
        </div>
      </Step>
      <Step n={2} title="Your business">
        <Pills name="businessType" label="Business type" options={BUSINESS_TYPES} hideLabel />
        <Field label="City" name="city" autoComplete="address-level2" placeholder="e.g. Jakarta" className="md:max-w-[360px]" />
      </Step>
      <Step n={3} title="Your coffee">
        <Pills name="setup" label="Current setup" options={SETUPS} />
        <Pills name="volume" label="Estimated monthly volume" options={VOLUMES} />
        <label className="flex flex-col gap-2.5 text-[13px] font-medium">
          Anything else?
          <Textarea
            name="notes"
            placeholder="Menu, opening date, the coffees you like…"
            className="min-h-[110px] border-line-strong bg-paper px-3.5 py-3 text-base font-normal md:text-base"
          />
        </label>
      </Step>
      <div className="flex flex-col gap-3 border-t border-line pt-[22px] md:flex-row md:flex-wrap md:items-center md:gap-5 md:pt-6">
        <button
          type="submit"
          disabled={sending}
          className="flex h-[54px] items-center justify-center gap-2.5 rounded-lg px-7 font-medium md:h-14 bg-primary text-primary-foreground transition-colors duration-160 ease-out hover:bg-primary/85 disabled:opacity-60 md:gap-3"
        >
          {sending ? 'Sending…' : 'Send inquiry'}
          <ArrowRight className="size-[18px]" strokeWidth={1.6} />
        </button>
        <span className="text-center text-[13px] leading-normal text-ink-2 md:text-left md:text-sm">
          We'll reply by email or WhatsApp. Your details are only used for this inquiry.
        </span>
      </div>
    </form>
  )
}

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-4">
      <legend className="mb-4 flex items-center gap-2.5 font-heading text-xl font-semibold">
        <span className="flex size-[26px] items-center justify-center rounded-full bg-ink font-mono text-xs font-medium text-stone">
          {n}
        </span>
        {title}
      </legend>
      {children}
    </fieldset>
  )
}

function Pills({ name, label, options, hideLabel }: { name: string; label: string; options: string[]; hideLabel?: boolean }) {
  return (
    <fieldset className="flex min-w-0 flex-col">
      <legend className={hideLabel ? 'sr-only' : 'mb-2.5 text-[13px] font-medium'}>{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o} className="cursor-pointer">
            <input type="radio" name={name} value={o} className="peer sr-only" />
            <span className="flex h-11 items-center rounded-full border border-line-strong px-4 text-sm transition-colors duration-160 ease-out peer-checked:border-ink peer-checked:bg-ink/14 peer-checked:ring-1 peer-checked:ring-ink peer-checked:ring-inset peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink hover:border-ink">
              {o}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
