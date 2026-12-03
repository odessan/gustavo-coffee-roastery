import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { getAdminOrders, markOrderPaid, updateOrderStatus } from '@/api/admin'
import { ApiError } from '@/api/http'
import { useAdminProducts } from '@/components/admin/products-provider'
import { cn } from '@/lib/utils'
import type { AdminOrder, AdminOrderStatus } from '@/types'

type Change = { id: string; status: AdminOrderStatus; tracking?: string }

interface OrdersState {
  orders: AdminOrder[] | undefined
  setStatus: (changes: Change[], message: string) => Promise<boolean>
  markPaid: (id: string) => Promise<boolean>
  ticks: Record<string, boolean>
  toggleTick: (key: string) => void
  setTicks: (keys: string[], value: boolean) => void
  tracking: Record<string, string>
  setTracking: (id: string, value: string) => void
  toast: { message: string; undo?: Change[] } | undefined
  undo: () => void
}

const OrdersContext = createContext<OrdersState | null>(null)

export function useAdminOrders() {
  const ctx = useContext(OrdersContext)
  if (!ctx) throw new Error('useAdminOrders needs <OrdersProvider>')
  return ctx
}

export function OrdersProvider({ children }: { children: ReactNode }) {
  const [orders, setOrders] = useState<AdminOrder[]>()
  const [ticks, setTickMap] = useState<Record<string, boolean>>({})
  const [tracking, setTrackingAll] = useState<Record<string, string>>({})
  const [toast, setToast] = useState<OrdersState['toast']>()
  const { reload } = useAdminProducts()
  const failed = useCallback(
    (lead: string) => (e: unknown) => setToast({ message: `${lead} ${e instanceof ApiError ? e.message : 'Try again.'}` }),
    [],
  )

  useEffect(() => {
    getAdminOrders().then(setOrders)
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(undefined), 8000)
    return () => clearTimeout(t)
  }, [toast])

  const setStatus = useCallback(
    (changes: Change[], message: string) => {
      const undo = changes.map((c) => {
        const o = orders!.find((x) => x.id === c.id)!
        return { id: o.id, status: o.status, tracking: o.tracking }
      })
      return updateOrderStatus(changes)
        .then((next) => {
          setOrders(next)
          setToast({ message, undo })
          reload()
          return true
        })
        .catch((e) => {
          failed('Status not changed.')(e)
          return false
        })
    },
    [orders, reload, failed],
  )

  const markPaid = useCallback(
    (id: string) =>
      markOrderPaid(id)
        .then((next) => {
          setOrders(next)
          setToast({ message: `${id} marked paid` })
          reload()
          return true
        })
        .catch((e) => {
          failed('Not marked paid.')(e)
          return false
        }),
    [reload, failed],
  )

  const value = useMemo<OrdersState>(
    () => ({
      orders,
      setStatus,
      markPaid,
      ticks,
      toggleTick: (key) => setTickMap((t) => ({ ...t, [key]: !t[key] })),
      setTicks: (keys, v) => setTickMap((t) => ({ ...t, ...Object.fromEntries(keys.map((k) => [k, v])) })),
      tracking,
      setTracking: (id, v) => setTrackingAll((t) => ({ ...t, [id]: v })),
      toast,
      undo: () => {
        if (!toast?.undo) return
        updateOrderStatus(toast.undo)
          .then((next) => {
            setOrders(next)
            reload()
          })
          .catch(failed('Undo not saved.'))
        setToast(undefined)
      },
    }),
    [orders, setStatus, markPaid, ticks, tracking, toast, reload, failed],
  )

  return <OrdersContext value={value}>{children}</OrdersContext>
}

export function UndoToast({ toast }: { toast?: { message: string; undo?: () => void } }) {
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-4 bottom-[calc(96px+env(safe-area-inset-bottom))] z-40 flex justify-center md:bottom-8 [:root:has([data-save-bar])_&]:bottom-[calc(140px+env(safe-area-inset-bottom))] md:[:root:has([data-save-bar])_&]:bottom-28 [:root:has([data-save-bar=tabs])_&]:bottom-[calc(160px+env(safe-area-inset-bottom))]!"
    >
      {toast && (
        <div
          className={cn(
            'bg-roast pointer-events-auto flex min-h-14 min-w-0 items-center gap-4 rounded-[4px] py-1.5 pl-4 text-sm elevation-float max-md:w-full max-md:justify-between',
            toast.undo ? 'pr-1.5' : 'pr-5',
          )}
        >
          <span>{toast.message}</span>
          {toast.undo && (
            <button type="button" onClick={toast.undo} className="min-h-11 shrink-0 rounded-[4px] bg-ink px-4 font-semibold text-stone">
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  )
}
