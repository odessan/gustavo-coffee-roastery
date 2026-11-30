export const PROCESS_TERMS = [
  { term: 'Washed', text: 'the fruit is removed and the beans washed clean before drying, for a clean, clear cup.' },
  { term: 'Natural', text: 'dried inside the whole cherry, so expect more fruit.' },
  { term: 'Anaerobic', text: 'fermented in sealed, low-oxygen tanks, often bold and winey.' },
  { term: 'Co-ferment', text: 'fermented alongside other fruit or yeast.' },
  { term: 'Infused', text: 'flavour added during fermentation.' },
]

export const termsIn = (process: string) =>
  PROCESS_TERMS.filter((t) => process.toLowerCase().includes(t.term.toLowerCase()))
