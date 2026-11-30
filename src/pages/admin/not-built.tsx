import { useMatches } from 'react-router'
import type { AdminHandle } from '@/components/admin/admin-layout'
import { useAdminTitle } from '@/lib/admin-route'

export function NotBuiltPage() {
  const { title } = useMatches().findLast((m) => m.handle)!.handle as AdminHandle
  useAdminTitle(title)
  return (
    <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-3 px-6 py-7 md:px-[clamp(20px,4vw,56px)] md:py-11">
      <h1 className="text-4xl leading-tight md:text-[44px]">{title}</h1>
      <p className="max-w-prose text-ink-2">Not built yet. The design is on the admin canvas; this page comes in a later build.</p>
    </div>
  )
}
