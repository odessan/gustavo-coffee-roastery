import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { useContact } from '@/lib/nav'

export function SubscribeSoonPage() {
  const contact = useContact()
  return (
    <section className="mx-auto flex w-full max-w-[1360px] flex-col items-start gap-4 px-6 py-16 md:px-14 md:py-24">
      <h1 className="text-4xl md:text-6xl">Subscriptions aren’t open yet</h1>
      <p className="max-w-[52ch] leading-[1.65] text-ink-2">
        Until they are, every coffee is in the shop, one order at a time. Want to know when they open? Message us.
      </p>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <Button asChild className="h-12 px-5 text-[15px]">
          <Link to="/shop">Shop coffee</Link>
        </Button>
        <a href={contact.wa} target="_blank" rel="noopener" className="link flex min-h-11 items-center font-medium">
          WhatsApp us
        </a>
      </div>
    </section>
  )
}
