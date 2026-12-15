import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type MouseEvent, type RefObject } from 'react'
import { useLocation, useMatches, useNavigate, useNavigationType } from 'react-router'
import { getContact, getShopCategories } from '@/api'
import { serverStatus } from '@/api/http'
import { CONTACT, waUrl } from '@/lib/contact'
import type { StoreContact } from '@/types'

export type Section = 'home' | 'shop' | 'subscribe' | 'search' | 'learn' | 'about' | 'wholesale' | 'events' | 'account' | 'support'

export interface NavHandle {
  section?: Section
  title?: string
  deep?: {
    label: string
    parent: string
    action?: 'cart' | 'share'
    hideTabs?: boolean
  }
}

export function useNav(): NavHandle {
  const matches = useMatches()
  return (matches.findLast((m) => m.handle)?.handle as NavHandle | undefined) ?? {}
}

export function useBack(parent: string) {
  const navigate = useNavigate()
  const { key } = useLocation()
  return useCallback(() => (key === 'default' ? navigate(parent) : navigate(-1)), [key, navigate, parent])
}

export function useScrollCatchUp() {
  const { key } = useLocation()
  const type = useNavigationType()
  const saved = useRef(new Map<string, number>())
  const current = useRef(key)
  const target = useRef<number>(undefined)
  useLayoutEffect(() => {
    current.current = key
    target.current = type === 'POP' ? saved.current.get(key) : undefined
  }, [key, type])

  useEffect(() => {
    const save = () => saved.current.set(current.current, scrollY)
    addEventListener('scroll', save, { passive: true })
    return () => removeEventListener('scroll', save)
  }, [])

  useEffect(() => {
    const y = target.current
    if (!y) return
    const until = performance.now() + 1000
    let timer = 0
    const tick = () => {
      if (document.documentElement.scrollHeight - innerHeight >= y - 1) scrollTo(0, y)
      else if (performance.now() < until) timer = setTimeout(tick, 32)
    }
    const stop = () => clearTimeout(timer)
    addEventListener('wheel', stop, { once: true, passive: true })
    addEventListener('touchstart', stop, { once: true, passive: true })
    tick()
    return () => {
      stop()
      removeEventListener('wheel', stop)
      removeEventListener('touchstart', stop)
    }
  }, [key, type])
}

const SITE = 'Gustavo Coffee Roastery'

export function usePageFocus(main: RefObject<HTMLElement | null>) {
  const { pathname } = useLocation()
  const { title } = useNav()
  const shown = useRef<string>(undefined)

  useEffect(() => {
    const root = main.current
    if (!root) return
    const h1 = () => [...root.querySelectorAll('h1')].find((h) => h.getClientRects().length)
    const apply = (h?: HTMLElement) => {
      const n = title ?? h?.textContent?.trim()
      document.title = n ? `${n} | ${SITE}` : SITE
      const active = document.activeElement
      const moveFocus = shown.current !== undefined && shown.current !== pathname && (active === root || !root.contains(active))
      shown.current = pathname
      if (!moveFocus) return
      const target = h ?? root
      target.setAttribute('tabindex', '-1')
      target.focus({ preventScroll: true })
    }

    const found = h1()
    if (found) return apply(found)
    if (title !== undefined) document.title = title ? `${title} | ${SITE}` : SITE
    const done = (h?: HTMLElement) => {
      observer.disconnect()
      clearTimeout(timer)
      apply(h)
    }
    const observer = new MutationObserver(() => {
      const h = h1()
      if (h) done(h)
    })
    const timer = setTimeout(done, 3000)
    observer.observe(root, { childList: true, subtree: true })
    return () => {
      observer.disconnect()
      clearTimeout(timer)
    }
  }, [pathname, title, main])
}

export function useSheetHistory(open: boolean, setOpen: (open: boolean) => void) {
  const navigate = useNavigate()
  const pushed = useRef(false)
  const leaving = useRef(false)
  const opener = useRef<HTMLElement | null>(null)
  const setter = useRef(setOpen)
  useEffect(() => {
    setter.current = setOpen
  })

  useEffect(() => {
    if (!open) return
    history.pushState({ ...history.state, sheet: true }, '')
    pushed.current = true
    const onPop = () => {
      pushed.current = false
      setter.current(false)
    }
    addEventListener('popstate', onPop)
    return () => removeEventListener('popstate', onPop)
  }, [open])

  const close = (then?: () => void) => {
    if (pushed.current && history.state?.sheet) {
      if (then) addEventListener('popstate', () => setTimeout(then), { once: true })
      history.back()
    } else {
      setOpen(false)
      then?.()
    }
  }
  const onOpenChange = (next: boolean) => (next ? setOpen(true) : close())

  const onClickCapture = (e: MouseEvent) => {
    const a = (e.target as HTMLElement).closest('a')
    if (!a || a.target || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const url = new URL(a.href)
    if (url.origin !== location.origin) return
    e.preventDefault()
    e.stopPropagation()
    const replace = pushed.current && history.state?.sheet
    pushed.current = false
    leaving.current = true
    setOpen(false)
    navigate(url.pathname + url.search + url.hash, { replace })
  }

  const onOpenAutoFocus = () => {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
  }
  const onCloseAutoFocus = (e: Event) => {
    const back = opener.current
    opener.current = null
    if (leaving.current) {
      leaving.current = false
      e.preventDefault()
    } else if (back?.isConnected && back !== document.body) {
      e.preventDefault()
      back.focus({ preventScroll: true })
    }
  }

  return { onOpenChange, onClickCapture, onOpenAutoFocus, onCloseAutoFocus, close }
}

export const useServerDown = () => useSyncExternalStore(serverStatus.subscribe, serverStatus.isDown)

export function useShopCategoryLinks() {
  const [links, setLinks] = useState<{ to: string; label: string }[]>([])
  useEffect(() => {
    getShopCategories().then((cs) => setLinks(cs.map((c) => ({ to: `/shop?category=${c.slug}`, label: c.label }))))
  }, [])
  return links
}

let contact: StoreContact | undefined

export function useContact() {
  const [c, setC] = useState(() => contact ?? CONTACT)
  useEffect(() => {
    if (!contact) getContact().then((next) => setC((contact = next)))
  }, [])
  return { ...c, wa: waUrl(c.whatsapp) }
}
