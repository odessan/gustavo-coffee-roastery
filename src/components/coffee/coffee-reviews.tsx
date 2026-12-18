import { useEffect, useState } from 'react'
import { getReviews } from '@/api'
import { Stars } from '@/components/common/stars'
import { PREVIEW } from '@/lib/preview'
import type { Review } from '@/types'

const when = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

export function CoffeeReviews({ slug, className }: { slug: string; className?: string }) {
  const [list, setList] = useState<Review[]>([])
  const [all, setAll] = useState(false)
  useEffect(() => {
    getReviews(slug).then(setList)
  }, [slug])

  if (!list.length && !PREVIEW) return null
  const average = list.reduce((n, r) => n + r.rating, 0) / list.length
  return (
    <section id="reviews" aria-labelledby="reviews-title" className={className}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 id="reviews-title" className="text-[28px] leading-[1.1] md:text-[clamp(24px,2.4vw,32px)]">
          Reviews
        </h2>
        {list.length > 0 && (
          <p className="text-[15px] text-ink-2">
            {average.toFixed(1)} out of 5, from {list.length} {list.length === 1 ? 'review' : 'reviews'}
          </p>
        )}
      </div>
      {list.length ? (
        <>
          <ul className="grid gap-x-[clamp(28px,4vw,56px)] md:grid-cols-2">
            {(all ? list : list.slice(0, 4)).map((r) => (
              <li key={r.id} className="flex flex-col gap-3 border-t border-line py-6">
                <Stars rating={r.rating} />
                <p className="max-w-[60ch] leading-[1.65] whitespace-pre-line [overflow-wrap:anywhere]">{r.text}</p>
                <p className="text-[13px] [overflow-wrap:anywhere] text-ink-2">
                  {r.name}, <time dateTime={r.at}>{when(r.at)}</time>
                </p>
              </li>
            ))}
          </ul>
          {list.length > 4 && !all && (
            <button type="button" onClick={() => setAll(true)} className="flex min-h-11 items-center self-start font-medium link">
              Show all {list.length} reviews
            </button>
          )}
        </>
      ) : (
        <div className="flex flex-col gap-2 rounded-lg border border-dashed border-line-strong p-5 md:max-w-[560px]">
          <span className="font-heading text-lg font-semibold">No reviews yet</span>
          <span className="text-sm leading-normal text-ink-2">[Reviews from customers who bought this coffee show here once Gustavo approves them]</span>
        </div>
      )}
    </section>
  )
}
