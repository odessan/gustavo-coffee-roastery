import type { AdminProduct } from '@/types'

export const draftProducts: AdminProduct[] = [
  {
    slug: 'espresso-blend',
    name: '[Espresso blend]',
    category: 'espresso',
    description: '',
    country: '',
    region: '',
    altitude: '',
    variety: '',
    producer: '',
    harvest: '',
    process: '',
    roast: '',
    notes: [],
    flavorFamilies: [],
    profile: {},
    sizes: { '100g': { on: false }, '200g': { on: true }, '500g': { on: false }, '1kg': { on: false } },
    listed: '200g',
    grinds: ['whole-bean', 'coarse', 'medium', 'fine'],
    status: 'draft',
    isNew: false,
    lowStockEmail: true,
    lowStockAlert: 10,
  },
]
