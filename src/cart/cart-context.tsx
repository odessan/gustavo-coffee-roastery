import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { getCoffees } from '@/api'
import { GRINDS, MAX_QTY } from '@/lib/options'
import type { CartLine } from '@/types'

const KEY = 'gustavo-cart'
const CLEARED = 'gustavo-cart-cleared-for'
export { MAX_QTY }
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
  add: (line: CartLine) => number
  setQty: (index: number, qty: number) => void
  remove: (index: number) => void
  restore: (index: number, line: CartLine) => void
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
      const sold = (l: CartLine) => !!coffees.find((c) => c.slug === l.slug)?.offers[l.size]
      setLines((prev) => (prev.every(sold) ? prev : prev.filter(sold)))
    })
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(lines))
    } catch {
    }
  }, [lines])

  const same = (a: CartLine, b: CartLine) => a.slug === b.slug && a.size === b.size && a.grind === b.grind

  const add = (line: CartLine) => {
    setLines((prev) => {
      const i = prev.findIndex((l) => same(l, line))
      if (i === -1) return [...prev, { ...line, qty: clamp(line.qty) }]
      return prev.map((l, j) => (j === i ? { ...l, qty: clamp(l.qty + line.qty) } : l))
    })
    return Math.max(0, Math.min(line.qty, MAX_QTY - (lines.find((l) => same(l, line))?.qty ?? 0)))
  }

  const setQty = (index: number, qty: number) => setLines((prev) => prev.map((l, i) => (i === index ? { ...l, qty: clamp(qty) } : l)))

  const remove = (index: number) => setLines((prev) => prev.filter((_, i) => i !== index))

  const restore = (index: number, line: CartLine) =>
    setLines((prev) => (prev.some((l) => same(l, line)) ? prev : [...prev.slice(0, index), line, ...prev.slice(index)]))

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
    <CartContext.Provider value={{ lines, count, open, setOpen, add, setQty, remove, restore, clearForOrder }}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>')
  return ctx
}
