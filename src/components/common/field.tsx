import { TriangleAlert } from 'lucide-react'
import { useId, type ComponentProps } from 'react'
import { Input } from '@/components/ui/input'

export function Field({ label, error, className, ...props }: { label: string; error?: string } & ComponentProps<'input'>) {
  const id = useId()
  return (
    <label className={`flex flex-col gap-2.5 text-[13px] font-medium ${className ?? ''}`}>
      {label}
      <Input
        className="h-13 border-line-strong bg-paper px-3.5 text-base font-normal md:text-base"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? id : undefined}
        {...props}
      />
      {error && (
        <span id={id} className="flex items-center gap-1.5 font-normal text-destructive">
          <TriangleAlert aria-hidden className="size-4 shrink-0" />
          {error}
        </span>
      )}
    </label>
  )
}
