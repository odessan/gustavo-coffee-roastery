import { useRef, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'

export function SheetGrabber({ onClose, off, children }: { onClose: () => void; off?: boolean; children: ReactNode }) {
  const dragged = useRef(false)

  const down = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button) return
    const sheet = e.currentTarget.closest<HTMLElement>('[data-slot=sheet-content]')
    if (!sheet) return
    const y0 = e.clientY
    const t0 = e.timeStamp
    let dy = 0
    dragged.current = false

    const move = (ev: PointerEvent) => {
      dy = Math.max(0, ev.clientY - y0)
      if (!dragged.current && dy > 6) {
        dragged.current = true
        sheet.style.transition = 'none'
      }
      if (dragged.current) sheet.style.transform = `translateY(${dy}px)`
    }
    const up = (ev: PointerEvent) => {
      removeEventListener('pointermove', move)
      removeEventListener('pointerup', up)
      removeEventListener('pointercancel', up)
      if (!dragged.current) return
      const flick = dy / Math.max(1, ev.timeStamp - t0) > 0.6
      sheet.style.transition = 'transform 200ms ease-out'
      if (dy > 96 || flick) onClose()
      else sheet.style.transform = ''
    }
    addEventListener('pointermove', move)
    addEventListener('pointerup', up)
    addEventListener('pointercancel', up)
  }

  if (off) return children

  return (
    <div
      onPointerDown={down}
      onClickCapture={(e) => {
        if (dragged.current) e.stopPropagation()
        dragged.current = false
      }}
      className="flex-none touch-none select-none"
    >
      <div className="flex justify-center pt-2 pb-1" aria-hidden>
        <span className="h-1 w-10 rounded-full bg-line-strong" />
      </div>
      {children}
    </div>
  )
}
