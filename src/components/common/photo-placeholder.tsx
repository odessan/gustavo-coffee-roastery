import type { ReactNode } from 'react'
import { PREVIEW } from '@/lib/preview'
import { cn } from '@/lib/utils'

export function PhotoPlaceholder({ className, children }: { className?: string; children: ReactNode }) {
  if (!PREVIEW) return null
  return (
    <div
      className={cn(
        'flex items-center justify-center rounded-lg border border-dashed border-line-strong bg-band p-4 text-center font-mono text-[11px] tracking-[0.06em] text-ash uppercase',
        className,
      )}
    >
      {children}
    </div>
  )
}
