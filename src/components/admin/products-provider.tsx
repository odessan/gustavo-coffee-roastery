import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { deleteAdminProduct, getAdminProducts, saveAdminProduct } from '@/api/admin'
import type { AdminProduct, ProductStatus } from '@/types'

type Toast = { message: string; undo?: () => void }

interface ProductsState {
  products: AdminProduct[] | undefined
  save: (product: AdminProduct, previousSlug?: string) => Promise<void>
  remove: (product: AdminProduct) => void
  setStatus: (product: AdminProduct, status: ProductStatus, message: string) => void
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
  const [toast, setToast] = useState<Toast>()

  useEffect(() => {
    getAdminProducts().then(setProducts)
  }, [])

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
    return {
      products,
      toast,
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
      notify: (message) => setToast({ message }),
    }
  }, [products, toast])

  return <ProductsContext value={value}>{children}</ProductsContext>
}
