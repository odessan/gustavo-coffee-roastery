import { useEffect, useState } from 'react'
import { redirect, useSearchParams, type LoaderFunctionArgs } from 'react-router'
import { getAdminSession } from '@/api/admin'

export const SHOP_URL = import.meta.env.VITE_SHOP_URL ?? (import.meta.env.DEV ? 'http://localhost:5173' : 'https://gustavocoffeeroastery.com')

export function sameSitePath(next: string | null) {
  if (!next) return '/'
  const url = new URL(next, location.origin)
  return url.origin === location.origin ? url.pathname + url.search + url.hash : '/'
}

export async function adminLoader({ request }: LoaderFunctionArgs) {
  const session = await getAdminSession()
  if (session) return session
  const { pathname, search } = new URL(request.url)
  throw redirect(`/sign-in?next=${encodeURIComponent(pathname + search)}`)
}

export function useAdminTitle(title: string) {
  useEffect(() => {
    document.title = `${title} | Admin | Gustavo Coffee Roastery`
  }, [title])
}

export function useUrlFilters() {
  const [params, setParams] = useSearchParams()
  const set = (key: string, value: string, fallback: string) => {
    const next = new URLSearchParams(params)
    if (value === fallback) next.delete(key)
    else next.set(key, value)
    setParams(next, { replace: true, preventScrollReset: true })
  }
  return { params, set, clear: () => setParams({}, { replace: true, preventScrollReset: true }) }
}

export function useLast<T>(value: T | undefined) {
  const [last, setLast] = useState(value)
  if (value !== undefined && value !== last) setLast(value)
  return value ?? last
}
