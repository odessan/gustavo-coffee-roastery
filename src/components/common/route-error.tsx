import { useEffect } from 'react'
import { Link, useLocation, useRouteError } from 'react-router'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const RELOADED = 'gustavo-chunk-reload'

const isStaleChunk = (error: unknown) =>
  error instanceof TypeError && /dynamically imported module|module script|Importing a module/i.test(error.message)

export function RouteError() {
  const error = useRouteError()
  const admin = useLocation().pathname.startsWith('/admin')
  const stale = isStaleChunk(error)

  useEffect(() => {
    if (!stale) return
    const last = Number(sessionStorage.getItem(RELOADED))
    if (Date.now() - last < 10_000) return
    sessionStorage.setItem(RELOADED, String(Date.now()))
    location.reload()
  }, [stale])

  return (
    <section
      role="alert"
      className={cn(
        'mx-auto flex min-h-[60svh] max-w-[480px] flex-col items-center justify-center gap-3 px-6 py-16 text-center text-ink md:py-24',
        admin && 'admin',
      )}
    >
      <h1 className="text-[34px] leading-[1.05] tracking-[-0.02em] md:text-[44px]">
        {stale ? 'The site was just updated' : 'Something went wrong'}
      </h1>
      <p className="max-w-[340px] text-[15px] leading-[1.55] text-ink-2">
        {stale ? 'Reload to get the new version.' : 'This page hit an error. Reloading usually fixes it.'}
      </p>
      {import.meta.env.DEV && error instanceof Error && (
        <code className="font-mono text-sm break-all text-cherry">{error.message}</code>
      )}
      <Button className="mt-2 h-12 px-5 text-[15px]" onClick={() => location.reload()}>
        Reload
      </Button>
      <Link to={admin ? '/admin' : '/'} reloadDocument className="flex min-h-11 items-center text-sm underline underline-offset-4">
        {admin ? 'Back to Roast day' : 'Back to the home page'}
      </Link>
    </section>
  )
}
