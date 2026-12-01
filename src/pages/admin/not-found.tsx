import { Link, useLocation } from 'react-router'
import { useAdminTitle } from '@/lib/admin-route'
import { btnInk } from '@/lib/admin'

export function AdminNotFoundPage() {
  const { pathname } = useLocation()
  useAdminTitle('Page not found')
  return (
    <div className="mx-auto flex w-full max-w-[1180px] flex-col items-start gap-4 px-6 py-7 md:px-[clamp(20px,4vw,56px)] md:py-11">
      <h1 className="text-4xl leading-tight md:text-[44px]">Page not found</h1>
      <p className="max-w-prose text-ink-2">
        Nothing in the admin lives at <code className="font-mono text-sm break-all text-ink">{pathname}</code>.
      </p>
      <Link to="/admin" className={btnInk}>
        Back to Roast day
      </Link>
    </div>
  )
}
