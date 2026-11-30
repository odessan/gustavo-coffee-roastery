import type { HelpTopic } from '@/types'

export const helpTopics: HelpTopic[] = [
  {
    slug: 'shipping',
    title: 'Shipping',
    intro: 'We roast and ship Monday to Saturday, closed Sundays.',
    layout: 'sections',
    items: [
      {
        title: 'When does my order ship?',
        text: 'Orders are roasted and packed Monday to Saturday. [Days from order to dispatch].',
      },
      { title: 'Where do you ship?', text: '[Shipping areas: Indonesia only, or international too].' },
      { title: 'Couriers', text: '[Couriers used and delivery times by region].' },
      { title: 'Shipping costs', text: '[Shipping rates: flat zones or live courier rates]. [Free-shipping threshold, if any].' },
      {
        title: 'Tracking your order',
        text: 'When your order ships, you get [tracking details by email or WhatsApp]. With an account, you can also follow it under Orders.',
        link: { to: '/account', label: 'Go to your orders' },
      },
    ],
  },
  {
    slug: 'returns',
    title: 'Returns',
    intro: '[Returns policy to confirm with Gustavo].',
    layout: 'sections',
    items: [
      {
        title: 'Damaged or wrong order',
        text: 'Message us on WhatsApp [within how many days] with your order number and a photo of the bag. [What Gustavo offers: replacement or refund].',
      },
      { title: 'Changed your mind?', text: '[Whether unopened bags can be returned, and within how long].' },
      { title: 'Cancelling an order', text: '[Until when an order can be cancelled, e.g. before roasting].' },
      { title: 'Refunds', text: '[How and how fast refunds are paid].' },
    ],
  },
  {
    slug: 'faq',
    title: 'FAQ',
    intro: 'Quick answers. If yours isn’t here, message us.',
    layout: 'faq',
    items: [
      {
        title: 'Which coffee should I pick?',
        text: 'Answer two questions and we’ll match you to a coffee.',
        link: { to: '/find', label: 'Find your coffee' },
      },
      {
        title: 'Whole bean or ground?',
        text: 'Whole bean stays fresh longest. If you don’t grind at home, pick the grind for your brewer: coarse for French press and cold brew, medium for V60, Kalita and drip, fine for espresso and moka pot.',
      },
      {
        title: 'When are the coffees roasted?',
        text: 'We roast Monday to Saturday. [Roast schedule: roast to order, or set roast days].',
      },
      { title: 'How should I store my coffee?', text: '[Gustavo’s storage and best-within advice].' },
      { title: 'How can I pay?', text: '[Payment methods: QRIS, e-wallets, bank transfer, cards, to confirm].' },
      {
        title: 'Do you supply cafés and businesses?',
        text: 'Yes: cafés, restaurants, hotels, barbershops, padel venues and offices.',
        link: { to: '/wholesale', label: 'Wholesale' },
      },
      { title: 'Can I visit the roastery?', text: '[Roastery address and visiting hours].' },
    ],
  },
]
