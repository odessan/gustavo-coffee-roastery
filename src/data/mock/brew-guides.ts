import type { BrewGuide } from '@/types'

export const brewGuides: BrewGuide[] = [
  {
    method: 'v60',
    title: 'How to brew a V60',
    kicker: 'Beginner-friendly pour-over',
    intro:
      'The cone shape and big single hole make the V60 fast and expressive. It shows off bright, floral coffees, and your pour shapes the cup.',
    photo: '[Photo: V60 bloom, from above]',
    recipe: [
      { label: 'Coffee', value: '[dose]' },
      { label: 'Water', value: '[water]' },
      { label: 'Ratio', value: '[ratio]' },
      { label: 'Temperature', value: '[temp]' },
      { label: 'Grind', value: 'Medium', note: 'Sedang on the grind guide below' },
      { label: 'Total time', value: '[time]' },
    ],
    equipment: ['V60 dripper (02)', 'Paper filter', 'Burr grinder', 'Scale with timer', 'Gooseneck kettle', 'Server or mug'],
    steps: [
      {
        at: 'Prep',
        title: 'Rinse the paper',
        text: 'Pour hot water through the empty filter to remove paper taste and warm the dripper. Discard that water.',
      },
      {
        at: 'Prep',
        title: 'Add the coffee [dose]',
        text: 'Grind just before brewing. Shake gently to level the bed, then tare the scale.',
      },
      {
        at: '[time]',
        title: 'Bloom [bloom water]',
        text: 'Wet all the grounds and swirl once. Fresh coffee will bubble as it releases gas.',
      },
      { at: '[time]', title: 'First pour [to how many grams]', text: 'Slow circles from the centre out, avoiding the paper walls.' },
      {
        at: '[time]',
        title: 'Second pour [to the total water]',
        text: 'Same slow circles. Finish with a gentle swirl so the bed drains flat.',
      },
      {
        at: '[time]',
        title: 'Drain and taste',
        text: 'Let it cool a little: fruit notes open up as it does. [Done at total time.]',
      },
    ],
    fixes: [
      {
        title: 'Sour, thin or sharp',
        intro: 'Under-extracted. Try one change at a time:',
        tips: ['Grind a little finer', 'Use hotter water', 'Pour slower to extend the brew'],
        tone: 'sour',
      },
      {
        title: 'Bitter, dry or harsh',
        intro: 'Over-extracted. Try one change at a time:',
        tips: ['Grind a little coarser', 'Use cooler water', 'Pour faster to shorten the brew'],
        tone: 'bitter',
      },
      { title: 'Drains too slowly', tips: ['Grind coarser, or pour less aggressively'], tone: 'plain' },
    ],
    suits: { category: 'filter', flavors: ['floral', 'bright'] },
    next: {
      method: 'kalita',
      name: 'Kalita Wave',
      text: 'A flat bed and three small holes make the Kalita forgiving and sweet. A good next step after the V60.',
      image: '/images/roastery-kalita.webp',
      alt: 'Coffee bed in a Kalita Wave dripper',
    },
  },
]
