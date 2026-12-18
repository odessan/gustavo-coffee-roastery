import type { Coffee } from '@/types'

const OLD_LABELS = ['ethiopia-aricha-adorsi', '100-robusta', 'panama-iris-estate-aril-geisha']

export const bagReady = (coffees: Coffee[]) => coffees.filter((c) => !c.soldOut && !OLD_LABELS.includes(c.slug))
