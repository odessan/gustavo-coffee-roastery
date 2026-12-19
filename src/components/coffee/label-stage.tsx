import { labelMedium } from '@/lib/label-image'
import { cn } from '@/lib/utils'

export function LabelStage({ src, alt, className = 'md:rounded-lg' }: { src: string; alt: string; className?: string }) {
  const card = new URL(labelMedium(src), location.href).href
  const seen = performance.getEntriesByName(card).length > 0
  return (
    <img
      src={src}
      alt={alt}
      width={800}
      height={800}
      fetchPriority="high"
      style={{ viewTransitionName: 'coffee-label', background: seen ? `url("${card}") center / contain no-repeat` : undefined }}
      className={cn('aspect-square w-full object-contain', className)}
    />
  )
}
