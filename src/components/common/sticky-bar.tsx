import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { cn } from '@/lib/utils'

export function StickyBar({ button, className, children }: { button: RefObject<HTMLElement | null>; className?: string; children: ReactNode }) {
  const end = useRef<HTMLDivElement>(null)
  const [buttonSeen, setButtonSeen] = useState(false)
  const [ended, setEnded] = useState(false)
  useEffect(() => {
    const watch = (el: HTMLElement | null, rootMargin: string, set: (seen: boolean) => void) => {
      if (!el) return
      const io = new IntersectionObserver((entries) => set(entries.at(-1)!.isIntersecting), { rootMargin })
      io.observe(el)
      return () => io.disconnect()
    }
    const stops = [watch(button.current, '-76px 0px 0px', setButtonSeen), watch(end.current, '99999px 0px 0px', setEnded)]
    return () => stops.forEach((stop) => stop?.())
  }, [button])
  const hidden = buttonSeen || ended

  return (
    <>
      <div className={cn('sticky bottom-0 z-30 h-0', className)}>
        <div
          inert={hidden}
          className={cn(
            'absolute inset-x-0 bottom-0 flex items-center gap-3 border-t bg-stone/95 px-6 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] backdrop-blur transition-[translate,opacity] duration-200 ease-out md:px-14',
            hidden && 'pointer-events-none translate-y-full opacity-0',
          )}
        >
          {children}
        </div>
      </div>
      <div ref={end} aria-hidden />
    </>
  )
}
