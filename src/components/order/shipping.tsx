import { AlertCircle, TriangleAlert, Truck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { getShippingAreas } from '@/api'
import { Input } from '@/components/ui/input'
import { formatIDR } from '@/lib/format'
import { useContact } from '@/lib/nav'
import { shippingCharge } from '@/lib/shipping'
import type { ShippingArea, ShippingQuote } from '@/types'

export function CourierOptions({
  area,
  quote,
  error: quoteError,
  option,
  onPick,
  invalid,
}: {
  area?: ShippingArea
  quote?: ShippingQuote
  error?: string
  option?: string
  onPick: (id: string) => void
  invalid?: string
}) {
  const contact = useContact()
  return (
    <>
      {!area ? (
        <p className="flex items-center gap-3 rounded-lg border border-dashed border-line-strong bg-band p-5 text-[15px] text-ink-2">
          <Truck aria-hidden className="size-5 flex-none text-crema" strokeWidth={1.6} />
          Pick your area above to see couriers and prices.
        </p>
      ) : quoteError ? (
        <p role="alert" className="flex gap-2.5 rounded-lg border border-destructive/40 bg-paper p-4 text-[15px]">
          <AlertCircle aria-hidden className="mt-0.5 size-[18px] flex-none text-destructive" strokeWidth={1.6} />
          {quoteError}
        </p>
      ) : !quote ? (
        <p aria-live="polite" className="rounded-lg border border-line p-5 text-[15px] text-ash">
          Checking couriers…
        </p>
      ) : !quote.options.length ? (
        <p role="alert" className="rounded-lg border border-line p-5 text-[15px] text-ink-2">
          No courier delivers to this area. Check the area, or{' '}
          <a href={contact.wa} target="_blank" rel="noopener" className="text-cherry hover:text-ink">
            WhatsApp us
          </a>
          .
        </p>
      ) : (
        <fieldset id="option-field" tabIndex={-1} aria-describedby={invalid ? 'option-error' : undefined} className="flex flex-col gap-2.5">
          <legend className="sr-only">Delivery option</legend>
          {quote.options.map((o) => (
            <label
              key={o.id}
              className="flex cursor-pointer items-center gap-3.5 rounded-lg border border-line-strong bg-paper p-4 has-checked:border-ink has-checked:ring-1 has-checked:ring-ink has-checked:ring-inset has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
            >
              <input type="radio" name="option" checked={option === o.id} onChange={() => onPick(o.id)} className="size-5 flex-none accent-ink" />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="font-medium">
                  {o.name} {o.service}
                </span>
                {o.etd && <span className="text-[13px] text-ash">{arrives(o.etd)}</span>}
              </span>
              <span className="flex flex-col items-end font-mono text-sm tabular-nums">
                {formatIDR(shippingCharge(o.cost, quote))}
                {shippingCharge(o.cost, quote) < o.cost && <s className="text-[12px] text-ash">{formatIDR(o.cost)}</s>}
              </span>
            </label>
          ))}
          {invalid && (
            <span id="option-error" className="flex items-center gap-1.5 text-[13px] text-cherry">
              <TriangleAlert aria-hidden className="size-4 shrink-0" />
              {invalid}
            </span>
          )}
        </fieldset>
      )}
    </>
  )
}

function arrives(etd: string) {
  const d = etd.replace(/\s*(days?|hari)\s*$/i, '')
  return d === '0' ? 'Same day' : d === '1' ? 'About 1 day' : `About ${d} days`
}

export function AreaPicker({ area, onPick, onClear, error }: { area?: ShippingArea; onPick: (a: ShippingArea) => void; onClear: () => void; error?: string }) {
  const [q, setQ] = useState('')
  const [result, setResult] = useState<{ term: string; list?: ShippingArea[]; error?: string }>({ term: '' })
  const term = q.trim()
  const found = result.term === term ? result.list : undefined
  const failed = result.term === term ? result.error : undefined

  useEffect(() => {
    if (term.length < 3) return
    let live = true
    const t = setTimeout(() => {
      getShippingAreas(term).then(
        (list) => live && setResult({ term, list }),
        (e: Error) => live && setResult({ term, error: e.message }),
      )
    }, 400)
    return () => {
      live = false
      clearTimeout(t)
    }
  }, [term])

  if (area)
    return (
      <div className="flex flex-col gap-2.5 text-[13px] font-medium md:col-span-2">
        <span id="area-label">Area</span>
        <div className="flex items-center justify-between gap-3 rounded-md border border-line-strong bg-paper px-3.5 py-2.5">
          <span aria-labelledby="area-label" className="text-[15px] font-normal">
            {area.label}
          </span>
          <button
            type="button"
            id="area-field"
            onClick={() => {
              onClear()
              setQ('')
            }}
            className="hit flex-none text-[15px] text-cherry hover:text-ink"
          >
            Change
          </button>
        </div>
      </div>
    )

  return (
    <div className="flex flex-col gap-2.5 md:col-span-2">
      <label className="flex flex-col gap-2.5 text-[13px] font-medium">
        Area for shipping
        <Input
          id="area-field"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Kelurahan, kecamatan or postal code"
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby="area-help"
          className="h-13 border-line-strong bg-paper px-3.5 text-base font-normal md:text-base"
        />
      </label>
      <p id="area-help" aria-live="polite" className={`flex items-center gap-1.5 text-[13px] ${error || failed ? 'text-cherry' : 'text-ash'}`}>
        {(error || failed) && <TriangleAlert aria-hidden className="size-4 shrink-0" />}
        {failed ??
          (term.length < 3
            ? (error ?? 'Type at least 3 letters, then pick your area from the list.')
            : !found
              ? 'Searching…'
              : found.length
                ? `${found.length} ${found.length === 1 ? 'area' : 'areas'} found. Pick yours.`
                : 'No area found. Try your kecamatan or postal code.')}
      </p>
      {!!found?.length && (
        <ul aria-label="Areas" className="flex flex-col overflow-hidden rounded-md border border-line-strong bg-paper">
          {found.map((a) => (
            <li key={a.id} className="border-b border-line last:border-b-0">
              <button type="button" onClick={() => onPick(a)} className="flex min-h-11 w-full items-center px-3.5 py-2.5 text-left text-[15px] hover:bg-band focus-visible:bg-band">
                {a.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
