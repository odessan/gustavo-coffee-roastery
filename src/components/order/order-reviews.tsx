import { TriangleAlert } from 'lucide-react'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { useLocation } from 'react-router'
import { getMyReviews, sendReview } from '@/api'
import { StarPicker, Stars } from '@/components/common/stars'
import { orderH2 } from '@/components/order/order-view'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { labelThumb } from '@/lib/label-image'
import { REVIEW_MAX } from '@/lib/options'
import type { OwnReview, PlacedOrder } from '@/types'

export function OrderReviews({ lines }: { lines: PlacedOrder['lines'] }) {
  const [mine, setMine] = useState<OwnReview[]>()
  const [failed, setFailed] = useState(false)
  const section = useRef<HTMLElement>(null)
  const { hash } = useLocation()
  useEffect(() => {
    getMyReviews().then(setMine, () => setFailed(true))
  }, [])
  useEffect(() => {
    if (mine && hash === '#reviews') section.current?.scrollIntoView()
  }, [mine, hash])

  if (failed) return <p role="alert" className="text-[15px] text-ink-2">Reviews didn’t load. Reload the page to write one.</p>
  if (!mine) return null
  const coffees = lines.filter((l, i) => lines.findIndex((x) => x.slug === l.slug) === i)
  return (
    <section ref={section} id="reviews" aria-labelledby="reviews-title" className="flex scroll-mt-24 flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <h2 id="reviews-title" className={orderH2}>
          How was the coffee?
        </h2>
        <p className="text-[15px] leading-[1.55] text-ink-2">We read each review before it goes on the coffee’s page. Only your first name shows.</p>
      </div>
      <ul className="flex flex-col border-b border-line">
        {coffees.map((l) => {
          const done = mine.find((r) => r.slug === l.slug)
          return (
            <li key={l.slug} className="flex flex-col gap-4 border-t border-line py-5">
              <div className="flex items-center gap-3.5">
                <img src={labelThumb(l.image)} alt="" className="size-14 flex-none rounded-lg object-cover" />
                <h3 className="min-w-0 font-heading text-lg font-semibold [overflow-wrap:anywhere]">{l.name}</h3>
              </div>
              {done ? (
                <div className="flex flex-col gap-2">
                  <Stars rating={done.rating} />
                  <p className="max-w-[60ch] leading-[1.6] whitespace-pre-line [overflow-wrap:anywhere]">{done.text}</p>
                  <p role="status" className="text-[13px] text-ink-2">
                    {done.live ? 'Your review is on the coffee’s page.' : 'Thanks, we have your review. If it’s approved, it goes on the coffee’s page.'}
                  </p>
                </div>
              ) : (
                <ReviewForm slug={l.slug} name={l.name} onSent={(r) => setMine([...mine, r])} />
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function ReviewForm({ slug, name, onSent }: { slug: string; name: string; onSent: (r: OwnReview) => void }) {
  const id = useId()
  const [rating, setRating] = useState(0)
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (sending) return
    if (!rating) return setError('Pick 1 to 5 stars.')
    if (!text.trim()) return setError('Write a few words about the coffee.')
    setError('')
    setSending(true)
    sendReview({ slug, rating, text }).then(onSent, (e: Error) => {
      setError(e.message)
      setSending(false)
    })
  }

  return (
    <form onSubmit={submit} aria-label={`Review ${name}`} className="flex max-w-[560px] flex-col gap-4">
      <StarPicker name={`${id}-stars`} legend="Your rating" value={rating} onChange={setRating} />
      <label className="flex flex-col gap-2.5 text-[13px] font-medium">
        Your review
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={REVIEW_MAX}
          rows={3}
          aria-describedby={error ? `${id}-error` : undefined}
          className="min-h-26 border-line-strong bg-paper px-3.5 py-3 text-base font-normal md:text-base"
        />
      </label>
      {error && (
        <p id={`${id}-error`} role="alert" className="flex items-center gap-1.5 text-[13px] text-destructive">
          <TriangleAlert aria-hidden className="size-4 shrink-0" />
          {error}
        </p>
      )}
      <Button type="submit" aria-disabled={sending} className="h-12 self-start px-6 text-[15px]">
        {sending ? 'Sending…' : 'Send review'}
      </Button>
    </form>
  )
}
