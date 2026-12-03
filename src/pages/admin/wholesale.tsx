import { useEffect, useState } from 'react'
import { Mail, MessageCircle } from 'lucide-react'
import { getWholesaleInquiries } from '@/api/admin'
import { ApiError } from '@/api/http'
import { btnGhost, plural, whenPlaced } from '@/lib/admin'
import { useAdminTitle } from '@/lib/admin-route'
import type { AdminInquiry } from '@/types'

export function WholesaleInquiriesPage() {
  useAdminTitle('Wholesale')
  const [list, setList] = useState<AdminInquiry[]>()
  const [error, setError] = useState('')
  useEffect(() => {
    getWholesaleInquiries()
      .then(setList)
      .catch((e) => setError(e instanceof ApiError ? e.message : 'Reload the page.'))
  }, [])

  return (
    <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-7 px-5 pt-6 pb-30 md:px-[clamp(20px,4vw,56px)] md:pt-11">
      <header className="flex max-w-[640px] flex-col gap-2.5">
        <h1 className="text-4xl leading-[1.05] md:text-[44px]">Wholesale</h1>
        <p className="text-ink-2">Inquiries from the form on the shop’s Wholesale page, newest first.</p>
      </header>
      {error ? (
        <p role="alert" className="text-sm text-cherry">
          Inquiries didn’t load. {error}
        </p>
      ) : !list ? null : list.length === 0 ? (
        <p className="rounded-[4px] border border-dashed border-line-strong p-5 text-sm text-ink-2">
          No inquiries yet. They show up here as soon as someone sends the wholesale form.
        </p>
      ) : (
        <section aria-label={plural(list.length, 'inquiry', 'inquiries')} className="flex flex-col gap-3">
          {list.map((i) => (
            <Inquiry key={i.id} i={i} />
          ))}
        </section>
      )}
    </div>
  )
}

function Inquiry({ i }: { i: AdminInquiry }) {
  const about = [i.businessType, i.city, i.setup, i.volume && `Monthly: ${i.volume}`].filter(Boolean).join(' · ')
  const phone = i.phone.replace(/\D/g, '').replace(/^0/, '62')
  return (
    <article className="flex flex-col gap-3 rounded-[4px] border bg-paper p-5 md:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-xl [overflow-wrap:anywhere]">
          {i.name}
          {i.company && <span className="font-sans text-base font-normal text-ink-2"> · {i.company}</span>}
        </h2>
        <time dateTime={i.at} className="font-mono text-xs text-ash">
          {whenPlaced(i.at)}
        </time>
      </div>
      {about && <p className="text-sm text-ink-2">{about}</p>}
      {i.notes && <p className="max-w-prose leading-[1.7] whitespace-pre-line [overflow-wrap:anywhere]">{i.notes}</p>}
      <div className="flex flex-wrap gap-2 pt-1">
        <a href={`mailto:${i.email}`} className={btnGhost}>
          <Mail className="size-4" />
          <span className="[overflow-wrap:anywhere] whitespace-normal">{i.email}</span>
        </a>
        {phone.length >= 8 && (
          <a href={`https://wa.me/${phone}`} target="_blank" rel="noreferrer" className={btnGhost}>
            <MessageCircle className="size-4" />
            WhatsApp <span className="font-mono font-normal">{i.phone}</span>
          </a>
        )}
      </div>
    </article>
  )
}
