import { Star } from 'lucide-react'
import { cn } from '@/lib/utils'

const SCORES = [1, 2, 3, 4, 5]
const star = (on: boolean) => (on ? 'fill-current' : 'text-ink/35')

export function Stars({ rating, className }: { rating: number; className?: string }) {
  return (
    <span role="img" aria-label={`${rating} out of 5 stars`} className={cn('flex gap-0.5', className)}>
      {SCORES.map((n) => (
        <Star key={n} aria-hidden className={cn('size-[18px]', star(n <= rating))} strokeWidth={1.6} />
      ))}
    </span>
  )
}

export function StarPicker({ name, legend, value, onChange }: { name: string; legend: string; value: number; onChange: (n: number) => void }) {
  return (
    <fieldset className="flex flex-col">
      <legend className="text-[13px] font-medium">{legend}</legend>
      <div className="-ml-2.5 flex">
        {SCORES.map((n) => (
          <label key={n} className="flex size-12 cursor-pointer items-center justify-center rounded-lg has-focus-visible:outline-2 has-focus-visible:-outline-offset-4 has-focus-visible:outline-ring">
            <input type="radio" name={name} value={n} checked={value === n} onChange={() => onChange(n)} className="sr-only" />
            <Star aria-hidden className={cn('size-7', star(n <= value))} strokeWidth={1.4} />
            <span className="sr-only">{n === 1 ? '1 star' : `${n} stars`}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
