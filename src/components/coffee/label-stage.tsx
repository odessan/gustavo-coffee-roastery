import { cn } from '@/lib/utils'

export function LabelStage({ src, alt, className = 'md:rounded-lg' }: { src: string; alt: string; className?: string }) {
  return (
    <img
      src={src}
      alt={alt}
      width={800}
      height={800}
      fetchPriority="high"
      style={{ viewTransitionName: 'coffee-label' }}
      className={cn('aspect-square w-full object-contain', className)}
    />
  )
}
