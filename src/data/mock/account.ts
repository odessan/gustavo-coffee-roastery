import type { Customer, PlacedOrder } from '@/types'

export const sampleCustomer: Customer = { name: 'Rani', email: 'rani@example.com', sample: true }

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString()

export const sampleContact = { email: 'rani@example.com', phone: '+62 812 0000 0000' }
export const sampleAddress: PlacedOrder['address'] = { name: 'Rani', street: 'Jl. Contoh No. 12', city: 'Jakarta Selatan', postal: '12345', note: 'Leave with the security desk.' }

export const samplePlacedOrders: PlacedOrder[] = [
  {
    id: 'GCR-0003',
    placedAt: daysAgo(0),
    status: 'paid',
    lines: [
      { slug: 'peach-jelly', size: '200g', grind: 'whole-bean', qty: 1, price: 95000, name: 'Peach Jelly', image: '/images/coffees/peach-jelly.webp' },
      {
        slug: 'abdul-aziz-thohari',
        size: '200g',
        grind: 'medium',
        qty: 2,
        price: 80750,
        name: 'Abdul Aziz Thohari',
        image: '/images/coffees/abdul-aziz-thohari.webp',
      },
    ],
    subtotal: 256500,
    total: 256500,
    contact: sampleContact,
    address: sampleAddress,
    sample: true,
  },
  {
    id: 'GCR-0002',
    placedAt: daysAgo(0),
    status: 'roasting',
    lines: [
      {
        slug: 'abdul-aziz-thohari',
        size: '200g',
        grind: 'whole-bean',
        qty: 1,
        price: 80750,
        name: 'Abdul Aziz Thohari',
        image: '/images/coffees/abdul-aziz-thohari.webp',
      },
      { slug: 'peach-jelly', size: '200g', grind: 'medium', qty: 1, price: 95000, name: 'Peach Jelly', image: '/images/coffees/peach-jelly.webp' },
    ],
    subtotal: 175750,
    total: 175750,
    contact: sampleContact,
    address: sampleAddress,
    sample: true,
  },
  {
    id: 'GCR-0001',
    placedAt: daysAgo(24),
    status: 'delivered',
    lines: [{ slug: 'sweet-iced-tea', size: '200g', grind: 'whole-bean', qty: 1, price: 95000, name: 'Sweet Iced Tea', image: '/images/coffees/sweet-iced-tea.webp' }],
    subtotal: 95000,
    total: 95000,
    contact: sampleContact,
    address: sampleAddress,
    tracking: '[tracking number]',
    sample: true,
  },
]
