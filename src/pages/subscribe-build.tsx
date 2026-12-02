import { ArrowRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { getCoffees } from '@/api'
import { CoffeePicker } from '@/components/subscription/coffee-picker'
import { PlanFields } from '@/components/subscription/plan-fields'
import { FlavourChips, PlanStage, PlanSummary, type LabelHandoff } from '@/components/subscription/plan-summary'
import { Button } from '@/components/ui/button'
import { formatIDR } from '@/lib/format'
import { firstInStock } from '@/lib/options'
import { frequencyLabel, nextShipDay, planFromParams, planName, planPrice, planToParams } from '@/lib/subscription'
import type { Coffee, SubscriptionPlan } from '@/types'

const layout =
  'mx-auto w-full max-w-[720px] px-6 md:px-14 lg:grid lg:max-w-[1360px] lg:grid-cols-[minmax(0,1fr)_minmax(0,560px)] lg:items-start lg:gap-[clamp(32px,5vw,88px)]'

export function SubscribeBuildPage() {
  const [params, setParams] = useSearchParams()
  const plan = planFromParams(params)
  const navigate = useNavigate()
  const [coffees, setCoffees] = useState<Coffee[]>([])
  const [missing, setMissing] = useState(false)
  const [picking, setPicking] = useState(false)
  const coffeeField = useRef<HTMLDivElement>(null)
  const handoff = useLocation().state as LabelHandoff
  useEffect(() => {
    getCoffees().then(setCoffees)
  }, [])

  const mainBtn = useRef<HTMLButtonElement>(null)
  const [mainVisible, setMainVisible] = useState(false)
  useEffect(() => {
    const el = mainBtn.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setMainVisible(e.isIntersecting))
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const coffee = coffees.find((c) => c.slug === plan.coffee)
  const inStock = coffee && firstInStock(coffee)
  useEffect(() => {
    if (coffee && inStock !== plan.size && (!coffee.sizes.includes(plan.size) || coffee.offers[plan.size]?.soldOut))
      setParams(planToParams({ ...plan, size: inStock! }), { replace: true, preventScrollReset: true })
  })
  const price = planPrice(plan, coffee)
  const first = nextShipDay()

  const change = (patch: Partial<SubscriptionPlan>) => {
    if (patch.coffee) setMissing(false)
    setParams(planToParams({ ...plan, ...patch }), { replace: true, preventScrollReset: true })
  }

  const review = () => {
    if (!plan.coffee) {
      setMissing(true)
      coffeeField.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      coffeeField.current?.querySelector('input')?.focus({ preventScroll: true })
      return
    }
    navigate(`/subscribe/checkout?${planToParams(plan)}`)
  }

  const perDelivery = price === undefined ? '[To confirm]' : `from ${formatIDR(price)}`

  return (
    <div className="pb-0 md:pb-[clamp(96px,10vw,160px)]">
      <div className={`${layout} pt-8 md:pt-[clamp(40px,5vw,80px)]`}>
        <aside className="hidden flex-col gap-6 lg:sticky lg:top-28 lg:flex lg:max-w-[min(100%,calc(100svh-300px))]">
          <PlanStage plan={plan} coffee={coffee} handoff={handoff} />
          <div className="flex flex-col gap-3">
            <p className="font-heading text-2xl leading-tight font-semibold tracking-[-0.02em]">
              {planName(plan, coffee)}
              {coffee && <span className="mt-1 block text-[17px] font-medium text-ink-2">{coffee.notes.join(' · ')}</span>}
            </p>
            {coffee && <FlavourChips families={coffee.flavorFamilies} />}
          </div>
        </aside>

        <div className="flex flex-col gap-8 md:gap-10">
          <div className="flex flex-col gap-3">
            <h1 className="text-[36px] leading-[1] tracking-[-0.03em] md:text-[clamp(40px,4.4vw,64px)]">
              Build your subscription
            </h1>
            <p className="text-ink-2 md:text-[17px]">Five choices. You can change every one of them later.</p>
          </div>

          {plan.coffee && (
            <div className="flex items-center gap-5 md:gap-8 lg:hidden">
              <div className="w-[44%] max-w-[280px] flex-none">
                <PlanStage plan={plan} coffee={coffee} handoff={handoff} compact />
              </div>
              <div className="flex min-w-0 flex-col gap-2.5">
                <p className="font-heading text-xl leading-tight font-semibold tracking-[-0.02em]">
                  {planName(plan, coffee)}
                  <span className="mt-1 block text-[15px] font-medium text-ink-2">
                    {coffee ? coffee.notes.join(' · ') : plan.coffee === 'roasters-choice' ? 'Picked by Gustavo' : ''}
                  </span>
                </p>
                {coffee && <FlavourChips families={coffee.flavorFamilies} />}
              </div>
            </div>
          )}

          <div ref={coffeeField} className="scroll-mt-24">
            {missing && (
              <p role="alert" className="mb-4 rounded-lg border border-destructive/60 px-3.5 py-3 text-[15px] text-destructive">
                Choose a coffee, or Roaster’s choice, to continue.
              </p>
            )}
            <PlanFields
              plan={plan}
              coffees={coffees}
              onChange={change}
              idPrefix="build"
              first={first}
              onBrowse={() => setPicking(true)}
            />
            <CoffeePicker
              open={picking}
              setOpen={setPicking}
              coffees={coffees}
              current={plan.coffee}
              onSelect={(slug) => {
                const c = coffees.find((x) => x.slug === slug)
                change(c && (!c.sizes.includes(plan.size) || c.offers[plan.size]?.soldOut) ? { coffee: slug, size: firstInStock(c) } : { coffee: slug })
              }}
            />
          </div>

          <PlanSummary plan={plan} coffee={coffee} first={first} />

          <div className="flex flex-col gap-3 pb-12 md:pb-0">
            <Button ref={mainBtn} className="h-13 gap-2 text-base" onClick={review}>
              Review and check out
              <ArrowRight aria-hidden className="size-[18px]" strokeWidth={1.6} />
            </Button>
            <p className="text-center text-[13px] text-ash">Nothing is charged on the next page.</p>
          </div>
        </div>
      </div>

      <div
        inert={mainVisible}
        className={`sticky bottom-0 z-30 flex items-center gap-3 border-t bg-stone/95 px-6 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] backdrop-blur transition-[translate,opacity] duration-200 ease-out md:hidden ${mainVisible ? 'pointer-events-none translate-y-full opacity-0' : ''}`}
      >
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-[13px] font-semibold">
            {planName(plan, coffee)} · {frequencyLabel(plan.every).toLowerCase()}
          </span>
          <span className="font-mono text-[13px] leading-snug text-ink-2">{perDelivery} / delivery</span>
        </div>
        <Button className="h-[52px] flex-none px-5 text-base" onClick={review}>
          Review
        </Button>
      </div>
    </div>
  )
}
