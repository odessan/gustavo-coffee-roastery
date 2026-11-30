import type { Grind, Size } from '@/types'

export const GRINDS: { id: Exclude<Grind, 'whole-bean'>; label: string; hint: string }[] = [
  { id: 'coarse', label: 'Coarse', hint: 'French press, cold brew' },
  { id: 'medium', label: 'Medium', hint: 'V60, Kalita, drip' },
  { id: 'fine', label: 'Fine', hint: 'Espresso, moka pot' },
]

export const sizeLabel = (s: Size) => s.replace(/(\d)([a-z])/, '$1 $2')
export const grindLabel = (g: Grind) =>
  g === 'whole-bean' ? 'Whole bean' : `${GRINDS.find((x) => x.id === g)?.label} grind`
