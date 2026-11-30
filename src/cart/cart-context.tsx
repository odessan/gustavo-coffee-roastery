import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { CartLine } from '@/types'

const KEY = 'gustavo-cart'

interface CartState {
  lines: CartLine[]
  count: number
  open: boolean
  setOpen: (open: boolean) => void
  add: (line: CartLine) => void
  setQty: (index: number, qty: number) => void
  remove: (index: number) => void
}

const CartContext = createContext<CartState | null>(null)

function load(): CartLine[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]') as CartLine[]
  } catch {
    return []
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(load)
  const [open, setOpen] = useState(false)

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
      if (i === -1) return [...prev, line]
      return prev.map((l, j) => (j === i ? { ...l, qty: l.qty + line.qty } : l))
    })

  const setQty = (index: number, qty: number) =>
    setLines((prev) => prev.map((l, i) => (i === index ? { ...l, qty: Math.max(1, qty) } : l)))

  const remove = (index: number) => setLines((prev) => prev.filter((_, i) => i !== index))

  const count = lines.reduce((n, l) => n + l.qty, 0)

  return (
    <CartContext.Provider value={{ lines, count, open, setOpen, add, setQty, remove }}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>')
  return ctx
}
