import { dayKey, nextShipDay } from '@/lib/subscription'
import type { Subscription } from '@/types'

const inDays = (n: number) => dayKey(nextShipDay(new Date(Date.now() + (n - 1) * 86_400_000)))

export const sampleSubscriptions = (): Subscription[] => [
  {
    id: 'SUB-0001',
    coffee: 'peach-jelly',
    size: '200g',
    grind: 'whole-bean',
    qty: 1,
    every: 'biweekly',
    status: 'active',
    next: inDays(3),
    skipped: [],
    sample: true,
  },
  {
    id: 'SUB-0002',
    coffee: 'roasters-choice',
    size: '100g',
    grind: 'medium',
    qty: 2,
    every: 'monthly',
    status: 'paused',
    next: inDays(24),
    pausedUntil: inDays(24),
    skipped: [],
    sample: true,
  },
]
