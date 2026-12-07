import { Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { toast } from 'sonner'
import { useCart } from '@/cart/cart-context'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { type Section, useContact, useNav, useSheetHistory, useShopCategoryLinks } from '@/lib/nav'


const SECTIONS: { id: Section; title: string; links: { to: string; label: string }[] }[] = [
  {
    id: 'shop',
    title: 'Shop',
    links: [
      { to: '/shop', label: 'All coffee' },
      { to: '/shop?category=new', label: 'New releases' },
      { to: '/subscribe', label: 'Subscriptions' },
      { to: '/subscribe/manage', label: 'Manage subscription' },
    ],
  },
  {
    id: 'learn',
    title: 'Learn',
    links: [
      { to: '/learn/brew/v60', label: 'Brewing guides' },
      { to: '/find', label: 'Find your coffee' },
      { to: '/journal', label: 'Journal' },
    ],
  },
  {
    id: 'about',
    title: 'About',
    links: [
      { to: '/about', label: 'Our story' },
      { to: '/expertise', label: 'Expertise' },
    ],
  },
  {
    id: 'wholesale',
    title: 'Wholesale',
    links: [{ to: '/wholesale', label: 'Wholesale coffee' }],
  },
  {
    id: 'support',
    title: 'Support',
    links: [
      { to: '/help/shipping', label: 'Shipping' },
      { to: '/help/returns', label: 'Returns' },
      { to: '/help/faq', label: 'FAQ' },
      { to: '/order/track', label: 'Track order' },
    ],
  },
]

const iconBtn = 'size-11'
const block =
  'flex h-12 flex-1 items-center justify-center gap-2 rounded-lg border border-ink font-medium [&_svg]:size-[18px] [&_svg]:stroke-[1.6]'

export function MobileMenu({ triggerClass }: { triggerClass: string }) {
  const contact = useContact()
  const [open, setOpen] = useState(false)
  const { count, setOpen: setCartOpen } = useCart()
  const { onOpenChange, onClickCapture, onOpenAutoFocus, onCloseAutoFocus, close } = useSheetHistory(open, setOpen)
  const { section } = useNav()
  const categories = useShopCategoryLinks()
  const sections = SECTIONS.map((s) =>
    s.id === 'shop'
      ? { ...s, links: [...s.links.slice(0, 2), ...categories, ...s.links.slice(2)] }
      : s.id === 'support'
        ? { ...s, links: [...s.links, { to: contact.wa, label: 'WhatsApp us' }] }
        : s,
  )
  const { pathname, search } = useLocation()
  const current = SECTIONS.some((s) => s.id === section) ? section : 'shop'

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className={`${iconBtn} md:hidden ${triggerClass}`} aria-label="Open menu">
          <Menu className="size-[22px]" strokeWidth={1.6} />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="left"
        showCloseButton={false}
        className="gap-0 bg-stone pt-[env(safe-area-inset-top)] text-base text-ink data-[side=left]:w-full data-[side=left]:sm:max-w-[420px]"
        onClickCapture={onClickCapture}
        onOpenAutoFocus={onOpenAutoFocus}
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <SheetDescription className="sr-only">Site sections, account and language.</SheetDescription>

        <div className="flex h-14 flex-none items-center justify-between border-b border-line px-1.5">
          <SheetClose asChild>
            <Button variant="ghost" size="icon" className={iconBtn} aria-label="Close menu">
              <X className="size-[22px]" strokeWidth={1.6} />
            </Button>
          </SheetClose>
          <Link to="/" aria-label="Gustavo Coffee Roastery home" className="flex h-11 items-center">
            <img src="/images/logo.webp" alt="Gustavo Coffee Roastery" className="logo h-[26px] w-auto" />
          </Link>
          <Button
            variant="ghost"
            size="icon"
            className={`relative ${iconBtn}`}
            aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`}
            onClick={() => close(() => setCartOpen(true))}
          >
            <ShoppingBag className="size-[22px]" strokeWidth={1.6} />
            {count > 0 && (
              <span className="absolute top-1.5 right-1 flex min-w-4 items-center justify-center rounded-full bg-cherry px-1 text-[11px] font-semibold text-stone">
                {count}
              </span>
            )}
          </Button>
        </div>

        <nav aria-label="Main menu" className="flex flex-1 flex-col overflow-y-auto px-6 pt-4">
          <Link
            to="/search"
            className="mb-5 flex h-12 flex-none items-center gap-2.5 rounded-lg border border-line-strong bg-paper px-3.5 text-[15px] text-ash"
          >
            <Search aria-hidden className="size-[18px]" strokeWidth={1.6} />
            Search coffee, guides, stories
          </Link>

          <Accordion type="single" collapsible defaultValue={current} className="border-b border-line">
            {sections.map((s) => (
              <AccordionItem key={s.id} value={s.id} className="border-t border-line not-last:border-b-0">
                <AccordionTrigger className="min-h-16 items-center rounded-none py-0 font-heading text-2xl font-semibold tracking-[-0.01em] hover:no-underline **:data-[slot=accordion-trigger-icon]:size-[22px] **:data-[slot=accordion-trigger-icon]:text-ink">
                  {s.title}
                </AccordionTrigger>
                <AccordionContent className="grid grid-cols-2 gap-x-3 pb-3.5 [&_a]:no-underline">
                  {s.links.map((l) =>
                    l.to.startsWith('http') ? (
                      <a key={l.label} href={l.to} target="_blank" rel="noopener" className="flex min-h-11 items-center text-base">
                        {l.label}
                      </a>
                    ) : (
                      <Link
                        key={l.label}
                        to={l.to}
                        aria-current={l.to === pathname + search ? 'page' : undefined}
                        className="flex min-h-11 items-center text-base aria-[current=page]:font-semibold aria-[current=page]:underline aria-[current=page]:underline-offset-4"
                      >
                        {l.label}
                      </Link>
                    ),
                  )}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>

          <div className="flex gap-2 py-5">
            <Link to="/account" className={block}>
              <User aria-hidden />
              Sign in
            </Link>
            <Link to="/account?tab=wishlist" className={block}>
              <Heart aria-hidden />
              Wishlist
            </Link>
          </div>
        </nav>

        <div className="flex flex-none items-center justify-between gap-3 border-t border-line px-6 pt-3.5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <a href={contact.wa} target="_blank" rel="noopener" className="flex min-h-11 items-center text-[13px] text-ink-2">
            WhatsApp {contact.whatsapp}
          </a>
          <div role="group" aria-label="Language" className="flex overflow-hidden rounded-full border border-line-strong">
            <button
              type="button"
              aria-pressed="false"
              onClick={() => toast('Bahasa Indonesia isn’t ready yet', { description: 'The site is in English for now.' })}
              className="h-11 min-w-11 text-xs text-ink-2"
            >
              ID
            </button>
            <button type="button" aria-pressed="true" className="h-11 min-w-11 bg-ink text-xs text-stone">
              EN
            </button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
