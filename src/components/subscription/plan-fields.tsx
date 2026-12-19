import { Minus, Plus } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { Choice, Radio } from '@/components/common/choice'
import { Button } from '@/components/ui/button'
import { formatIDR } from '@/lib/format'
import { labelThumb } from '@/lib/label-image'
import { GRINDS, firstInStock, sizeLabel } from '@/lib/options'
import { FREQUENCIES, ROASTERS_CHOICE, deliveryDates, formatDay, nextShipDay } from '@/lib/subscription'
import type { Coffee, Grind, Size, SubscriptionPlan } from '@/types'

const SIZES: Size[] = ['100g', '200g', '500g', '1kg']
const GRIND_ROWS: { id: Grind; label: string; hint: string }[] = [
  { id: 'whole-bean', label: 'Whole bean', hint: 'Freshest; grind as you brew' },
  ...GRINDS,
]
const rowBase =
  'flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border border-line-strong px-3.5 py-2.5 text-[15px] transition-colors duration-160 ease-out hover:border-ink-2 has-disabled:cursor-not-allowed has-disabled:border-dashed has-disabled:text-ash has-disabled:hover:border-line-strong has-checked:border-ink has-checked:bg-sand has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring'
const row = `${rowBase} justify-between`

export function PlanFields({
  plan,
  coffees,
  onChange,
  idPrefix,
  first,
  onBrowse,
}: {
  plan: SubscriptionPlan
  coffees: Coffee[]
  onChange: (patch: Partial<SubscriptionPlan>) => void
  idPrefix: string
  first?: Date
  onBrowse?: () => void
}) {
  const start = first ?? nextShipDay()
  const [open, setOpen] = useState(!plan.coffee)
  const collapsed = !!plan.coffee && !open
  const list = useRef<HTMLDivElement>(null)
  const byPointer = useRef(false)
  const chosen = coffees.find((c) => c.slug === plan.coffee)
  const sizes = chosen?.sizes ?? SIZES
  const pick = (coffee: string) => {
    const next = coffees.find((c) => c.slug === coffee)
    onChange(next && (!next.sizes.includes(plan.size) || next.offers[plan.size]?.soldOut) ? { coffee, size: firstInStock(next) } : { coffee })
  }
  const show = (slug: string) => !collapsed || plan.coffee === slug
  const change = () => {
    if (onBrowse) return onBrowse()
    setOpen(true)
    requestAnimationFrame(() => list.current?.querySelector<HTMLInputElement>('input:checked')?.focus())
  }
  return (
    <div className="flex flex-col gap-10">
      <Choice legend="Coffee">
        <div
          ref={list}
          className="relative flex flex-col gap-2"
          onPointerDown={() => (byPointer.current = true)}
          onKeyDown={() => (byPointer.current = false)}
          onClick={(e) => {
            if (byPointer.current && (e.target as HTMLElement).matches('input[type=radio]')) setOpen(false)
          }}
          onBlur={(e) => {
            if (plan.coffee && !e.currentTarget.contains(e.relatedTarget)) setOpen(false)
          }}
        >
          {show(ROASTERS_CHOICE) && (
            <CoffeeRow
              name={`${idPrefix}-coffee`}
              checked={plan.coffee === ROASTERS_CHOICE}
              onChange={() => pick(ROASTERS_CHOICE)}
              thumb={<BlankLotCard />}
              title="Roaster’s choice"
              meta="A different coffee each delivery, picked by Gustavo"
              price={<span className="text-ash">[Price to confirm]</span>}
            />
          )}
          {coffees.filter((c) => show(c.slug)).map((c) => (
            <CoffeeRow
              key={c.slug}
              name={`${idPrefix}-coffee`}
              checked={plan.coffee === c.slug}
              onChange={() => pick(c.slug)}
              disabled={c.soldOut}
              thumb={<img src={labelThumb(c.image)} alt="" width={56} height={56} loading="lazy" className="size-14 rounded-sm object-contain" />}
              title={c.name}
              meta={c.notes.join(', ')}
              price={
                c.soldOut ? (
                  'Sold out'
                ) : (
                  <>
                    {formatIDR(c.price)} <span className="text-xs text-ash">/ {sizeLabel(c.priceSize)}</span>
                  </>
                )
              }
            />
          ))}
          {collapsed && (
            <button
              type="button"
              onClick={change}
              className="absolute top-1/2 right-1.5 flex min-h-11 -translate-y-1/2 items-center px-2.5 text-[15px] font-medium link"
            >
              Change<span className="sr-only"> coffee</span>
              {onBrowse && <span className="sr-only">, opens the full list</span>}
            </button>
          )}
        </div>
        {show(ROASTERS_CHOICE) && (
          <p className="text-[13px] text-ash">Roaster’s choice is a proposal: [to confirm with Gustavo].</p>
        )}
      </Choice>

      <Choice legend="Bag size">
        <div className="flex flex-wrap gap-2">
          {sizes.map((s) => (
            <Radio key={s} name={`${idPrefix}-size`} checked={plan.size === s} onChange={() => onChange({ size: s })} disabled={chosen?.offers[s]?.soldOut} pill>
              {sizeLabel(s)}
              {chosen?.offers[s]?.soldOut && <span className="text-xs">(sold out)</span>}
            </Radio>
          ))}
        </div>
      </Choice>

      <Choice legend="Grind">
        <div className="flex flex-col gap-2">
          {GRIND_ROWS.map((g) => (
            <label key={g.id} className={row}>
              <input
                type="radio"
                name={`${idPrefix}-grind`}
                className="sr-only"
                checked={plan.grind === g.id}
                onChange={() => onChange({ grind: g.id })}
              />
              {g.label}
              <span className="text-right text-[13px] text-ink-2">{g.hint}</span>
            </label>
          ))}
        </div>
      </Choice>

      <Choice legend="Bags per delivery">
        <div role="group" aria-label="Bags per delivery" className="flex h-[52px] w-fit items-center rounded-lg border border-line-strong">
          <Button
            variant="ghost"
            size="icon"
            className="size-11"
            aria-label="Fewer bags"
            disabled={plan.qty <= 1}
            onClick={() => onChange({ qty: plan.qty - 1 })}
          >
            <Minus className="size-[18px]" strokeWidth={1.6} />
          </Button>
          <span aria-live="polite" className="min-w-8 text-center font-mono text-[15px] tabular-nums">
            {plan.qty}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="size-11"
            aria-label="More bags"
            disabled={plan.qty >= 10}
            onClick={() => onChange({ qty: plan.qty + 1 })}
          >
            <Plus className="size-[18px]" strokeWidth={1.6} />
          </Button>
        </div>
      </Choice>

      <Choice legend="How often">
        <div className="flex flex-col gap-2">
          {FREQUENCIES.map((f) => (
            <label key={f.id} className={`${row} flex-wrap`}>
              <input
                type="radio"
                name={`${idPrefix}-every`}
                className="sr-only"
                checked={plan.every === f.id}
                onChange={() => onChange({ every: f.id })}
              />
              {f.label}
              <span className="font-mono text-[12px] text-ink-2 tabular-nums">
                {deliveryDates(start, f.id, 3)
                  .map((d) => formatDay(d))
                  .join(', ')}
              </span>
            </label>
          ))}
        </div>
        <p className="text-[13px] text-ash">Example ship dates. Ship day and order cut-off [to confirm].</p>
      </Choice>
    </div>
  )
}

function CoffeeRow({
  name,
  checked,
  onChange,
  thumb,
  title,
  meta,
  price,
  disabled,
}: {
  name: string
  checked: boolean
  onChange: () => void
  disabled?: boolean
  thumb: ReactNode
  title: string
  meta: string
  price: ReactNode
}) {
  return (
    <label className={`${rowBase} gap-3.5 px-2.5 has-[~button]:pr-24`}>
      <input type="radio" name={name} className="sr-only" checked={checked} disabled={disabled} onChange={onChange} />
      {thumb}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <b className="font-heading text-[17px] leading-tight font-semibold tracking-[-0.01em]">{title}</b>
        <span className="text-[13px] leading-snug text-ink-2">{meta}</span>
        <span className="pt-1 font-mono text-[13px] tabular-nums">{price}</span>
      </span>
    </label>
  )
}

export function BlankLotCard({ className = 'size-14', caption }: { className?: string; caption?: string }) {
  return (
    <span
      aria-hidden
      className={`grid flex-none place-items-center rounded-sm border border-dashed border-line-strong bg-band ${className}`}
    >
      <span className={`flex w-[68%] flex-col justify-evenly ${caption ? 'h-[56%]' : 'h-[46%]'}`}>
        {caption && <span className="label text-[11px] text-ink-2">{caption}</span>}
        <span className="h-px w-full bg-ink/70" />
        <span className="h-px w-3/4 bg-line-strong" />
        <span className="h-px w-1/2 bg-line-strong" />
      </span>
    </span>
  )
}
