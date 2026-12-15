import { useId } from 'react'
import { SIZES } from '@/lib/admin-products'
import { spillFor } from '@/lib/flavors'
import { formatIDR } from '@/lib/format'
import { sizeLabel } from '@/lib/options'
import { cn } from '@/lib/utils'
import type { Coffee, Size } from '@/types'

export function SizePicker({
  coffee,
  size,
  onChange,
  tiles,
  className,
}: {
  coffee: Coffee
  size: Size
  onChange: (size: Size) => void
  tiles?: boolean
  className?: string
}) {
  const name = useId()
  return (
    <div
      role="radiogroup"
      aria-label="Bag size"
      className={cn('grid', tiles ? 'grid-cols-2 gap-2 @[440px]:grid-cols-4' : 'gap-1 rounded-lg border border-ink/6 bg-ink/4 p-1', !tiles && coffee.soldOut && 'border-dashed border-line bg-transparent', className)}
    >
      {(tiles ? coffee.sizes : SIZES).map((s) => {
        const offer = coffee.offers[s]
        const input = (
          <input type="radio" name={name} className="sr-only" checked={size === s} disabled={!offer || offer.soldOut} onChange={() => onChange(s)} />
        )
        if (!tiles || !offer)
          return (
            <label
              key={s}
              className="relative flex min-h-11 cursor-pointer items-center justify-center rounded-md font-mono text-[12px] text-ink-2 transition-colors hover:text-ink has-checked:bg-ink/14 has-checked:text-ink has-checked:ring-1 has-checked:ring-ink has-checked:ring-inset has-disabled:cursor-not-allowed has-disabled:text-ash has-disabled:hover:text-ash has-[:checked:disabled]:bg-transparent has-[:checked:disabled]:text-ash has-[:checked:disabled]:ring-0 has-focus-visible:outline-2 has-focus-visible:outline-offset-1 has-focus-visible:outline-ring"
            >
              {input}
              <span className={cn(!offer && 'opacity-50', offer?.soldOut && !coffee.soldOut && 'line-through')}>{sizeLabel(s)}</span>
              {(!offer || offer.soldOut) && <span className="sr-only">{offer ? 'Sold out' : 'Not available'}</span>}
            </label>
          )
        return (
          <label
            key={s}
            className="group/size relative isolate flex min-h-16 cursor-pointer flex-col justify-center gap-0.5 overflow-hidden rounded-lg border border-line bg-paper px-3 py-2.5 transition-colors duration-160 ease-out hover:border-line-strong has-checked:border-ink has-disabled:cursor-not-allowed has-disabled:border-dashed has-disabled:bg-transparent has-disabled:hover:border-line has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
          >
            {input}
            <span
              aria-hidden
              style={spillFor(coffee.flavorFamilies)}
              className="stage absolute inset-0 -z-10 opacity-0 transition-opacity duration-200 ease-out group-has-checked/size:opacity-45 motion-reduce:transition-none"
            />
            <span className={cn('font-heading text-[17px] leading-tight font-semibold', offer.soldOut ? 'text-ash line-through' : 'text-ink')}>
              {sizeLabel(s)}
            </span>
            <span className={cn('font-mono text-[12px] whitespace-nowrap tabular-nums', offer.soldOut ? 'text-ash' : 'text-ink-2 group-has-checked/size:text-ink')}>
              {offer.soldOut ? 'Sold out' : formatIDR(offer.price)}
            </span>
          </label>
        )
      })}
    </div>
  )
}
