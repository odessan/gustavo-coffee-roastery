import type { CartLine, Customer, Order } from '@/types'

export const sampleCustomer: Customer = { name: 'Rani', email: 'rani@example.com', sample: true }

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString()

export const sampleOrders: (Omit<Order, 'lines' | 'total'> & { lines: CartLine[] })[] = [
  {
    id: 'GCR-0002',
    placedAt: daysAgo(0),
    status: 'roasting',
    lines: [
      { slug: 'abdul-aziz-thohari', size: '200g', grind: 'whole-bean', qty: 1 },
      { slug: 'peach-jelly', size: '200g', grind: 'medium', qty: 1 },
    ],
  },
  {
    id: 'GCR-0001',
    placedAt: daysAgo(24),
    status: 'delivered',
    lines: [{ slug: 'sweet-iced-tea', size: '200g', grind: 'whole-bean', qty: 1 }],
  },
]
