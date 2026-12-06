import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { adjustStock, deleteAdminProduct, getAdminProducts, getCategories, getStockHistory, saveAdminProduct, saveCategories, undoStock, type StockMove, type StockState } from '@/api/admin'
import { ApiError } from '@/api/http'
import type { AdminCategory, AdminProduct, ProductStatus, StockEntry } from '@/types'

type Toast = { message: string; undo?: () => void }

interface ProductsState {
  products: AdminProduct[] | undefined
  history: StockEntry[] | undefined
  categories: AdminCategory[] | undefined
  saveCategories: (categories: AdminCategory[]) => Promise<AdminCategory[]>
  save: (product: AdminProduct, previousSlug?: string) => Promise<void>
  remove: (product: AdminProduct) => void
  setStatus: (product: AdminProduct, status: ProductStatus, message: string) => void
  adjust: (moves: StockMove[], reason: string, message: string) => Promise<void>
  reload: () => void
  loadError: string | undefined
  retry: () => void
  notify: (message: string, undo?: () => void) => void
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
  const [categories, setCategories] = useState<AdminCategory[]>()
  const [toast, setToast] = useState<Toast>()
  const [loadError, setLoadError] = useState<string>()

  const reload = useCallback(() => {
    Promise.all([getAdminProducts(), getStockHistory(), getCategories()])
      .then(([p, h, c]) => {
        setProducts(p)
        setHistory(h)
        setCategories(c)
      })
      .catch((e: unknown) => setLoadError(e instanceof ApiError ? e.message : 'Check the connection and try again.'))
  }, [])

  useEffect(reload, [reload])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(undefined), 8000)
    return () => clearTimeout(t)
  }, [toast])

  const value = useMemo<ProductsState>(() => {
    const failed = (lead: string) => (e: unknown) => setToast({ message: `${lead} ${e instanceof ApiError ? e.message : 'Try again.'}` })
    const undoWith = (run: () => Promise<AdminProduct[]>) => () => {
      run().then(setProducts).catch(failed('Undo not saved.'))
      setToast(undefined)
    }
    const setStock = (s: StockState) => {
      setProducts(s.products)
      setHistory(s.history)
    }
    return {
      products,
      history,
      categories,
      toast,
      reload,
      loadError,
      retry: () => {
        setLoadError(undefined)
        reload()
      },
      save: async (product, previousSlug) => setProducts(await saveAdminProduct(product, previousSlug)),
      remove: (product) => {
        const at = products?.findIndex((p) => p.slug === product.slug) ?? -1
        deleteAdminProduct(product.slug)
          .then((next) => {
            setProducts(next)
            setToast({ message: `${product.name} deleted`, undo: undoWith(() => saveAdminProduct(product, undefined, at < 0 ? Infinity : at)) })
          })
          .catch(failed(`${product.name} not deleted.`))
      },
      setStatus: (product, status, message) =>
        saveAdminProduct({ ...product, status }, product.slug).then((next) => {
          setProducts(next)
          setToast({
            message,
            undo: undoWith(async () => {
              const now = (await getAdminProducts()).find((p) => p.slug === product.slug)
              return now ? saveAdminProduct({ ...now, status: product.status }, product.slug) : getAdminProducts()
            }),
          })
        }).catch(failed(`${product.name} not changed.`)),
      adjust: async (moves, reason, message) => {
        const next = await adjustStock(moves, reason)
        setStock(next)
        setToast({
          message,
          undo: () => {
            undoStock(next.ids).then(setStock).catch(failed('Undo not saved.'))
            setToast(undefined)
          },
        })
      },
      saveCategories: async (list) => {
        const next = await saveCategories(list)
        setCategories(next)
        return next
      },
      notify: (message, undo) =>
        setToast({
          message,
          undo: undo && (() => {
            undo()
            setToast(undefined)
          }),
        }),
    }
  }, [products, history, categories, toast, reload, loadError])

  return <ProductsContext value={value}>{children}</ProductsContext>
}
