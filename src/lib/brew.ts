import type { BrewMethod, BrewRecipe } from '@/types'

export const BREW_METHODS = ['V60', 'Kalita', 'AeroPress', 'Espresso', 'French press', 'Moka pot', 'Cold brew', 'Drip machine']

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
