import type { Article } from '@/types'

export const articles: Article[] = [
  {
    slug: 'process-line-explained',
    title: 'Infused, co-ferment, anaerobic: what the process line means',
    category: 'coffee-knowledge',
    readingMinutes: 5,
    excerpt:
      'The word after "Process" on our labels shapes flavour as much as the origin does. Here is what each one means, using coffees on our shelf.',
    photo: '[Photo: cherries in a fermentation tank]',
    body: [
      {
        type: 'p',
        text: "After coffee cherries are picked, the seed inside has to be separated from the fruit and dried. How that happens is the process, and it's one of the biggest reasons two coffees from the same hillside can taste completely different.",
      },
      { type: 'h2', text: 'Washed' },
      {
        type: 'p',
        text: 'The fruit is removed before drying. Washed coffees taste clean and clear: you taste the bean and its origin more than the fermentation.',
      },
      { type: 'coffee', slug: 'sweet-iced-tea' },
      { type: 'h2', text: 'Natural' },
      {
        type: 'p',
        text: 'The whole cherry dries in the sun with the seed inside. Sugars from the fruit find their way into the cup, so naturals are sweeter, heavier and fruitier.',
      },
      { type: 'coffee', slug: 'aceh-kenawat-natural' },
      { type: 'h2', text: 'Anaerobic' },
      {
        type: 'p',
        text: 'Fermentation happens in a sealed tank with little oxygen. Different microbes take over, and the coffee picks up intense, often wine-like fruit.',
      },
      { type: 'quote', text: 'If a coffee tastes like the fruit on the label, the process is usually why.' },
      { type: 'h2', text: 'Co-ferment and infused' },
      {
        type: 'p',
        text: "In a co-ferment, coffee ferments alongside another ingredient, often fruit or a selected yeast. Infused coffees have flavour deliberately introduced during processing. Both can taste strikingly like candy or fruit, which is why we print the full process on every label: you always know what you're drinking.",
      },
      { type: 'coffee', slug: 'blackcurrant-candy' },
      { type: 'h2', text: 'So which should you pick?' },
      {
        type: 'p',
        text: 'Like your coffee clean and tea-like? Start washed. Want sweetness and fruit? Try a natural. Feeling adventurous? Anaerobic and co-ferments are where coffee gets wild.',
      },
    ],
    coffees: ['abdul-aziz-thohari', 'ethiopia-aricha-adorsi', 'peach-jelly', 'strawberry-yoghurt'],
  },
  {
    slug: 'kerinci-explained',
    title: 'Kerinci, explained: the highlands behind Abdul Aziz Thohari',
    category: 'origins',
    readingMinutes: 6,
    excerpt: '[Excerpt to write]',
    photo: '[Photo: Kerinci highlands]',
  },
  {
    slug: 'reading-a-roast-curve',
    title: 'Reading a roast curve: how we use Cropster',
    category: 'roasting',
    readingMinutes: 4,
    excerpt: '[Excerpt to write]',
    photo: '[Photo: Cropster roast curve]',
  },
]
