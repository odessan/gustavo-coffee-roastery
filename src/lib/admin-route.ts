import { useEffect } from 'react'
import { redirect, type LoaderFunctionArgs } from 'react-router'
import { getAdminSession } from '@/api/admin'

export async function adminLoader({ request }: LoaderFunctionArgs) {
  const session = await getAdminSession()
  if (session) return session
  const { pathname, search } = new URL(request.url)
  throw redirect(`/admin/sign-in?next=${encodeURIComponent(pathname + search)}`)
}

export function useAdminTitle(title: string) {
  useEffect(() => {
    document.title = `${title} · Admin · Gustavo Coffee Roastery`
  }, [title])
}
