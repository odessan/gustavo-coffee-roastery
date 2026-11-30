import { spillFor } from '@/lib/flavors'
import type { FlavorFamily } from '@/types'

export function LabelStage({
  src,
  alt,
  families,
  className = 'md:rounded-lg',
}: {
  src: string
  alt: string
  families: FlavorFamily[]
  className?: string
}) {
  return (
    <div
      className={`stage relative grid aspect-square w-full place-items-center overflow-hidden ${className}`}
      style={spillFor(families)}
    >
      <img
        src={src}
        alt={alt}
        width={512}
        height={512}
        fetchPriority="high"
        style={{ viewTransitionName: 'coffee-label' }}
        className="stage-label aspect-square w-[72%] max-w-[512px] -translate-y-[3%] object-contain"
      />
    </div>
  )
}
