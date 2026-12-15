import type { ReactNode } from 'react'

export function Choice({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="label mb-2.5 text-ink">{legend}</legend>
      {children}
    </fieldset>
  )
}

export function Radio({
  name,
  checked,
  onChange,
  pill,
  segment,
  disabled,
  children,
}: {
  name: string
  checked: boolean
  onChange: () => void
  pill?: boolean
  segment?: boolean
  disabled?: boolean
  children: ReactNode
}) {
  return (
    <label
      className={`flex cursor-pointer items-center justify-center gap-1.5 text-[15px] has-checked:bg-ink/14 has-checked:ring-1 has-checked:ring-ink has-checked:ring-inset has-disabled:cursor-not-allowed has-disabled:border-dashed has-disabled:text-ash has-focus-visible:outline-2 has-focus-visible:-outline-offset-4 has-focus-visible:outline-ring ${
        pill
          ? 'h-11 rounded-full border border-line-strong px-[18px] text-sm hover:border-ink has-checked:border-ink has-disabled:hover:border-line-strong'
          : ''
      } ${segment ? 'h-[46px] font-medium' : ''}`}
    >
      <input type="radio" name={name} className="sr-only" checked={checked} disabled={disabled} onChange={onChange} />
      {children}
    </label>
  )
}
