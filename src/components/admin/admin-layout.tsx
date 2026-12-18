import { useEffect, useRef, useState, type ComponentType, type KeyboardEvent } from 'react'
import {
  NavLink,
  Outlet,
  ScrollRestoration,
  useLoaderData,
  useLocation,
  useMatch,
  useMatches,
  useNavigate,
  useRevalidator,
} from 'react-router'
import {
  ArrowLeft,
  ArrowUpRight,
  Bean,
  CalendarDays,
  ChevronRight,
  ChevronsUpDown,
  Handshake,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ReceiptText,
  SlidersHorizontal,
  Star,
  Store,
  Tag,
  X,
} from 'lucide-react'
import { adminSignOut, onAdminSessionExpired } from '@/api/admin'
import { OrdersProvider, UndoToast, useAdminOrders } from '@/components/admin/orders-provider'
import { ProductsProvider, useAdminProducts } from '@/components/admin/products-provider'
import { Sheet, SheetClose, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { SHOP_URL } from '@/lib/admin-route'
import { useSheetHistory } from '@/lib/nav'
import { useMedia } from '@/lib/use-media'
import { cn } from '@/lib/utils'
import type { AdminSession } from '@/types'

export interface AdminHandle {
  title: string
  deep?: boolean
}

function useHandle() {
  return (useMatches().findLast((m) => m.handle)?.handle ?? {}) as Partial<AdminHandle>
}

function useSignOut() {
  const navigate = useNavigate()
  return async () => {
    await adminSignOut()
    navigate('/sign-in', { replace: true })
  }
}

export function NoIndex() {
  return <meta name="robots" content="noindex, nofollow" />
}

export function AdminLayout() {
  const session = useLoaderData() as AdminSession
  return (
    <ProductsProvider>
      <OrdersProvider>
        <Shell session={session} />
      </OrdersProvider>
    </ProductsProvider>
  )
}

function Shell({ session }: { session: AdminSession }) {
  const { deep } = useHandle()
  const [more, setMore] = useState(false)
  const orders = useAdminOrders()
  const { toast } = useAdminProducts()
  const { pathname } = useLocation()
  const morePage = MORE_PATHS.some((p) => pathname.startsWith(p))
  const wide = useMedia('(min-width: 768px)')
  const orderPanel = useMatch('/orders/:id') !== null && wide
  const { revalidate } = useRevalidator()
  useEffect(() => onAdminSessionExpired(() => void revalidate()), [revalidate])

  return (
    <div className="admin min-h-dvh bg-stone text-[15px] leading-normal text-ink md:flex md:flex-col sidebar:flex-row">
      <NoIndex />
      <ScrollRestoration />
      <Sidebar session={session} />
      {!deep && (
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-paper pr-3 pl-6 md:hidden">
          {morePage ? (
            <button type="button" aria-haspopup="dialog" onClick={() => setMore(true)} className="-ml-3 flex min-h-11 items-center gap-2 px-3 font-medium">
              <ArrowLeft className="size-5" />
              More
            </button>
          ) : (
            <NavLink to="/" end className="flex min-h-11 items-center">
              <img src="/images/logo.webp" alt="Gustavo Coffee Roastery, admin home" className="h-[34px] w-auto" />
            </NavLink>
          )}
          <button
            type="button"
            aria-label="Account and sign out"
            aria-haspopup="dialog"
            onClick={() => setMore(true)}
            className="flex size-11 items-center justify-center rounded-full"
          >
            <Initials className="size-8" />
          </button>
        </header>
      )}
      <main className={cn('min-w-0 flex-1', !deep && 'pb-[calc(96px+env(safe-area-inset-bottom))] md:pb-0')}>
        <Outlet />
      </main>
      {!deep && <TabBar moreOpen={more} onMore={() => setMore(true)} />}
      <MoreSheet open={more} setOpen={setMore} session={session} />
      {!orderPanel && <UndoToast toast={toast ?? (orders.toast && { message: orders.toast.message, undo: orders.toast.undo && orders.undo })} />}
    </div>
  )
}

function Initials({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn('bg-roast flex shrink-0 items-center justify-center rounded-full font-mono text-[11px]', className)}
    >
      GC
    </span>
  )
}

function useCounts() {
  const { orders } = useAdminOrders()
  const { products } = useAdminProducts()
  const { categories } = useAdminProducts()
  return { products: products?.length, categories: categories?.length, toPack: orders?.filter((o) => o.status === 'paid').length }
}

type Item = { to: string; label: string; icon: ComponentType<{ className?: string }>; end?: boolean }

const GROUPS: { label: string; items: Item[] }[] = [
  { label: 'Overview', items: [{ to: '/', label: 'Roast day', icon: LayoutDashboard, end: true }] },
  {
    label: 'Catalogue',
    items: [
      { to: '/products', label: 'Products', icon: Bean },
      { to: '/categories', label: 'Categories', icon: Tag },
      { to: '/inventory', label: 'Inventory', icon: Package },
    ],
  },
  {
    label: 'Sales',
    items: [
      { to: '/orders', label: 'Orders', icon: ReceiptText },
      { to: '/reviews', label: 'Reviews', icon: Star },
      { to: '/wholesale', label: 'Wholesale', icon: Handshake },
    ],
  },
  {
    label: 'Store',
    items: [
      { to: '/events', label: 'Events', icon: CalendarDays },
      { to: '/settings', label: 'Settings', icon: SlidersHorizontal },
    ],
  },
]

const navItem = ({ isActive }: { isActive: boolean }) =>
  cn(
    'flex min-h-11 items-center gap-3 rounded-[4px] px-3 font-medium text-ink-2 transition-colors duration-150 hover:bg-sand hover:text-ink',
    isActive && 'bg-sand font-semibold text-ink',
  )

function Sidebar({ session }: { session: AdminSession }) {
  const counts = useCounts()
  const counted: Record<string, number | undefined> = { Products: counts.products, Categories: counts.categories }
  return (
    <aside className="hidden flex-col gap-3 border-b bg-paper p-4 md:flex sidebar:sticky sidebar:top-0 sidebar:h-dvh sidebar:w-66 sidebar:shrink-0 sidebar:gap-9 sidebar:overflow-y-auto sidebar:border-r sidebar:border-b-0 sidebar:px-5 sidebar:pt-7 sidebar:pb-2">
      <div className="flex items-center justify-between gap-3 px-1">
        <NavLink to="/" end className="flex min-h-11 items-center">
          <img src="/images/logo.webp" alt="Gustavo Coffee Roastery, admin home" className="h-[38px] w-auto sidebar:h-[46px]" />
        </NavLink>
        <span className="label rounded-full border border-line-strong px-2.5 py-1 text-ink-2">Admin</span>
      </div>
      <nav aria-label="Admin" className="flex flex-wrap gap-0.5 sidebar:flex-col sidebar:flex-nowrap">
        {GROUPS.map((g, i) => (
          <div key={g.label} className="contents">
            <div className={cn('label hidden px-3 pb-2 sidebar:block', i > 0 && 'pt-5')}>{g.label}</div>
            {g.items.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className={navItem}>
                <Icon className="size-5" />
                {label}
                {counted[label] !== undefined && <span className="ml-auto font-mono text-xs text-ash">{counted[label]}</span>}
                {label === 'Orders' && !!counts.toPack && (
                  <span className="ml-auto rounded-full bg-ink px-2 py-px font-mono text-[11px] text-stone">{counts.toPack} to pack</span>
                )}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <div className="flex items-center gap-4 sidebar:mt-auto sidebar:flex-col sidebar:items-stretch sidebar:gap-4">
        <a
          href={SHOP_URL}
          target="_blank"
          rel="noopener"
          className="flex min-h-11 shrink-0 items-center gap-2 rounded-[4px] border px-3 text-sm font-medium text-ink hover:bg-sand"
        >
          View storefront<span className="sr-only"> (opens in a new tab)</span>
          <ArrowUpRight className="ml-auto size-4" />
        </a>
        <div className="contents sidebar:-mx-5 sidebar:block sidebar:border-t sidebar:px-3 sidebar:pt-2">
          <AccountMenu session={session} />
        </div>
      </div>
    </aside>
  )
}

function AccountMenu({ session }: { session: AdminSession }) {
  const ref = useRef<HTMLDetailsElement>(null)
  const signOut = useSignOut()

  useEffect(() => {
    const out = (e: PointerEvent) => {
      const d = ref.current
      if (d?.open && !d.contains(e.target as Node)) d.open = false
    }
    document.addEventListener('pointerdown', out)
    return () => document.removeEventListener('pointerdown', out)
  }, [])

  const onKeyDown = (e: KeyboardEvent) => {
    const d = ref.current
    if (e.key !== 'Escape' || !d?.open) return
    d.open = false
    d.querySelector('summary')?.focus()
  }

  return (
    <details ref={ref} onKeyDown={onKeyDown} className="group relative min-w-0 flex-1 sidebar:flex-none">
      <summary className="flex min-h-13 list-none items-center gap-3 rounded-[4px] py-1 pr-2 pl-1 transition-colors duration-150 group-open:bg-sand hover:bg-sand [&::-webkit-details-marker]:hidden">
        <Initials className="size-9 text-xs" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-sm font-semibold">Store admin</span>
          <span className="truncate text-[13px] text-ash">{session.email}</span>
        </span>
        <ChevronsUpDown className="size-4 shrink-0 text-ink-2" />
      </summary>
      <div className="absolute inset-x-0 top-[calc(100%+8px)] z-10 rounded-[4px] bg-paper p-1.5 elevation-menu sidebar:top-auto sidebar:bottom-[calc(100%+8px)]">
        <button type="button" onClick={signOut} className={cn(navItem({ isActive: false }), 'w-full')}>
          <LogOut className="size-5" />
          Sign out
        </button>
      </div>
    </details>
  )
}

const tab = ({ isActive }: { isActive: boolean }) =>
  cn(
    'relative flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium text-ink-2',
    isActive && 'font-semibold text-ink',
  )

function TabBar({ moreOpen, onMore }: { moreOpen: boolean; onMore: () => void }) {
  const { toPack } = useCounts()
  const { pathname } = useLocation()
  const moreActive = moreOpen || MORE_PATHS.some((p) => pathname.startsWith(p))
  return (
    <nav
      aria-label="Admin"
      className="fixed inset-x-0 bottom-0 z-30 flex border-t bg-paper px-2 pt-1.5 pb-[max(8px,env(safe-area-inset-bottom))] md:hidden"
    >
      <NavLink to="/" end className={tab}>
        <LayoutDashboard className="size-[22px]" />
        Home
      </NavLink>
      <NavLink to="/products" className={tab}>
        <Bean className="size-[22px]" />
        Products
      </NavLink>
      <NavLink to="/orders" className={tab}>
        <ReceiptText className="size-[22px]" />
        Orders
        {!!toPack && (
          <span className="absolute top-1 left-[calc(50%+6px)] rounded-full bg-cherry px-1.5 font-mono text-[11px] leading-[17px] text-paper">
            {toPack}
            <span className="sr-only"> to pack</span>
          </span>
        )}
      </NavLink>
      <NavLink to="/inventory" className={tab}>
        <Package className="size-[22px]" />
        Inventory
      </NavLink>
      <button type="button" aria-haspopup="dialog" aria-expanded={moreOpen} onClick={onMore} className={tab({ isActive: moreActive })}>
        <Menu className="size-[22px]" />
        More
      </button>
    </nav>
  )
}

const MORE_PATHS = ['/categories', '/reviews', '/wholesale', '/events', '/settings']

const moreLinks: Item[] = [
  { to: '/categories', label: 'Categories', icon: Tag },
  { to: '/reviews', label: 'Reviews', icon: Star },
  { to: '/wholesale', label: 'Wholesale', icon: Handshake },
  { to: '/events', label: 'Events', icon: CalendarDays },
  { to: '/settings', label: 'Settings', icon: SlidersHorizontal },
]

const moreRow = 'flex min-h-15 w-full items-center gap-3.5 border-t border-sand pr-2 pl-1 text-base font-medium text-ink'

function MoreSheet({ open, setOpen, session }: { open: boolean; setOpen: (o: boolean) => void; session: AdminSession }) {
  const sheet = useSheetHistory(open, setOpen)
  const signOut = useSignOut()
  return (
    <Sheet open={open} onOpenChange={sheet.onOpenChange}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        aria-describedby={undefined}
        onClickCapture={sheet.onClickCapture}
        onOpenAutoFocus={sheet.onOpenAutoFocus}
        onCloseAutoFocus={sheet.onCloseAutoFocus}
        className="admin gap-0 rounded-t-xl border-0 px-5 pt-2 pb-[max(16px,env(safe-area-inset-bottom))] text-[15px] elevation-sheet md:hidden"
      >
        <span aria-hidden="true" className="mx-auto mt-1 mb-2.5 h-1 w-10 rounded-full bg-line-strong" />
        <div className="flex items-center justify-between gap-3 pb-2">
          <SheetTitle className="text-2xl font-semibold tracking-tight">More</SheetTitle>
          <SheetClose className="flex size-11 items-center justify-center rounded-full" aria-label="Close">
            <X className="size-5" />
          </SheetClose>
        </div>
        <nav aria-label="More">
          {moreLinks.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={moreRow}>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-[4px] bg-stone">
                <Icon className="size-5" />
              </span>
              <span className="flex-1">{label}</span>
              <ChevronRight className="size-[18px] text-ash" />
            </NavLink>
          ))}
          <a href={SHOP_URL} target="_blank" rel="noopener" className={moreRow}>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-[4px] bg-stone">
              <Store className="size-5" />
            </span>
            <span className="flex-1">
              View storefront<span className="sr-only"> (opens in a new tab)</span>
            </span>
            <ArrowUpRight className="size-[18px] text-ash" />
          </a>
        </nav>
        <div className="mt-1 flex items-center gap-3 border-t border-sand px-1 pt-4 pb-1">
          <Initials className="size-10 text-xs" />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="font-semibold">Store admin</span>
            <span className="truncate text-[13px] text-ash">{session.email}</span>
          </span>
          <button
            type="button"
            onClick={() => sheet.close(signOut)}
            className="min-h-11 rounded-[4px] border border-line-strong bg-paper px-4 text-sm font-semibold"
          >
            Sign out
          </button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
