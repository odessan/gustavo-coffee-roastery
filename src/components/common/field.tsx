import type { ComponentProps } from 'react'
import { Input } from '@/components/ui/input'

export function Field({ label, className, ...props }: { label: string } & ComponentProps<'input'>) {
  return (
    <label className={`flex flex-col gap-2.5 text-[13px] font-medium ${className ?? ''}`}>
      {label}
      <Input className="h-13 border-line-strong bg-paper px-3.5 text-base font-normal md:text-base" {...props} />
    </label>
  )
}
