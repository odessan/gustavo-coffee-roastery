import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { getAdminReviews, setReviewStatus } from '@/api/admin'
import { Stars } from '@/components/common/stars'
import { btnGhost, btnInk, pillBtn, whenPlaced } from '@/lib/admin'
import { useAdminTitle } from '@/lib/admin-route'
import type { AdminReview, ReviewStatus } from '@/types'

const TABS: { status: ReviewStatus; label: string; empty: string }[] = [
  { status: 'waiting', label: 'To approve', empty: 'Nothing to approve. New reviews land here first.' },
  { status: 'live', label: 'On the shop', empty: 'No reviews on the shop yet.' },
  { status: 'hidden', label: 'Hidden', empty: 'No hidden reviews.' },
]

export function ReviewsPage() {
  useAdminTitle('Reviews')
  const [list, setList] = useState<AdminReview[]>()
  const [error, setError] = useState('')
  const [tab, setTab] = useState<ReviewStatus>('waiting')
  const [busy, setBusy] = useState(false)
  const [said, setSaid] = useState('')
  useEffect(() => {
    getAdminReviews().then(setList, (e: Error) => setError(`Reviews didn’t load. ${e.message}`))
  }, [])

  const move = (r: AdminReview, status: 'live' | 'hidden') => {
    if (busy) return
    setBusy(true)
    setError('')
    setSaid('')
    setReviewStatus(r.id, status)
      .then(
        (next) => {
          setList(next)
          setSaid(status === 'live' ? `${r.name}’s review of ${r.coffee} is on the shop.` : `${r.name}’s review of ${r.coffee} is hidden.`)
        },
        (e: Error) => setError(`That didn’t save. ${e.message}`),
      )
      .finally(() => setBusy(false))
  }

  const shown = list?.filter((r) => r.status === tab)
  return (
    <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-7 px-5 pt-6 pb-30 md:px-[clamp(20px,4vw,56px)] md:pt-11">
      <header className="flex max-w-[640px] flex-col gap-2.5">
        <h1 className="text-4xl leading-[1.05] md:text-[44px]">Reviews</h1>
        <p className="text-ink-2">From signed-in customers whose order was delivered. A review shows on the coffee’s page only after you approve it.</p>
      </header>
      {error && (
        <p role="alert" className="text-sm text-cherry">
          {error}
        </p>
      )}
      {list && shown && (
        <>
          <div role="group" aria-label="Filter reviews" className="flex flex-wrap gap-2">
            {TABS.map((t) => (
              <button key={t.status} type="button" aria-pressed={tab === t.status} onClick={() => setTab(t.status)} className={pillBtn}>
                {t.label}
                <span className="font-mono text-xs">{list.filter((r) => r.status === t.status).length}</span>
              </button>
            ))}
          </div>
          <p role="status" className="text-sm text-ink-2 empty:hidden">
            {said}
          </p>
          {shown.length === 0 ? (
            <p className="rounded-[4px] border border-dashed border-line-strong p-5 text-sm text-ink-2">{TABS.find((t) => t.status === tab)!.empty}</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {shown.map((r) => (
                <li key={r.id} className="flex flex-col gap-3 rounded-[4px] border bg-paper p-5 md:p-6">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <h2 className="text-xl [overflow-wrap:anywhere]">{r.coffee}</h2>
                    <time dateTime={r.at} className="font-mono text-xs text-ash">
                      {whenPlaced(r.at)}
                    </time>
                  </div>
                  <Stars rating={r.rating} />
                  <p className="max-w-prose leading-[1.7] whitespace-pre-line [overflow-wrap:anywhere]">{r.text}</p>
                  <p className="text-sm text-ink-2">
                    {r.name}, order{' '}
                    <Link to={`/orders/${r.order}`} className="hit underline underline-offset-4">
                      {r.order}
                    </Link>
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {r.status !== 'live' && (
                      <button type="button" disabled={busy} onClick={() => move(r, 'live')} className={btnInk}>
                        {r.status === 'hidden' ? 'Show on the shop' : 'Approve'}
                        <span className="sr-only"> {r.name}’s review of {r.coffee}</span>
                      </button>
                    )}
                    {r.status !== 'hidden' && (
                      <button type="button" disabled={busy} onClick={() => move(r, 'hidden')} className={btnGhost}>
                        {r.status === 'live' ? 'Take off the shop' : 'Hide'}
                        <span className="sr-only"> {r.name}’s review of {r.coffee}</span>
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  )
}
