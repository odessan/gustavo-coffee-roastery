import type { ReactNode } from 'react'
import { LabelStage } from '@/components/coffee/label-stage'
import { BlankLotCard } from '@/components/subscription/plan-fields'
import { formatIDR } from '@/lib/format'
import { grindLabel, sizeLabel } from '@/lib/options'
import { ROASTERS_CHOICE, formatDay, frequencyLabel, planName, planPrice } from '@/lib/subscription'
import { FLAVORS } from '@/lib/flavors'
import type { Coffee, FlavorFamily, SubscriptionPlan } from '@/types'

export type LabelHandoff = { label?: string; families?: FlavorFamily[] } | null

export function PlanStage({
  plan,
  coffee,
  handoff,
  compact,
}: {
  plan: SubscriptionPlan
  coffee?: Coffee
  handoff?: LabelHandoff
  compact?: boolean
}) {
  const rounded = compact ? 'rounded-lg' : undefined
  if (coffee)
    return <LabelStage src={coffee.image} alt={`${coffee.name} coffee label`} families={coffee.flavorFamilies} className={rounded} />
  if (handoff?.label && plan.coffee && plan.coffee !== ROASTERS_CHOICE)
    return <LabelStage src={handoff.label} alt="" families={handoff.families ?? []} className={rounded} />
  return (
    <div className="stage relative grid aspect-square w-full place-items-center place-content-center overflow-hidden rounded-lg">
      {plan.coffee === ROASTERS_CHOICE ? (
        <BlankLotCard className="aspect-[4/5] w-[46%]" caption={compact ? undefined : 'This delivery’s coffee'} />
      ) : (
        <span className="font-mono text-[11px] tracking-[0.06em] text-ash uppercase">Choose a coffee</span>
      )}
    </div>
  )
}

export function FlavourChips({ families }: { families: FlavorFamily[] }) {
  const chips = FLAVORS.filter((f) => families.includes(f.family))
  if (!chips.length) return null
  return (
    <ul aria-label="Flavour" className="flex flex-wrap gap-1.5">
      {chips.map((f) => (
        <li key={f.family} className={`rounded-full px-3 py-1.5 text-[13px] leading-none font-medium ${f.bg}`}>
          {f.label}
        </li>
      ))}
    </ul>
  )
}

export function PlanSummary({
  plan,
  coffee,
  first,
  rows = [],
  title = 'Your subscription',
  plain,
  action,
  children,
}: {
  plan: SubscriptionPlan
  coffee?: Coffee
  first?: Date
  rows?: [string, ReactNode][]
  title?: string
  plain?: boolean
  action?: ReactNode
  children?: ReactNode
}) {
  const price = planPrice(plan, coffee)
  const priceNode =
    price === undefined ? (
      <span className="text-ash">[Price to confirm]</span>
    ) : (
      <>
        <span className="font-sans text-ash">from </span>
        {formatIDR(price)}
      </>
    )
  const lines: [string, ReactNode][] = [
    ['Coffee', planName(plan, coffee)],
    ['Size', sizeLabel(plan.size)],
    ['Grind', grindLabel(plan.grind)],
    ['Bags', `${plan.qty} per delivery`],
    ['Rhythm', frequencyLabel(plan.every)],
    ...(first ? ([['First ships', formatDay(first, true)]] as [string, ReactNode][]) : []),
    ['Per delivery', priceNode],
    ...rows,
  ]
  return (
    <section aria-label={title} className={`flex flex-col border-y-2 border-ink pt-3.5 ${plain ? 'pb-5' : ''}`}>
      <div className="flex items-baseline justify-between gap-3 pb-3">
        <h2 className="font-heading text-xl font-semibold tracking-[-0.01em]">{title}</h2>
        {action}
      </div>
      <dl className={plain ? 'mt-1 flex flex-col gap-2' : undefined}>
        {lines.map(([term, value]) => (
          <div
            key={term}
            className={`grid grid-cols-[104px_minmax(0,1fr)] items-baseline gap-3 font-mono text-[13px] leading-[1.5] tabular-nums md:text-sm ${plain ? '' : 'border-t py-2.5'}`}
          >
            <dt className="label">{term}</dt>
            <dd className="min-w-0">{value}</dd>
          </div>
        ))}
      </dl>
      {children}
    </section>
  )
}
