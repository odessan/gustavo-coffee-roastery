import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'

export function Empty({
  icon: Icon,
  title,
  children,
  action,
  outline,
}: {
  icon: LucideIcon
  title: string
  children: ReactNode
  action?: ReactNode
  outline?: boolean
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-line px-7 py-12 text-center md:py-16">
      <span className="mb-1 flex size-14 items-center justify-center rounded-full bg-sand">
        <Icon className="size-[22px]" strokeWidth={1.6} aria-hidden />
      </span>
      <h3 className="font-heading text-[22px] font-semibold">{title}</h3>
      <p className="max-w-[280px] text-sm leading-[1.55] text-ink-2">{children}</p>
      {action && (
        <Button asChild variant={outline ? 'outline' : 'default'} className="mt-1 h-12 px-5 text-[15px]">
          {action}
        </Button>
      )}
    </div>
  )
}
