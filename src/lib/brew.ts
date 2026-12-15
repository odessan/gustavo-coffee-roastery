import type { BrewMethod, BrewRecipe } from '@/types'

export const BREW_METHODS = ['V60', 'Kalita', 'Drip machine', 'Espresso', 'Moka pot', 'French press', 'Cold brew']

export const METHOD_GRIND: Record<string, 'Coarse' | 'Medium' | 'Fine'> = {
  V60: 'Medium',
  Kalita: 'Medium',
  Espresso: 'Fine',
  'French press': 'Coarse',
  'Moka pot': 'Fine',
  'Cold brew': 'Coarse',
  'Drip machine': 'Medium',
}

export const RECIPE_METHODS: BrewMethod[] = ['V60', 'Kalita', 'AeroPress']

export const RECIPE_FIELDS: [keyof BrewRecipe, string][] = [
  ['dose', 'Dose'],
  ['water', 'Water'],
  ['ratio', 'Ratio'],
  ['grind', 'Grind'],
  ['temperature', 'Temperature'],
  ['time', 'Time'],
]

export const slugify = (s: string) => s.toLowerCase().replace(/\s+/g, '-')
