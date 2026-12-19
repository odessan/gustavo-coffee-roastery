import { createBrowserRouter } from 'react-router'
import { RouteError } from '@/components/common/route-error'
import { SiteLayout } from '@/components/layout/site-layout'
import type { NavHandle } from '@/lib/nav'
import { PREVIEW } from '@/lib/preview'
import { HomePage } from '@/pages/home'

const nav = (h: NavHandle) => h
const page =
  <M extends Record<string, unknown>>(load: () => Promise<M>, name: keyof M) =>
  async () => ({ Component: (await load())[name] as React.ComponentType })

const MAIN_PAGES = [
  () => import('@/pages/shop'),
  () => import('@/pages/product'),
  () => import('@/pages/search'),
  () => import('@/pages/account'),
  () => import('@/pages/checkout'),
  () => import('@/pages/about'),
  () => import('@/pages/events'),
  () => import('@/pages/wholesale'),
  () => (PREVIEW ? import('@/pages/subscribe') : import('@/pages/subscribe-soon')),
  () => import('@/pages/find'),
]

async function preloadPages() {
  for (const load of MAIN_PAGES) await load().catch(() => undefined)
}

if (document.readyState === 'complete') setTimeout(preloadPages, 500)
else addEventListener('load', () => setTimeout(preloadPages, 500), { once: true })

const subscribing = <M extends Record<string, unknown>>(load: () => Promise<M>, name: keyof M) =>
  PREVIEW ? page(load, name) : page(() => import('@/pages/subscribe-soon'), 'SubscribeSoonPage')

export const router = createBrowserRouter([
  {
    path: '/',
    Component: SiteLayout,
    ErrorBoundary: RouteError,
    children: [
      {
        ErrorBoundary: RouteError,
        children: [
          { index: true, Component: HomePage, handle: nav({ section: 'home', title: '' }) },
          { path: 'shop', lazy: page(() => import('@/pages/shop'), 'ShopPage'), handle: nav({ section: 'shop', title: 'Shop coffee' }) },
          {
            path: 'coffee/:slug',
            lazy: page(() => import('@/pages/product'), 'ProductPage'),
            handle: nav({ section: 'shop', deep: { label: 'Shop', parent: '/shop', hideTabs: true } }),
          },
          { path: 'find', lazy: page(() => import('@/pages/find'), 'FindPage'), handle: nav({ section: 'shop', title: 'Find your coffee' }) },
          { path: 'search', lazy: page(() => import('@/pages/search'), 'SearchPage'), handle: nav({ section: 'search', title: 'Search' }) },
          {
            path: 'learn/brew/:method',
            lazy: page(() => import('@/pages/brew'), 'BrewPage'),
            handle: nav({ section: 'learn', deep: { label: 'Brewing guides', parent: '/' } }),
          },
          { path: 'journal', lazy: page(() => import('@/pages/journal'), 'JournalPage'), handle: nav({ section: 'learn', title: 'Journal' }) },
          {
            path: 'journal/:slug',
            lazy: page(() => import('@/pages/journal'), 'ArticlePage'),
            handle: nav({ section: 'learn', deep: { label: 'Journal', parent: '/journal', action: 'share' } }),
          },
          { path: 'about', lazy: page(() => import('@/pages/about'), 'AboutPage'), handle: nav({ section: 'about', title: 'Our story' }) },
          { path: 'expertise', lazy: page(() => import('@/pages/expertise'), 'ExpertisePage'), handle: nav({ section: 'about', title: 'Our expertise' }) },
          { path: 'wholesale', lazy: page(() => import('@/pages/wholesale'), 'WholesalePage'), handle: nav({ section: 'wholesale', title: 'Wholesale' }) },
          { path: 'events', lazy: page(() => import('@/pages/events'), 'EventsPage'), handle: nav({ section: 'events', title: 'Events' }) },
          {
            path: 'events/:slug',
            lazy: page(() => import('@/pages/events'), 'EventPage'),
            handle: nav({ section: 'events', deep: { label: 'Events', parent: '/events', action: 'share' } }),
          },
          { path: 'account', lazy: page(() => import('@/pages/account'), 'AccountPage'), handle: nav({ section: 'account', title: 'Account' }) },
          {
            path: 'help/:topic',
            lazy: page(() => import('@/pages/help'), 'HelpPage'),
            handle: nav({ section: 'support', deep: { label: 'Help', parent: '/' } }),
          },
          { path: 'subscribe', lazy: subscribing(() => import('@/pages/subscribe'), 'SubscribePage'), handle: nav({ section: 'subscribe', title: 'Coffee subscription' }) },
          {
            path: 'subscribe/build',
            lazy: subscribing(() => import('@/pages/subscribe-build'), 'SubscribeBuildPage'),
            handle: nav({
              section: 'subscribe',
              title: 'Build your subscription',
              deep: { label: 'Subscribe', parent: '/subscribe', hideTabs: true },
            }),
          },
          {
            path: 'subscribe/checkout',
            lazy: subscribing(() => import('@/pages/subscribe-checkout'), 'SubscribeCheckoutPage'),
            handle: nav({ section: 'subscribe', title: 'Review your subscription', deep: { label: 'Checkout', parent: '/subscribe/build' } }),
          },
          {
            path: 'subscribe/manage',
            lazy: subscribing(() => import('@/pages/subscribe-manage'), 'SubscribeManagePage'),
            handle: nav({ section: 'subscribe', title: 'Your subscriptions', deep: { label: 'Subscriptions', parent: '/subscribe' } }),
          },
          {
            path: 'checkout',
            lazy: page(() => import('@/pages/checkout'), 'CheckoutPage'),
            handle: nav({ section: 'shop', title: 'Checkout', deep: { label: 'Checkout', parent: '/shop' } }),
          },
          {
            path: 'order/track',
            lazy: page(() => import('@/pages/order-track'), 'OrderTrackPage'),
            handle: nav({ title: 'Track your order' }),
          },
          {
            path: 'order/:id/thanks',
            lazy: page(() => import('@/pages/order-thanks'), 'OrderThanksPage'),
            handle: nav({ section: 'shop', deep: { label: 'Shop', parent: '/shop' } }),
          },
          { path: '*', lazy: page(() => import('@/pages/not-found'), 'NotFoundPage'), handle: nav({ title: 'Page not found' }) },
        ],
      },
    ],
  },
])
