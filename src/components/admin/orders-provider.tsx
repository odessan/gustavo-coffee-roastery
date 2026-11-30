import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { getAdminOrders, updateOrderStatus } from '@/api/admin'
import type { AdminOrder, AdminOrderStatus } from '@/types'

type Change = { id: string; status: AdminOrderStatus; tracking?: string }

interface OrdersState {
  orders: AdminOrder[] | undefined
  setStatus: (changes: Change[], message: string) => void
  ticks: Record<string, boolean>
  toggleTick: (key: string) => void
  setTicks: (keys: string[], value: boolean) => void
  tracking: Record<string, string>
  setTracking: (id: string, value: string) => void
  toast: { message: string; undo: Change[] } | undefined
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
      const undo = changes.map((c) => ({ id: c.id, status: orders!.find((o) => o.id === c.id)!.status }))
      updateOrderStatus(changes).then((next) => {
        setOrders(next)
        setToast({ message, undo })
      })
    },
    [orders],
  )

  const value = useMemo<OrdersState>(
    () => ({
      orders,
      setStatus,
      ticks,
      toggleTick: (key) => setTickMap((t) => ({ ...t, [key]: !t[key] })),
      setTicks: (keys, v) => setTickMap((t) => ({ ...t, ...Object.fromEntries(keys.map((k) => [k, v])) })),
      tracking,
      setTracking: (id, v) => setTrackingAll((t) => ({ ...t, [id]: v })),
      toast,
      undo: () => {
        if (!toast) return
        updateOrderStatus(toast.undo).then(setOrders)
        setToast(undefined)
      },
    }),
    [orders, setStatus, ticks, tracking, toast],
  )

  return <OrdersContext value={value}>{children}</OrdersContext>
}

export function UndoToast() {
  const { toast, undo } = useAdminOrders()
  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-[calc(96px+env(safe-area-inset-bottom))] z-40 flex justify-center md:bottom-8">
      {toast && (
        <div className="bg-roast pointer-events-auto flex min-w-0 items-center gap-4 rounded-[4px] py-1.5 pr-1.5 pl-4 text-sm shadow-[0_16px_40px_rgb(23_21_18/0.3)] max-md:w-full max-md:justify-between">
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={undo}
            className="min-h-11 shrink-0 rounded-[4px] bg-ink px-4 font-semibold text-stone"
          >
            Undo
          </button>
        </div>
      )}
    </div>
  )
}
