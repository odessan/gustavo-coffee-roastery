import { SkipForward } from 'lucide-react'
import { BlankLotCard } from '@/components/subscription/plan-fields'
import { spillFor } from '@/lib/flavors'
import { deliveryDates, formatDay, nextShipDay } from '@/lib/subscription'
import type { Coffee } from '@/types'


const plate = 'relative aspect-[4/3] w-full overflow-hidden rounded-lg'
const mini = 'font-mono text-[10px] tracking-[0.06em] text-ash uppercase'

export function ChoosePlate({ coffee }: { coffee?: Coffee }) {
  return (
    <div aria-hidden className={`stage ${plate} flex items-center justify-center gap-[7%]`} style={spillFor(coffee?.flavorFamilies ?? [])}>
      {coffee ? (
        <img src={coffee.image} alt="" loading="lazy" className="stage-label aspect-square w-[36%] -translate-y-[4%] object-contain" />
      ) : (
        <span className="aspect-square w-[36%] rounded-sm bg-sand" />
      )}
      <span className="font-mono text-[11px] tracking-[0.08em] text-ink-2 uppercase">or</span>
      <BlankLotCard className="aspect-[4/5] w-[29%] -translate-y-[4%]" />
    </div>
  )
}

export function RhythmPlate() {
  const pill = 'flex h-6 items-center rounded-full border border-line px-2 font-mono text-[10px] text-ash'
  const on = 'border-ink-2/60 bg-sand text-ink'
  return (
    <div aria-hidden className={`${plate} flex flex-col justify-center gap-4 border bg-paper px-[7%]`}>
      <div className="flex flex-col gap-1.5">
        <span className={mini}>Size</span>
        <div className="flex gap-1.5">
          {['100 g', '200 g', '500 g', '1 kg'].map((s) => (
            <span key={s} className={`${pill} ${s === '200 g' ? on : ''}`}>
              {s}
            </span>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className={mini}>Grind</span>
        <div className="grid grid-cols-4 overflow-hidden rounded-md border border-line text-center font-mono text-[10px]">
          {['Bean', 'Coarse', 'Medium', 'Fine'].map((g) => (
            <span key={g} className={`py-1 ${g === 'Medium' ? 'bg-sand text-ink' : 'text-ash'}`}>
              {g}
            </span>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className={mini}>Every 2 weeks</span>
        <span className="relative h-4 border-b border-line-strong">
          {Array.from({ length: 9 }, (_, i) => (
            <span key={i} className="absolute bottom-0 h-1.5 w-px bg-line-strong" style={{ left: `${(i / 8) * 100}%` }} />
          ))}
          {[0, 2, 4, 6, 8].map((w) => (
            <span
              key={w}
              className="absolute bottom-0 h-3 w-[3px] -translate-x-1/2 rounded-full bg-crema"
              style={{ left: `calc(${(w / 8) * 100}% + ${w === 0 ? 1.5 : w === 8 ? -1.5 : 0}px)` }}
            />
          ))}
        </span>
      </div>
    </div>
  )
}

export function ChangePlate({ swapTo }: { swapTo?: Coffee }) {
  const [a, b, c] = deliveryDates(nextShipDay(), 'biweekly', 3)
  const chip = 'flex h-6 items-center gap-1.5 rounded-full px-2.5 font-mono text-[10px] tracking-[0.06em] uppercase'
  return (
    <div aria-hidden className={`${plate} flex flex-col justify-center border bg-paper px-[7%]`}>
      <span className={`${mini} pb-2`}>Coming up</span>
      <ul className="border-b border-line font-mono text-[12px] tabular-nums">
        <li className="flex h-11 items-center justify-between border-t border-line">
          <span className="text-ash line-through">{formatDay(a, true)}</span>
          <span className={`${chip} border border-line-strong text-ink-2`}>
            <SkipForward className="size-3" strokeWidth={1.6} />
            Skipped
          </span>
        </li>
        <li className="flex h-11 items-center justify-between border-t border-line">
          <span>{formatDay(b, true)}</span>
          <span className={`${chip} bg-crema text-stone`}>Next</span>
        </li>
        <li className="flex h-11 items-center justify-between border-t border-line">
          <span>{formatDay(c, true)}</span>
          <span className={`${chip} border border-line-strong text-ink-2`}>
            {swapTo && <img src={swapTo.image} alt="" loading="lazy" className="size-4 rounded-[2px] object-contain" />}
            Swapped
          </span>
        </li>
      </ul>
    </div>
  )
}
