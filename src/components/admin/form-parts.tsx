import type { ComponentProps, ReactNode } from 'react'
import { TriangleAlert } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Fl({ label, hint, error, children }: { label: ReactNode; hint?: string; error?: ReactNode; children: ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-2">
      <span className="text-sm font-semibold">{label}</span>
      {children}
      {hint && <span className="text-[13px] text-ash">{hint}</span>}
      {error && (
        <span className="flex items-center gap-1.5 text-[13px] text-cherry">
          <TriangleAlert className="size-4 shrink-0" />
          {error}
        </span>
      )}
    </label>
  )
}

export function Switch({ on, ...props }: { on: boolean } & ComponentProps<'button'>) {
  return (
    <button type="button" role="switch" aria-checked={on} {...props} className="flex h-11 w-12 shrink-0 items-center justify-center">
      <span className={cn('flex h-6.5 w-11 rounded-full p-[3px] transition-colors duration-150 motion-reduce:transition-none', on ? 'bg-ink' : 'bg-line-strong')}>
        <span className={cn('size-5 rounded-full bg-paper shadow-[0_1px_2px] shadow-ink/25 transition-transform duration-150 motion-reduce:transition-none', on && 'translate-x-[18px]')} />
      </span>
    </button>
  )
}
