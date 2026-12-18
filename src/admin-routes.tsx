import { createBrowserRouter } from 'react-router'
import { AdminRouteError } from '@/components/admin/route-error'

const page =
  <M extends Record<string, unknown>>(load: () => Promise<M>, name: keyof M) =>
  async () => ({ Component: (await load())[name] as React.ComponentType })

const admin = (title: string, deep?: boolean) => ({ title, deep })
const eventForm = page(() => import('@/pages/admin/event'), 'EventFormPage')
const productForm = page(() => import('@/pages/admin/product'), 'ProductFormPage')

export const adminRouter = createBrowserRouter([
  { path: 'sign-in', lazy: page(() => import('@/pages/admin/sign-in'), 'SignInPage'), ErrorBoundary: AdminRouteError },
  {
    path: 'roast-sheet',
    ErrorBoundary: AdminRouteError,
    lazy: async () => {
      const [sheet, route] = await Promise.all([import('@/pages/admin/roast-sheet'), import('@/lib/admin-route')])
      return { Component: sheet.RoastSheetPage, loader: route.adminLoader }
    },
  },
  {
    path: '/',
    ErrorBoundary: AdminRouteError,
    lazy: async () => {
      const [layout, route] = await Promise.all([import('@/components/admin/admin-layout'), import('@/lib/admin-route')])
      return { Component: layout.AdminLayout, loader: route.adminLoader }
    },
    children: [
      {
        ErrorBoundary: AdminRouteError,
        children: [
          { index: true, lazy: page(() => import('@/pages/admin/dashboard'), 'DashboardPage'), handle: admin('Roast day') },
          { path: 'products', lazy: page(() => import('@/pages/admin/products'), 'ProductsPage'), handle: admin('Products') },
          { path: 'products/new', lazy: productForm, handle: admin('Add coffee', true) },
          { path: 'products/:slug', lazy: productForm, handle: admin('Edit coffee', true) },
          { path: 'inventory', lazy: page(() => import('@/pages/admin/inventory'), 'InventoryPage'), handle: admin('Inventory') },
          { path: 'categories', lazy: page(() => import('@/pages/admin/categories'), 'CategoriesPage'), handle: admin('Categories') },
          { path: 'events', lazy: page(() => import('@/pages/admin/events'), 'AdminEventsPage'), handle: admin('Events') },
          { path: 'events/new', lazy: eventForm, handle: admin('Add event', true) },
          { path: 'events/:slug', lazy: eventForm, handle: admin('Edit event', true) },
          { path: 'reviews', lazy: page(() => import('@/pages/admin/reviews'), 'ReviewsPage'), handle: admin('Reviews') },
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
])
