import type { ComponentProps } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Select({ className, block, plain, ...props }: ComponentProps<'select'> & { block?: boolean; plain?: boolean }) {
  return (
    <span className={cn('relative', block ? 'block' : 'inline-flex')}>
      <select {...props} className={cn('cursor-pointer appearance-none', block && 'w-full', className, plain ? 'pr-6' : 'pr-10')} />
      <ChevronDown aria-hidden="true" className={cn('pointer-events-none absolute top-1/2 size-4 -translate-y-1/2 text-ink-2', plain ? 'right-0' : 'right-3.5')} />
    </span>
  )
}
