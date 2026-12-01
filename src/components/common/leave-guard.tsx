import { useBeforeUnload, useBlocker } from 'react-router'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'

export function LeaveGuard({ when, what, text }: { when: boolean; what?: string; text?: string }) {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => when && currentLocation.pathname !== nextLocation.pathname && !nextLocation.state?.skipGuard,
  )
  useBeforeUnload((e) => {
    if (when) e.preventDefault()
  })

  return (
    <Dialog open={blocker.state === 'blocked'} onOpenChange={(open) => !open && blocker.reset?.()}>
      <DialogContent showCloseButton={false} className="gap-5 bg-stone sm:max-w-[400px]">
        <div className="flex flex-col gap-2">
          <DialogTitle className="font-heading text-[22px] font-semibold">Leave this page?</DialogTitle>
          <DialogDescription className="text-[15px] leading-[1.55] text-ink-2">
            {text ?? `${what} isn’t sent yet. If you leave, what you typed is lost.`}
          </DialogDescription>
        </div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" className="h-12 border-ink px-5 text-[15px]" onClick={() => blocker.proceed?.()}>
            Leave
          </Button>
          <Button className="h-12 px-5 text-[15px]" onClick={() => blocker.reset?.()}>
            Keep editing
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
