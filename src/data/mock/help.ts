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
        text: 'Orders are packed and shipped Monday to Saturday. Paid by 3 pm, your order usually ships the same day, and at the latest the next working day.',
      },
      { title: 'Where do you ship?', text: 'Anywhere in Indonesia.' },
      { title: 'Couriers', text: 'JNE and Sentral Cargo, plus instant and same-day delivery where they run. [Instant courier and the areas it covers.] [Delivery times by region.]' },
      { title: 'Shipping costs', text: 'You see each courier’s rate for your address at checkout and pay it together with your coffee. Orders from Rp 300.000 get Rp 15.000 off shipping.' },
      {
        title: 'Tracking your order',
        text: 'Look it up any time with your order number and your email or phone. With an account, it’s also under Orders. [Tracking details by email or WhatsApp.]',
        link: { to: '/order/track', label: 'Track your order' },
      },
    ],
  },
  {
    slug: 'returns',
    title: 'Returns',
    intro: 'Something wrong with your order? Message us before you send anything back. [Returns policy to confirm with Gustavo.]',
    layout: 'sections',
    items: [
      {
        title: 'Damaged or wrong order',
        text: 'Message us on WhatsApp [within how many days] with your order number and a photo of the bag. [What Gustavo offers: replacement or refund].',
      },
      {
        title: 'Cancelling, returning or a refund',
        text: 'Message us on WhatsApp with your order number, as early as you can, and we’ll tell you what’s possible.',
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
      { title: 'How can I pay?', text: 'QRIS, GoPay, ShopeePay or bank transfer by virtual account (BCA, BNI, BRI, Mandiri, Permata and others). We don’t take credit or debit cards.' },
      {
        title: 'Do you supply cafés and businesses?',
        text: 'Yes: cafés, restaurants, hotels, barbershops, padel venues and offices.',
        link: { to: '/wholesale', label: 'Wholesale' },
      },
      { title: 'Can I visit the roastery?', text: '[Roastery address and visiting hours].' },
    ],
  },
]
