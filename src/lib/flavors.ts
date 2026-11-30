import type { CSSProperties } from 'react'
import type { FlavorFamily } from '@/types'

export const FLAVORS: { family: FlavorFamily; label: string; hint: string; bg: string }[] = [
  { family: 'fruity', label: 'Sweet & fruity', hint: 'Peach, berries, candy', bg: 'bg-flavor-fruity' },
  { family: 'floral', label: 'Floral & tea-like', hint: 'Jasmine, bergamot', bg: 'bg-flavor-floral' },
  { family: 'bright', label: 'Bright & juicy', hint: 'Pineapple, citrus, grape', bg: 'bg-flavor-bright' },
  { family: 'choc', label: 'Chocolate & nutty', hint: 'Cocoa, caramel', bg: 'bg-flavor-choc' },
  { family: 'clean', label: 'Clean & elegant', hint: 'Light, crisp, sweet', bg: 'bg-flavor-clean' },
  { family: 'bold', label: 'Bold & comforting', hint: 'Full body, with milk', bg: 'bg-flavor-bold' },
]

export function spillFor(families: FlavorFamily[]): CSSProperties {
  const [a, b = a] = families
  return a ? ({ '--spill-a': `var(--spill-${a})`, '--spill-b': `var(--spill-${b})` } as CSSProperties) : {}
}

