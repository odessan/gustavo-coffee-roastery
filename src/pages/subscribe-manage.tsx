import { Pause, Pencil, Play, Repeat, RotateCcw, X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { getCoffees, getSubscriptions, saveSubscription } from '@/api'
import { Empty } from '@/components/common/empty'
import { SheetGrabber } from '@/components/layout/sheet-grabber'
import { BlankLotCard, PlanFields } from '@/components/subscription/plan-fields'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { formatIDR } from '@/lib/format'
import { labelSet } from '@/lib/label-image'
import { useSheetHistory } from '@/lib/nav'
import { itemLabel } from '@/lib/options'
import { dayKey, deliveryDates, formatDay, frequencyLabel, fromKey, nextShipDay, planName, planPrice } from '@/lib/subscription'
import { useMedia } from '@/lib/use-media'
import type { Coffee, Subscription, SubscriptionPlan } from '@/types'

const wrap = 'mx-auto w-full max-w-[1360px] px-6 md:px-14'
const action =
  'h-11 gap-2 border-line-strong bg-transparent px-4 text-[15px] hover:border-ink [&_svg]:size-[18px] [&_svg]:stroke-[1.6]'

const PAUSES: { label: string; days: number }[] = [
  { label: '2 weeks', days: 14 },
  { label: '1 month', days: 30 },
  { label: '2 months', days: 61 },
]
const inDays = (n: number) => dayKey(nextShipDay(new Date(Date.now() + (n - 1) * 86_400_000)))

export function SubscribeManagePage() {
  const [subs, setSubs] = useState<Subscription[]>()
  const [coffees, setCoffees] = useState<Coffee[]>([])
  useEffect(() => {
    getSubscriptions().then(setSubs)
    getCoffees().then(setCoffees)
  }, [])

  const save = async (sub: Subscription, message: string) => {
    setSubs(await saveSubscription(sub))
    toast(message)
  }

  return (
    <div className={`${wrap} pt-9 pb-14 md:pt-[clamp(48px,6vw,88px)] md:pb-[clamp(96px,10vw,160px)]`}>
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between md:gap-10">
        <div className="flex flex-col gap-3">
          <h1 className="text-[36px] leading-none tracking-[-0.03em] md:text-[clamp(40px,4.4vw,64px)]">Your subscriptions</h1>
          {!!subs?.length && (
            <p className="font-mono text-[11px] leading-[1.6] tracking-[0.02em] text-ash">
              Changes stay in this tab; nothing is charged.
            </p>
          )}
        </div>
        {!!subs?.length && (
          <Link
            to="/subscribe/build"
            className="flex min-h-11 items-center self-start text-[15px] font-medium link md:self-auto"
          >
            Start another subscription
          </Link>
        )}
      </div>

      <div className="mt-8 flex flex-col gap-6 md:mt-12 md:gap-8">
        {subs?.length === 0 && (
          <Empty icon={Repeat} title="No subscriptions yet" action={<Link to="/subscribe/build">Build your subscription</Link>}>
            Nothing is charged yet. Subscriptions open when payments are connected.
          </Empty>
        )}
        {subs?.map((s) => (
          <SubscriptionCard key={s.id} sub={s} coffee={coffees.find((c) => c.slug === s.coffee)} coffees={coffees} onSave={save} />
        ))}
      </div>
    </div>
  )
}

function SubscriptionCard({
  sub,
  coffee,
  coffees,
  onSave,
}: {
  sub: Subscription
  coffee?: Coffee
  coffees: Coffee[]
  onSave: (sub: Subscription, message: string) => void
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<SubscriptionPlan>(sub)
  const [pausing, setPausing] = useState(false)
  const upcoming = deliveryDates(fromKey(sub.next), sub.every, 4)
  const nextReal = upcoming.find((d) => !sub.skipped.includes(dayKey(d)))
  const price = planPrice(sub, coffee)
  const name = planName(sub, coffee)

  const toggleSkip = (d: Date) => {
    const k = dayKey(d)
    const skipped = sub.skipped.includes(k)
    onSave(
      { ...sub, skipped: skipped ? sub.skipped.filter((x) => x !== k) : [...sub.skipped, k] },
      skipped ? `${formatDay(d)} is back on` : `Skipped ${formatDay(d)}`,
    )
  }

  const status =
    sub.status === 'active' ? (
      <span className="rounded-full bg-ink px-2.5 py-1 font-mono text-[11px] tracking-[0.06em] text-stone uppercase">Active</span>
    ) : (
      <span className="rounded-full border border-line-strong px-2.5 py-1 font-mono text-[11px] tracking-[0.06em] text-ink-2 uppercase">
        {sub.status === 'paused' ? 'Paused' : 'Cancelled'}
      </span>
    )

  return (
    <article
      aria-labelledby={`${sub.id}-name`}
      className={`grid gap-6 rounded-lg border bg-paper p-5 md:grid-cols-[180px_minmax(0,1fr)_minmax(0,1fr)] md:gap-x-[clamp(24px,3.5vw,56px)] md:p-8 ${sub.status === 'cancelled' ? 'opacity-80' : ''}`}
    >
      <div className="flex items-start gap-4 md:flex-col md:gap-5">
        {coffee ? (
          <img
            src={coffee.image}
            srcSet={labelSet(coffee.image)}
            sizes="(min-width: 768px) 180px, 80px"
            alt=""
            width={180}
            height={180}
            className="stage-label size-20 flex-none rounded-sm object-contain md:size-[180px]"
          />
        ) : (
          <BlankLotCard className="aspect-[4/5] w-16 md:w-[144px]" />
        )}
        <div className="flex min-w-0 flex-col gap-2 md:hidden">
          <Heading id={sub.id} name={name} status={status} />
        </div>
      </div>

      <div className="flex flex-col gap-5">
        <div className="hidden flex-col gap-2 md:flex">
          <Heading id={sub.id} name={name} status={status} />
        </div>
        <p className="font-mono text-[13px] leading-[1.6] text-ink-2 tabular-nums md:text-sm">
          {itemLabel(sub.size, sub.grind)}, {sub.qty} {sub.qty === 1 ? 'bag' : 'bags'},{' '}
          {frequencyLabel(sub.every).toLowerCase()}
          <br />
          {price === undefined ? <span className="text-ash">[Price to confirm]</span> : `from ${formatIDR(price)}`} per
          delivery, <span className="whitespace-nowrap text-ash">{sub.id}</span>
        </p>

        <div className="flex flex-col gap-1 border-t-2 border-ink pt-4">
          <span className="label">
            {sub.status === 'active' ? 'Next ships' : sub.status === 'paused' ? 'Paused until' : 'Deliveries stopped'}
          </span>
          <span className="font-heading text-[28px] leading-tight font-semibold tracking-[-0.02em] md:text-[34px]">
            {sub.status === 'cancelled'
              ? 'Cancelled'
              : sub.status === 'paused'
                ? formatDay(fromKey(sub.pausedUntil ?? sub.next), true)
                : nextReal
                  ? formatDay(nextReal, true)
                  : 'All skipped'}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {sub.status !== 'cancelled' && (
            <Button
              variant="outline"
              className={action}
              onClick={() => {
                setDraft(sub)
                setEditing(true)
              }}
            >
              <Pencil aria-hidden />
              Change plan
            </Button>
          )}
          {sub.status === 'active' && <PauseDialog open={pausing} onOpenChange={setPausing} onPause={(days) => onSave({ ...sub, status: 'paused', pausedUntil: inDays(days), next: inDays(days), skipped: [] }, `Paused until ${formatDay(fromKey(inDays(days)))}`)} />}
          {sub.status === 'paused' && (
            <Button
              variant="outline"
              className={action}
              onClick={() => onSave({ ...sub, status: 'active', pausedUntil: undefined, next: inDays(1) }, 'Deliveries are back on')}
            >
              <Play aria-hidden />
              Resume now
            </Button>
          )}
          {sub.status === 'cancelled' ? (
            <Button
              variant="outline"
              className={action}
              onClick={() => onSave({ ...sub, status: 'active', next: inDays(1), skipped: [] }, 'Subscription restarted')}
            >
              <RotateCcw aria-hidden />
              Restart
            </Button>
          ) : (
            <CancelDialog
              name={name}
              onCancel={() => onSave({ ...sub, status: 'cancelled' }, 'Subscription cancelled')}
              onPause={sub.status === 'active' ? () => setPausing(true) : undefined}
            />
          )}
        </div>
      </div>

      {sub.status === 'active' && (
        <section aria-label={`Upcoming deliveries for ${name}`} className="flex flex-col">
          <h3 className="label pb-3">Upcoming ship dates</h3>
          <ul className="border-b border-line">
            {upcoming.map((d) => {
              const skipped = sub.skipped.includes(dayKey(d))
              return (
                <li key={dayKey(d)} className="flex min-h-14 items-center justify-between gap-3 border-t border-line">
                  <span className={`font-mono text-[15px] tabular-nums ${skipped ? 'text-ash line-through' : ''}`}>
                    {formatDay(d, true)}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleSkip(d)}
                    aria-label={`${skipped ? 'Undo skip' : 'Skip'} delivery shipping ${formatDay(d, true)}`}
                    className="flex min-h-11 min-w-16 items-center justify-end text-[15px] font-medium link"
                  >
                    {skipped ? 'Undo skip' : 'Skip'}
                  </button>
                </li>
              )
            })}
          </ul>
          <p className="pt-3 text-[13px] text-ash">Changes close [cut-off to confirm] before each delivery.</p>
        </section>
      )}
      {sub.status === 'paused' && (
        <p className="text-[15px] leading-[1.6] text-ink-2 md:self-end">
          Nothing ships or is charged while it’s paused. Deliveries start again on{' '}
          {formatDay(fromKey(sub.pausedUntil ?? sub.next), true)}, or now if you resume.
        </p>
      )}
      {sub.status === 'cancelled' && (
        <p className="text-[15px] leading-[1.6] text-ink-2 md:self-end">
          No more deliveries. Restart it with the same plan any time.
        </p>
      )}

      <EditSheet
        open={editing}
        setOpen={setEditing}
        sub={sub}
        draft={draft}
        setDraft={setDraft}
        coffees={coffees}
        onSave={(plan) => onSave({ ...sub, ...plan }, 'Plan updated')}
      />
    </article>
  )
}

function Heading({ id, name, status }: { id: string; name: string; status: ReactNode }) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-2.5">{status}</div>
      <h2 id={`${id}-name`} className="text-[24px] leading-[1.1] tracking-[-0.02em] md:text-[30px]">
        {name}
      </h2>
    </>
  )
}

function PauseDialog({ open, onOpenChange, onPause }: { open: boolean; onOpenChange: (open: boolean) => void; onPause: (days: number) => void }) {
  const [days, setDays] = useState(PAUSES[0].days)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" className={action}>
          <Pause aria-hidden />
          Pause
        </Button>
      </DialogTrigger>
      <DialogContent showCloseButton={false} className="gap-5 rounded-lg bg-surface-elevated p-6 sm:max-w-[420px]">
        <DialogTitle className="font-heading text-2xl font-semibold">Pause deliveries</DialogTitle>
        <DialogDescription className="text-[15px] leading-[1.55] text-ink-2">
          Nothing ships or is charged while it’s paused. It starts again by itself.
        </DialogDescription>
        <fieldset className="flex flex-col gap-2">
          <legend className="label mb-2.5 text-ink">For</legend>
          {PAUSES.map((p) => (
            <label
              key={p.days}
              className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-lg border border-line-strong px-3.5 text-[15px] has-checked:border-ink has-checked:bg-sand has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
            >
              <input type="radio" name="pause" className="sr-only" checked={days === p.days} onChange={() => setDays(p.days)} />
              {p.label}
              <span className="font-mono text-[13px] text-ink-2">until {formatDay(fromKey(inDays(p.days)))}</span>
            </label>
          ))}
        </fieldset>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <DialogClose asChild>
            <Button variant="outline" className={action}>
              Keep it going
            </Button>
          </DialogClose>
          <DialogClose asChild>
            <Button className="h-11 px-5 text-[15px]" onClick={() => onPause(days)}>
              Pause
            </Button>
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function CancelDialog({ name, onCancel, onPause }: { name: string; onCancel: () => void; onPause?: () => void }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" className="h-11 gap-2 px-4 text-[15px] text-ink-2 hover:text-destructive [&_svg]:size-[18px] [&_svg]:stroke-[1.6]">
          <X aria-hidden />
          Cancel
        </Button>
      </DialogTrigger>
      <DialogContent showCloseButton={false} className="gap-5 rounded-lg bg-surface-elevated p-6 sm:max-w-[560px]">
        <DialogTitle className="font-heading text-2xl font-semibold">Cancel {name}?</DialogTitle>
        <DialogDescription className="text-[15px] leading-[1.6] text-ink-2">
          Deliveries stop and nothing more is charged. A delivery already being roasted [may still ship: to confirm].
          You can restart with the same plan any time.{onPause && ' If you only need a break, pause instead.'}
        </DialogDescription>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <DialogClose asChild>
            <Button variant="outline" className={action}>
              Keep subscription
            </Button>
          </DialogClose>
          {onPause && (
            <DialogClose asChild>
              <Button variant="outline" className={action} onClick={onPause}>
                <Pause aria-hidden />
                Pause instead
              </Button>
            </DialogClose>
          )}
          <DialogClose asChild>
            <Button variant="destructive" className="h-11 px-5 text-[15px]" onClick={onCancel}>
              Cancel subscription
            </Button>
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function EditSheet({
  open,
  setOpen,
  sub,
  draft,
  setDraft,
  coffees,
  onSave,
}: {
  open: boolean
  setOpen: (open: boolean) => void
  sub: Subscription
  draft: SubscriptionPlan
  setDraft: (update: (d: SubscriptionPlan) => SubscriptionPlan) => void
  coffees: Coffee[]
  onSave: (plan: SubscriptionPlan) => void
}) {
  const isDesktop = useMedia('(min-width: 768px)')
  const { onOpenChange, onClickCapture, onOpenAutoFocus, onCloseAutoFocus, close } = useSheetHistory(open, setOpen)

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={isDesktop ? 'right' : 'bottom'}
        showCloseButton={false}
        className="gap-0 bg-stone text-base text-ink max-md:top-[max(1.5rem,env(safe-area-inset-top))] max-md:rounded-t-xl data-[side=right]:w-full data-[side=right]:sm:max-w-[520px] md:shadow-panel"
        onClickCapture={onClickCapture}
        onOpenAutoFocus={onOpenAutoFocus}
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <SheetGrabber onClose={() => close()} off={isDesktop}>
          <div className="flex items-center justify-between border-b border-line py-3 pr-2 pl-6 md:py-5 md:pr-4 md:pl-8">
            <SheetTitle className="font-heading text-[22px] font-semibold text-ink md:text-[26px]">Change plan</SheetTitle>
            <SheetDescription className="sr-only">Change the coffee, size, grind, bags and rhythm.</SheetDescription>
            <SheetClose asChild>
              <Button variant="ghost" size="icon" className="size-11" aria-label="Close">
                <X className="size-[22px]" strokeWidth={1.6} />
              </Button>
            </SheetClose>
          </div>
        </SheetGrabber>
        <div className="flex-1 overflow-y-auto px-6 pt-6 pb-8 md:px-8">
          <PlanFields
            plan={draft}
            coffees={coffees}
            onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))}
            idPrefix={`edit-${sub.id}`}
            first={fromKey(sub.next)}
          />
        </div>
        <div className="flex gap-2 border-t border-line bg-paper px-6 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] md:px-8">
          <Button variant="outline" className={`${action} h-13 flex-1`} onClick={() => close()}>
            Discard
          </Button>
          <Button
            className="h-13 flex-[2] text-base"
            onClick={() => {
              onSave(draft)
              close()
            }}
          >
            Save changes
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
