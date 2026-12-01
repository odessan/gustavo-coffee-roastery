import type { ReactNode, RefObject } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { btnDanger, btnGhost } from '@/lib/admin'

export function ConfirmDialog({
  open,
  title,
  body,
  cancel = 'Cancel',
  ok,
  okClass = btnDanger,
  onOk,
  onClose,
  returnFocus,
  children,
}: {
  open: boolean
  title: string
  body: string
  cancel?: string
  ok: string
  okClass?: string
  onOk: () => void
  onClose: () => void
  returnFocus?: RefObject<HTMLElement | null>
  children?: ReactNode
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        role="alertdialog"
        showCloseButton={false}
        onCloseAutoFocus={(e) => {
          if (!returnFocus?.current?.isConnected) return
          e.preventDefault()
          returnFocus.current.focus()
        }} className="admin gap-4 rounded-[4px] bg-paper p-7 text-ink sm:max-w-[480px]">
        <DialogTitle className="font-heading text-[26px] leading-[1.15] font-semibold tracking-tight">{title}</DialogTitle>
        <DialogDescription className="text-[15px] leading-normal text-ink-2">{body}</DialogDescription>
        <div className="flex flex-wrap justify-end gap-2.5 pt-2 max-sm:flex-col-reverse max-sm:[&>*]:min-h-12">
          <button type="button" onClick={onClose} className={btnGhost}>
            {cancel}
          </button>
          {children}
          <button type="button" onClick={onOk} className={okClass}>
            {ok}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
