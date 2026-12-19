import { ArrowLeft, Heart, Home, Repeat, Search, Share, ShoppingBag, User, type LucideIcon } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Link, NavLink, Outlet, ScrollRestoration, useLocation, useNavigate, useNavigation } from 'react-router'
import { toast } from 'sonner'
import { useCart } from '@/cart/cart-context'
import { CartDrawer } from '@/components/layout/cart-drawer'
import { MobileMenu } from '@/components/layout/mobile-menu'
import { Button } from '@/components/ui/button'
import { useBack, useContact, useNav, usePageFocus, useScrollCatchUp, useServerDown, useShopCategoryLinks, type Section } from '@/lib/nav'

const NAV: { to: string; label: string; section: Section }[] = [
  { to: '/shop', label: 'Shop', section: 'shop' },
  { to: '/about', label: 'About', section: 'about' },
  { to: '/events', label: 'Events', section: 'events' },
  { to: '/subscribe', label: 'Subscribe', section: 'subscribe' },
  { to: '/wholesale', label: 'Wholesale', section: 'wholesale' },
]

const EVENTS = { to: '/events', label: 'Events' }

const TABS: { to: string; label: string; icon: LucideIcon; section: Section }[] = [
  { to: '/', label: 'Home', icon: Home, section: 'home' },
  { to: '/shop', label: 'Shop', icon: ShoppingBag, section: 'shop' },
  { to: '/search', label: 'Search', icon: Search, section: 'search' },
  { to: '/subscribe', label: 'Subscribe', icon: Repeat, section: 'subscribe' },
  { to: '/account', label: 'Account', icon: User, section: 'account' },
]

async function share() {
  const url = location.href
  if (navigator.share) {
    await navigator.share({ title: document.querySelector('h1')?.textContent ?? document.title, url }).catch(() => {})
  } else {
    await navigator.clipboard.writeText(url)
    toast('Link copied')
  }
}

const FOOTER = [
  {
    title: 'Shop',
    links: [
      { to: '/shop', label: 'All coffee' },
      { to: '/find', label: 'Find your coffee' },
      { to: '/subscribe', label: 'Subscribe' },
    ],
  },
  {
    title: 'Gustavo',
    links: [
      { to: '/about', label: 'Our story' },
      { to: '/expertise', label: 'Expertise' },
      { to: '/wholesale', label: 'Wholesale' },
    ],
  },
  {
    title: 'Help',
    links: [
      { to: '/help/shipping', label: 'Shipping' },
      { to: '/help/returns', label: 'Returns' },
      { to: '/order/track', label: 'Track order' },
      { to: '/help/faq', label: 'FAQ' },
    ],
  },
]

const SCROLL_KEY = 'gustavo-scroll'

if ((performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type === 'navigate') {
  try {
    const saved = JSON.parse(sessionStorage.getItem(SCROLL_KEY) ?? '{}')
    delete saved[location.pathname]
    sessionStorage.setItem(SCROLL_KEY, JSON.stringify(saved))
  } catch {
  }
}

function PageProgress() {
  if (useNavigation().state !== 'loading') return null
  return <div role="progressbar" aria-label="Loading page" className="page-progress fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-cherry" />
}

export function SiteLayout() {
  const contact = useContact()
  const { count, setOpen } = useCart()
  const { pathname } = useLocation()
  const { section, deep } = useNav()
  const back = useBack(deep?.parent ?? '/')
  useScrollCatchUp()
  const categories = useShopCategoryLinks()
  const serverDown = useServerDown()
  const nav = contact.hasEvents ? NAV : NAV.filter((n) => n.section !== 'events')
  const footer = FOOTER.map((g, i) =>
    i === 0 ? { ...g, links: [g.links[0], ...categories, ...g.links.slice(1)] } : g.title === 'Gustavo' && contact.hasEvents ? { ...g, links: [...g.links, EVENTS] } : g,
  )
  const main = useRef<HTMLElement>(null)
  usePageFocus(main)
  const overHero = pathname === '/' || pathname === '/wholesale'
  const heroBtn = overHero ? 'text-ink hover:bg-ink/15 hover:text-ink' : ''
  const iconLink = `flex size-11 items-center justify-center rounded-lg transition-colors duration-160 ease-out ${
    overHero ? 'hover:bg-ink/15' : 'hover:bg-sand'
  }`
  const navigate = useNavigate()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        navigate('/search')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigate])

  return (
    <div className="flex min-h-(--screen-h) flex-col">
      <PageProgress />
      <ScrollRestoration storageKey={SCROLL_KEY} getKey={(l) => (l.key === 'default' ? l.pathname : l.key)} />
      <a
        href="#main"
        onClick={(e) => {
          e.preventDefault()
          main.current?.focus()
        }}
        className="sr-only z-50 focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:flex focus:h-12 focus:items-center focus:rounded-lg focus:bg-primary focus:px-5 focus:text-[15px] focus:font-medium focus:text-primary-foreground"
      >
        Skip to content
      </a>
      {serverDown ? (
        <div role="alert" className="flex flex-wrap items-center justify-center gap-x-4 bg-destructive px-4 py-1.5 text-center text-sm text-stone">
          <span>We can’t load our coffees right now. Check your connection, then try again.</span>
          <button type="button" onClick={() => location.reload()} className="min-h-11 font-semibold underline underline-offset-3">
            Try again
          </button>
        </div>
      ) : (
        <p className="label border-b bg-deep py-2.5 text-center text-ink-2">Roasting &amp; shipping {contact.days}</p>
      )}

      <div className="relative flex flex-1 flex-col">
        <header
          className={
            overHero
              ? 'absolute inset-x-0 top-0 z-40 text-ink'
              : 'sticky top-0 z-40 border-b bg-stone/95 backdrop-blur'
          }
        >
          <div className="mx-auto flex h-14 max-w-[1360px] items-center justify-between px-1.5 md:h-[76px] md:px-14">
            {deep ? (
              <Button variant="ghost" size="icon" className="size-11 md:hidden" aria-label="Back" onClick={back}>
                <ArrowLeft className="size-[22px]" strokeWidth={1.6} />
              </Button>
            ) : (
              <MobileMenu triggerClass={heroBtn} />
            )}

            <NavLink
              to="/"
              aria-label="Gustavo Coffee Roastery home"
              className={`flex h-11 items-center ${deep ? 'max-md:hidden' : ''}`}
            >
              <img
                src="/images/logo.webp"
                alt="Gustavo Coffee Roastery"
                className="logo h-[26px] w-auto md:h-8"
              />
            </NavLink>
            {deep && <span className="label text-ink md:hidden">{deep.label}</span>}

            <nav aria-label="Primary" className="hidden gap-5 md:flex lg:gap-7">
              {nav.map((n) => (
                <Link
                  key={n.to}
                  to={n.to}
                  aria-current={n.section === section ? (pathname === n.to ? 'page' : 'true') : undefined}
                  data-active={n.section === section || undefined}
                  className="border-b-[1.5px] border-transparent py-2.5 text-[15px] font-medium hover:border-current data-active:border-current"
                >
                  {n.label}
                </Link>
              ))}
            </nav>

            <div className="flex items-center gap-0.5 md:gap-1.5">
              <Link
                to="/search"
                className={`hidden h-10 w-[220px] items-center gap-2 rounded-full border px-3 text-sm lg:flex ${
                  overHero
                    ? 'border-ink/50 bg-ink/10 hover:bg-ink/20'
                    : 'border-line-strong bg-paper text-ash hover:border-ink'
                }`}
              >
                <Search aria-hidden className="size-4" strokeWidth={1.6} />
                Search
                <kbd className={`label ml-auto ${overHero ? 'text-ink/75' : ''}`}>⌘K</kbd>
              </Link>
              <Link to="/search" aria-label="Search" className={`${iconLink} hidden md:flex lg:hidden`}>
                <Search className="size-[22px]" strokeWidth={1.6} />
              </Link>
              <Link to="/account?tab=wishlist" aria-label="Wishlist" className={`${iconLink} hidden md:flex`}>
                <Heart className="size-[22px]" strokeWidth={1.6} />
              </Link>
              <Link
                to="/account"
                aria-label="Account"
                aria-current={section === 'account' ? 'page' : undefined}
                className={`${iconLink} hidden md:flex`}
              >
                <User className="size-[22px]" strokeWidth={1.6} />
              </Link>
              {deep?.action === 'share' && (
                <Button variant="ghost" size="icon" className="size-11 md:hidden" aria-label="Share" onClick={share}>
                  <Share className="size-[22px]" strokeWidth={1.6} />
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon"
                className={`relative size-11 ${heroBtn} ${deep?.action === 'share' ? 'max-md:hidden' : ''}`}
                aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`}
                onClick={() => setOpen(true)}
              >
                <ShoppingBag className="size-[22px]" strokeWidth={1.6} />
                {count > 0 && (
                  <span className="absolute top-1.5 right-1 flex min-w-4 items-center justify-center rounded-full bg-cherry px-1 text-[11px] font-semibold text-stone">
                    {count}
                  </span>
                )}
              </Button>
            </div>
          </div>
        </header>

        <main id="main" ref={main} tabIndex={-1} className="flex-1">
          <div key={pathname} className="page-in">
            <Outlet />
          </div>
        </main>

        <footer className="rule-lit bg-deep text-[15px] text-ink/80">
          <div className="mx-auto grid max-w-[1360px] grid-cols-2 gap-x-4 gap-y-7 px-6 pt-18 pb-10 md:grid-cols-3 md:gap-9 md:px-14 md:pt-16 lg:grid-cols-5">
            <div className="col-span-2 flex flex-col gap-4 border-b border-ink/15 pb-7 md:col-span-3 md:max-w-[360px] md:border-0 md:pb-0 lg:col-span-2">
              <img
                src="/images/logo.webp"
                alt="Gustavo Coffee Roastery"
                className="logo h-[26px] w-auto self-start md:h-[30px]"
              />
              <p className="leading-[1.6]">
                {contact.email}
                <br />
                WhatsApp {contact.whatsapp}
                <br />
                {contact.days}
              </p>
            </div>
            {footer.map((group) => (
              <nav key={group.title} aria-label={group.title} className="flex flex-col gap-1 md:gap-3">
                <span className="label text-ink/55">{group.title}</span>
                {group.links.map((l) => (
                  <Link key={l.label} to={l.to} className="flex min-h-11 items-center text-ink/90 hover:text-ink md:pointer-fine:min-h-0">
                    {l.label}
                  </Link>
                ))}
              </nav>
            ))}
          </div>
          <div className="mx-auto flex max-w-[1360px] flex-wrap justify-between gap-3 border-t border-ink/15 px-6 pt-5 pb-8 md:px-14">
            <span className="label text-ink/55">© Gustavo Coffee Roastery</span>
          </div>
        </footer>
      </div>

      {!deep?.hideTabs && (
        <nav
          aria-label="Primary"
          className="sticky bottom-0 z-40 flex border-t bg-stone/95 px-1 pt-1 pb-[max(0.875rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden"
        >
          {TABS.map(({ to, label, icon: Icon, section: s }) => (
            <Link
              key={to}
              to={to}
              aria-current={s === section ? (pathname === to ? 'page' : 'true') : undefined}
              data-active={s === section || undefined}
              className="flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-ash data-active:text-ink"
            >
              <Icon className="size-[22px]" strokeWidth={1.6} />
              {label}
            </Link>
          ))}
        </nav>
      )}

      <CartDrawer />
    </div>
  )
}
