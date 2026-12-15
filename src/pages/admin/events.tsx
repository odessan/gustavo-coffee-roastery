import { useCallback, useEffect, useState } from 'react'
import { ChevronRight, Plus } from 'lucide-react'
import { Link } from 'react-router'
import { getAdminEvents } from '@/api/admin'
import { ApiError } from '@/api/http'
import { PageLoad } from '@/components/admin/form-parts'
import { btnInk, plural } from '@/lib/admin'
import { useAdminTitle } from '@/lib/admin-route'
import { eventDates, isPast, photoUrl } from '@/lib/events'
import { cn } from '@/lib/utils'
import type { AdminEvent } from '@/types'

export function AdminEventsPage() {
  useAdminTitle('Events')
  const [events, setEvents] = useState<AdminEvent[]>()
  const [error, setError] = useState<string>()
  const load = useCallback(() => {
    getAdminEvents().then(setEvents, (e) => setError(e instanceof ApiError ? e.message : 'Check the connection and try again.'))
  }, [])
  useEffect(load, [load])

  return (
    <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-7 px-5 pt-6 pb-30 md:px-[clamp(20px,4vw,56px)] md:pt-11">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="flex max-w-[640px] flex-col gap-2.5">
          <h1 className="text-4xl leading-[1.05] md:text-[44px]">Events</h1>
          <p className="text-ink-2">Live events show on the shop’s Events page. They move to past events by themselves the day after they end.</p>
        </div>
        <Link to="/events/new" className={btnInk}>
          <Plus className="size-[18px]" />
          Add event
        </Link>
      </header>
      {!events ? (
        <PageLoad
          error={error}
          onRetry={() => {
            setError(undefined)
            load()
          }}
        />
      ) : events.length === 0 ? (
        <p className="rounded-[4px] border border-dashed border-line-strong p-5 text-sm text-ink-2">
          No events yet. The shop’s menu shows Events once the first one is live.
        </p>
      ) : (
        <ul aria-label={plural(events.length, 'event')} className="flex flex-col gap-2">
          {events.map((e) => (
            <li key={e.slug}>
              <Link to={`/events/${e.slug}`} className="flex items-center gap-3.5 rounded-[4px] border bg-paper p-3 text-ink transition-colors duration-150 hover:bg-sand md:gap-5">
                {e.cover ? (
                  <img src={photoUrl(e.cover.id)} alt="" loading="lazy" className="size-18 shrink-0 rounded-[4px] bg-sand object-cover md:h-18 md:w-24" />
                ) : (
                  <span className="flex size-18 shrink-0 items-center justify-center rounded-[4px] border border-dashed border-line-strong bg-sand text-center text-xs text-ink-2 md:w-24">No cover</span>
                )}
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="leading-[1.3] font-semibold [overflow-wrap:anywhere]">{e.title}</span>
                  <span className="text-[13px] text-ash">{[e.startsOn ? eventDates(e) : 'No date yet', e.place].filter(Boolean).join(', ')}</span>
                  <span className="flex items-center gap-2 text-[13px]">
                    <span className={cn('size-2 rounded-full', e.status === 'live' ? 'bg-ink' : 'bg-line-strong')} />
                    {e.status === 'draft' ? 'Draft' : isPast(e) ? 'Live, past' : 'Live, upcoming'}
                  </span>
                </span>
                <ChevronRight aria-hidden className="size-[18px] shrink-0 text-ash" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
