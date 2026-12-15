import { CoffeeBag } from '@/components/coffee/coffee-bag'
import { spillFor } from '@/lib/flavors'
import type { FlavorFamily } from '@/types'

export function LabelStage({
  src,
  alt,
  families,
  className = 'md:rounded-lg',
  closeUp,
}: {
  src: string
  alt: string
  families: FlavorFamily[]
  className?: string
  closeUp?: boolean
}) {
  return (
    <div
      className={`stage relative grid aspect-square w-full grid-cols-1 place-items-center place-content-center overflow-hidden ${className}`}
      style={spillFor(families)}
    >
      <img
        src={src}
        alt={alt}
        width={512}
        height={512}
        loading={closeUp ? 'lazy' : undefined}
        fetchPriority={closeUp ? undefined : 'high'}
        style={closeUp ? undefined : { viewTransitionName: 'coffee-label' }}
        className="stage-label aspect-square w-[72%] max-w-[512px] -translate-y-[3%] object-contain"
      />
    </div>
  )
}

export function BagStage({ src, alt, families }: { src: string; alt: string; families: FlavorFamily[] }) {
  return (
    <div className="stage relative grid aspect-square w-full place-items-center overflow-hidden md:rounded-lg" style={spillFor(families)}>
      <CoffeeBag
        priority
        label={src}
        alt={alt}
        style={{ viewTransitionName: 'coffee-label' }}
        className="w-[55%] drop-shadow-[0_24px_22px_rgb(0_0_0/0.7)]"
      />
    </div>
  )
}
