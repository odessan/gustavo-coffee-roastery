import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { adjustStock, deleteAdminProduct, getAdminProducts, getStockHistory, saveAdminProduct, undoStock, type StockMove, type StockState } from '@/api/admin'
import type { AdminProduct, ProductStatus, StockEntry } from '@/types'

type Toast = { message: string; undo?: () => void }

interface ProductsState {
  products: AdminProduct[] | undefined
  history: StockEntry[] | undefined
  save: (product: AdminProduct, previousSlug?: string) => Promise<void>
  remove: (product: AdminProduct) => void
  setStatus: (product: AdminProduct, status: ProductStatus, message: string) => void
  adjust: (moves: StockMove[], reason: string, message: string) => Promise<void>
  reload: () => void
  notify: (message: string) => void
  toast: Toast | undefined
}

const ProductsContext = createContext<ProductsState | null>(null)

export function useAdminProducts() {
  const ctx = useContext(ProductsContext)
  if (!ctx) throw new Error('useAdminProducts needs <ProductsProvider>')
  return ctx
}

export function ProductsProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<AdminProduct[]>()
  const [history, setHistory] = useState<StockEntry[]>()
  const [toast, setToast] = useState<Toast>()

  const reload = useCallback(() => {
    Promise.all([getAdminProducts(), getStockHistory()]).then(([p, h]) => {
      setProducts(p)
      setHistory(h)
    })
  }, [])

  useEffect(reload, [reload])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(undefined), 8000)
    return () => clearTimeout(t)
  }, [toast])

  const value = useMemo<ProductsState>(() => {
    const undoWith = (run: () => Promise<AdminProduct[]>) => () => {
      run().then(setProducts)
      setToast(undefined)
    }
    const setStock = (s: StockState) => {
      setProducts(s.products)
      setHistory(s.history)
    }
    return {
      products,
      history,
      toast,
      reload,
      save: async (product, previousSlug) => setProducts(await saveAdminProduct(product, previousSlug)),
      remove: (product) =>
        deleteAdminProduct(product.slug).then((next) => {
          setProducts(next)
          setToast({ message: `${product.name} deleted`, undo: undoWith(() => saveAdminProduct(product)) })
        }),
      setStatus: (product, status, message) =>
        saveAdminProduct({ ...product, status }, product.slug).then((next) => {
          setProducts(next)
          setToast({ message, undo: undoWith(() => saveAdminProduct(product, product.slug)) })
        }),
      adjust: async (moves, reason, message) => {
        const next = await adjustStock(moves, reason)
        setStock(next)
        setToast({
          message,
          undo: () => {
            undoStock(next.ids).then(setStock)
            setToast(undefined)
          },
        })
      },
      notify: (message) => setToast({ message }),
    }
  }, [products, history, toast, reload])

  return <ProductsContext value={value}>{children}</ProductsContext>
}
