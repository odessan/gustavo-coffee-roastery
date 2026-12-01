import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { getCoffees } from '@/api'
import { GRINDS } from '@/lib/options'
import type { CartLine } from '@/types'

const KEY = 'gustavo-cart'
const CLEARED = 'gustavo-cart-cleared-for'
export const MAX_QTY = 10
const SIZES: unknown[] = ['100g', '200g', '500g', '1kg']
const GRIND_IDS: unknown[] = ['whole-bean', ...GRINDS.map((g) => g.id)]

const clamp = (qty: number) => Math.min(MAX_QTY, Math.max(1, qty))

const isLine = (l: Partial<CartLine> | null) =>
  typeof l?.slug === 'string' && SIZES.includes(l.size) && GRIND_IDS.includes(l.grind) && Number.isInteger(l.qty) && l.qty! >= 1

interface CartState {
  lines: CartLine[]
  count: number
  open: boolean
  setOpen: (open: boolean) => void
  add: (line: CartLine) => void
  setQty: (index: number, qty: number) => void
  remove: (index: number) => void
  clearForOrder: (orderId: string) => void
}

const CartContext = createContext<CartState | null>(null)

function load(): CartLine[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(saved) ? saved.filter(isLine).map((l: CartLine) => ({ ...l, qty: clamp(l.qty) })) : []
  } catch {
    return []
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(load)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    getCoffees().then((coffees) => {
      const known = new Set(coffees.map((c) => c.slug))
      setLines((prev) => (prev.every((l) => known.has(l.slug)) ? prev : prev.filter((l) => known.has(l.slug))))
    })
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(lines))
    } catch {
    }
  }, [lines])

  const add = (line: CartLine) =>
    setLines((prev) => {
      const i = prev.findIndex(
        (l) => l.slug === line.slug && l.size === line.size && l.grind === line.grind,
      )
      if (i === -1) return [...prev, { ...line, qty: clamp(line.qty) }]
      return prev.map((l, j) => (j === i ? { ...l, qty: clamp(l.qty + line.qty) } : l))
    })

  const setQty = (index: number, qty: number) => setLines((prev) => prev.map((l, i) => (i === index ? { ...l, qty: clamp(qty) } : l)))

  const remove = (index: number) => setLines((prev) => prev.filter((_, i) => i !== index))

  const clearForOrder = (orderId: string) => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(CLEARED) ?? '[]')
      const done = Array.isArray(saved) ? saved.filter((id) => typeof id === 'string') : []
      if (done.includes(orderId)) return
      localStorage.setItem(CLEARED, JSON.stringify([...done, orderId].slice(-20)))
    } catch {
      return
    }
    setLines([])
  }

  const count = lines.reduce((n, l) => n + l.qty, 0)

  return (
    <CartContext.Provider value={{ lines, count, open, setOpen, add, setQty, remove, clearForOrder }}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>')
  return ctx
}
