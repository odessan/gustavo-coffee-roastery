import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export function CoffeeBag({
  label,
  alt = '',
  priority,
  labelClassName,
  className,
  ...props
}: ComponentProps<'div'> & {
  label?: string
  alt?: string
  priority?: boolean
  labelClassName?: string
}) {
  return (
    <div className={cn('relative', className)} {...props}>
      <img
        src="/images/hero-bag.webp"
        alt=""
        width={800}
        height={1318}
        fetchPriority={priority ? 'high' : undefined}
        className="block h-auto w-full"
      />
      {label && (
        <img
          src={label}
          alt={alt}
          width={512}
          height={512}
          loading={priority ? undefined : 'lazy'}
          className={cn(
            'absolute top-[31%] left-[16%] aspect-square w-[66%] object-contain shadow-[0_1px_3px_rgb(0_0_0/0.6)]',
            labelClassName,
          )}
        />
      )}
    </div>
  )
}
