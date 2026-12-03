import { createBrowserRouter } from 'react-router'
import { RouteError } from '@/components/common/route-error'
import { SiteLayout } from '@/components/layout/site-layout'
import type { NavHandle } from '@/lib/nav'
import { HomePage } from '@/pages/home'

const nav = (h: NavHandle) => h
const page =
  <M extends Record<string, unknown>>(load: () => Promise<M>, name: keyof M) =>
  async () => ({ Component: (await load())[name] as React.ComponentType })

const admin = (title: string, deep?: boolean) => ({ title, deep })
const productForm = page(() => import('@/pages/admin/product'), 'ProductFormPage')

export const router = createBrowserRouter([
  { path: 'admin/sign-in', lazy: page(() => import('@/pages/admin/sign-in'), 'SignInPage'), ErrorBoundary: RouteError },
  {
    path: 'admin/roast-sheet',
    ErrorBoundary: RouteError,
    lazy: async () => {
      const [sheet, route] = await Promise.all([import('@/pages/admin/roast-sheet'), import('@/lib/admin-route')])
      return { Component: sheet.RoastSheetPage, loader: route.adminLoader }
    },
  },
  {
    path: 'admin',
    ErrorBoundary: RouteError,
    lazy: async () => {
      const [layout, route] = await Promise.all([import('@/components/admin/admin-layout'), import('@/lib/admin-route')])
      return { Component: layout.AdminLayout, loader: route.adminLoader }
    },
    children: [
      {
        ErrorBoundary: RouteError,
        children: [
          { index: true, lazy: page(() => import('@/pages/admin/dashboard'), 'DashboardPage'), handle: admin('Roast day') },
          { path: 'products', lazy: page(() => import('@/pages/admin/products'), 'ProductsPage'), handle: admin('Products') },
          { path: 'products/new', lazy: productForm, handle: admin('Add coffee', true) },
          { path: 'products/:slug', lazy: productForm, handle: admin('Edit coffee', true) },
          { path: 'inventory', lazy: page(() => import('@/pages/admin/inventory'), 'InventoryPage'), handle: admin('Inventory') },
          { path: 'categories', lazy: page(() => import('@/pages/admin/categories'), 'CategoriesPage'), handle: admin('Categories') },
          { path: 'wholesale', lazy: page(() => import('@/pages/admin/wholesale'), 'WholesaleInquiriesPage'), handle: admin('Wholesale') },
          { path: 'settings', lazy: page(() => import('@/pages/admin/settings'), 'SettingsPage'), handle: admin('Settings') },
          {
            path: 'orders',
            lazy: page(() => import('@/pages/admin/orders'), 'OrdersPage'),
            handle: admin('Orders'),
            children: [{ path: ':id', lazy: page(() => import('@/pages/admin/order'), 'OrderPage'), handle: admin('Order', true) }],
          },
          { path: '*', lazy: page(() => import('@/pages/admin/not-found'), 'AdminNotFoundPage'), handle: admin('Page not found') },
        ],
      },
    ],
  },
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
          { path: 'find', lazy: page(() => import('@/pages/find'), 'FindPage'), handle: nav({ section: 'learn', title: 'Find your coffee' }) },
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
          { path: 'account', lazy: page(() => import('@/pages/account'), 'AccountPage'), handle: nav({ section: 'account', title: 'Account' }) },
          {
            path: 'help/:topic',
            lazy: page(() => import('@/pages/help'), 'HelpPage'),
            handle: nav({ section: 'support', deep: { label: 'Help', parent: '/' } }),
          },
          { path: 'subscribe', lazy: page(() => import('@/pages/subscribe'), 'SubscribePage'), handle: nav({ section: 'subscribe', title: 'Coffee subscription' }) },
          {
            path: 'subscribe/build',
            lazy: page(() => import('@/pages/subscribe-build'), 'SubscribeBuildPage'),
            handle: nav({
              section: 'subscribe',
              title: 'Build your subscription',
              deep: { label: 'Subscribe', parent: '/subscribe', hideTabs: true },
            }),
          },
          {
            path: 'subscribe/checkout',
            lazy: page(() => import('@/pages/subscribe-checkout'), 'SubscribeCheckoutPage'),
            handle: nav({ section: 'subscribe', title: 'Review your subscription', deep: { label: 'Checkout', parent: '/subscribe/build' } }),
          },
          {
            path: 'subscribe/manage',
            lazy: page(() => import('@/pages/subscribe-manage'), 'SubscribeManagePage'),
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
