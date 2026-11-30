import { Compass } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { Button } from '@/components/ui/button'

export function NotFoundPage() {
  const { pathname } = useLocation()
  return (
    <section className="mx-auto flex min-h-[60svh] max-w-[480px] flex-col items-center justify-center gap-3 px-6 py-16 text-center md:py-24">
      <span className="mb-1 flex size-14 items-center justify-center rounded-full bg-sand">
        <Compass className="size-[22px]" strokeWidth={1.6} aria-hidden />
      </span>
      <span className="label">404</span>
      <h1 className="text-[34px] leading-[1.05] tracking-[-0.02em] md:text-[44px]">Page not found</h1>
      <p className="max-w-[320px] text-[15px] leading-[1.55] text-ink-2">
        Nothing lives at <code className="font-mono text-sm break-all text-ink">{pathname}</code>. It may have moved
        when the site changed.
      </p>
      <Button asChild className="mt-2 h-12 px-5 text-[15px]">
        <Link to="/shop">Shop coffee</Link>
      </Button>
      <Link to="/search" className="flex min-h-11 items-center text-sm underline underline-offset-4">
        or search the site
      </Link>
    </section>
  )
}
