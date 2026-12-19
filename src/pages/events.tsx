import { useEffect, useState } from 'react'
import { CalendarDays } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { getEvents, peekEvents } from '@/api'
import { Empty } from '@/components/common/empty'
import { LoadFailed } from '@/components/common/load-failed'
import { Skeleton } from '@/components/ui/skeleton'
import { eventDates, isPast, photoUrl, splitEvents } from '@/lib/events'
import { useServerDown } from '@/lib/nav'
import { cn } from '@/lib/utils'
import type { EventPhoto, ShopEvent } from '@/types'

const wrap = 'mx-auto w-full max-w-[1360px] px-6 md:px-14'
const read = 'mx-auto w-full max-w-[832px] px-6 md:px-14'

const GALLERY: { year: number; photos: { src: string; alt: string; position?: string }[] }[] = [
  {
    year: 2026,
    photos: [
      { src: '2026-bags', alt: 'Gustavo coffee bags lined up on the event counter', position: 'object-bottom' },
      { src: '2026-visitors', alt: 'Visitors tasting coffee at the Gustavo table' },
      { src: '2026-shirt', alt: 'A team shirt with the number 10 and the Gustavo logo' },
    ],
  },
  {
    year: 2022,
    photos: [
      { src: '2022-team', alt: 'The Gustavo team at their booth' },
      { src: '2022-espresso', alt: 'Two of the team at the espresso machine' },
      { src: '2022-booth', alt: 'Team members serving coffee samples on a tray' },
      { src: '2022-grinder', alt: 'A barista grinding coffee for a pour-over', position: 'object-top' },
      { src: '2022-cups', alt: 'Stacks of Gustavo paper cups' },
      { src: '2022-cup', alt: 'A hand holding up a Gustavo paper cup' },
    ],
  },
]

function useEvents() {
  const [events, setEvents] = useState(peekEvents)
  const down = useServerDown()
  useEffect(() => {
    getEvents().then(setEvents)
  }, [])
  return { events, failed: !events && down }
}

export function EventsPage() {
  const { events, failed } = useEvents()
  const { upcoming, past } = splitEvents(events ?? [])
  const loading = !events && !failed

  return (
    <div className={`${wrap} flex flex-col gap-12 pt-10 pb-12 md:gap-18 md:pt-[clamp(56px,7vw,112px)] md:pb-[clamp(96px,10vw,160px)]`}>
      <h1 className="text-[40px] leading-[1.02] tracking-[-0.025em] md:text-[clamp(44px,5.8vw,88px)] md:leading-[0.98] md:tracking-[-0.035em]">Events</h1>
      {loading && (
        <div aria-busy="true" aria-label="Loading events" className="flex flex-col gap-5 md:gap-7">
          <Skeleton className="h-lh w-40 bg-sand font-heading text-2xl md:text-[34px]" />
          <div className="grid gap-10 sm:grid-cols-2 sm:gap-7 lg:grid-cols-3">
            <div className="flex flex-col gap-3">
              <Skeleton className="aspect-[4/3] rounded-lg bg-sand" />
              <Skeleton className="label h-lh w-28 bg-sand" />
              <Skeleton className="h-lh w-3/4 bg-sand text-[22px] leading-[1.15] md:text-2xl" />
              <Skeleton className="h-lh w-1/2 bg-sand text-[15px]" />
            </div>
          </div>
        </div>
      )}
      {failed && <LoadFailed what="events" />}
      {events?.length === 0 && (
        <Empty icon={CalendarDays} title="No events yet" action={<Link to="/shop">Browse coffee</Link>}>
          Nothing is planned right now. New events will appear on this page.
        </Empty>
      )}
      {!!events?.length && (
        <section aria-labelledby="upcoming" className="flex flex-col gap-5 md:gap-7">
          <h2 id="upcoming" className="text-2xl tracking-[-0.01em] md:text-[34px]">
            Upcoming
          </h2>
          {upcoming.length ? <Cards events={upcoming} /> : <p className="border-t border-line pt-4 text-ink-2">No upcoming events right now.</p>}
        </section>
      )}
      {past.length > 0 && (
        <section aria-labelledby="past" className="flex flex-col gap-5 md:gap-7">
          <h2 id="past" className="text-2xl tracking-[-0.01em] md:text-[34px]">
            Past events
          </h2>
          <Cards events={past} />
        </section>
      )}
      <section aria-labelledby="gallery" className={cn('flex flex-col gap-5 md:gap-7', loading && 'invisible')}>
        <h2 id="gallery" className="text-2xl tracking-[-0.01em] md:text-[34px]">
          Photos from our events
        </h2>
        {GALLERY.map((g) => (
          <div key={g.year} className="flex flex-col gap-3 border-t border-line pt-4">
            <h3 className="font-mono text-[15px] text-ink-2">{g.year}</h3>
            <ul className="grid grid-cols-2 gap-1.5 md:grid-cols-3 md:gap-2.5">
              {g.photos.map((p) => (
                <li key={p.src} className="max-md:first:nth-last-[odd]:col-span-2">
                  <span className="grain block aspect-[3/2] rounded-lg bg-sand">
                    <img src={`/images/events/${p.src}.webp`} alt={p.alt} loading="lazy" className={cn('photo absolute inset-0 size-full object-cover', p.position)} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </div>
  )
}

function Cards({ events }: { events: ShopEvent[] }) {
  return (
    <ul className="grid gap-10 sm:grid-cols-2 sm:gap-7 lg:grid-cols-3">
      {events.map((e) => (
        <li key={e.slug}>
          <Link to={`/events/${e.slug}`} className="group flex flex-col gap-3">
            <Photo photo={e.cover} lazy className="aspect-[4/3]" />
            <span className="label">{eventDates(e)}</span>
            <span className="font-heading text-[22px] leading-[1.15] font-semibold [overflow-wrap:anywhere] group-hover:underline md:text-2xl">{e.title}</span>
            <span className="text-[15px] text-ink-2">{e.place}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

function Photo({ photo, title = '', className, lazy }: { photo?: EventPhoto; title?: string; className?: string; lazy?: boolean }) {
  if (!photo) return null
  return (
    <span className={cn('grain block rounded-lg bg-sand', className)}>
      <img src={photoUrl(photo.id)} alt={title && (photo.alt ?? title)} loading={lazy ? 'lazy' : undefined} className="photo absolute inset-0 size-full object-cover" />
    </span>
  )
}

export function EventPage() {
  const { slug } = useParams()
  const { events, failed } = useEvents()

  if (failed)
    return (
      <div className={`${wrap} py-16 md:py-24`}>
        <LoadFailed what="this event" />
      </div>
    )
  if (!events) return null

  const e = events.find((x) => x.slug === slug)
  if (!e)
    return (
      <section className={`${read} flex flex-col gap-4 py-16 md:py-24`}>
        <h1 className="text-[40px] leading-[1.02] tracking-[-0.025em] md:text-6xl">Event not found</h1>
        <Link to="/events" className="link flex min-h-11 items-center font-medium">
          See all events
        </Link>
      </section>
    )

  return (
    <article className="pb-12 md:pb-[clamp(96px,10vw,160px)]">
      <header className={`${read} flex flex-col gap-4 pt-10 pb-8 md:gap-6 md:pt-[clamp(56px,7vw,112px)] md:pb-[clamp(40px,5vw,64px)]`}>
        <nav aria-label="Breadcrumb" className="label">
          <Link to="/events" className="hit link">
            Events
          </Link>
          {isPast(e) ? ' / Past' : ' / Upcoming'}
        </nav>
        <h1 className="text-4xl leading-[1.04] tracking-[-0.025em] [overflow-wrap:anywhere] md:text-[clamp(40px,4.6vw,64px)] md:leading-[1.02] md:tracking-[-0.03em]">{e.title}</h1>
        <p className="text-[17px] leading-[1.55] text-ink-2 md:text-xl md:leading-[1.6]">{e.summary}</p>
        <dl className="grid gap-x-8 gap-y-4 border-t border-line pt-5 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <dt className="label">When</dt>
            <dd>
              {eventDates(e)}
              {e.time && <span className="block text-ink-2">{e.time}</span>}
            </dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="label">Where</dt>
            <dd className="[overflow-wrap:anywhere]">
              {e.place}
              {e.mapUrl && (
                <a href={e.mapUrl} target="_blank" rel="noopener noreferrer" className="link flex min-h-11 items-center self-start font-medium">
                  Open in Maps<span className="sr-only"> (opens in a new tab)</span>
                </a>
              )}
            </dd>
          </div>
        </dl>
      </header>
      <div className={wrap}>
        <Photo photo={e.cover} title={e.title} className="aspect-[4/3] md:aspect-[21/9]" />
      </div>
      {e.body && (
        <div className={`${read} flex flex-col gap-6 pt-10 text-[17px] leading-[1.7] [overflow-wrap:anywhere] md:pt-[clamp(56px,6vw,96px)] md:text-[19px] md:leading-[1.75]`}>
          {e.body.split(/\n\s*\n/).map((p, i) => (
            <p key={i} className="whitespace-pre-line">
              {p}
            </p>
          ))}
        </div>
      )}
      {e.photos.length > 0 && (
        <section aria-label="Photos" className={`${wrap} pt-10 md:pt-[clamp(56px,6vw,96px)]`}>
          <ul className="grid gap-3 sm:grid-cols-2 md:gap-5">
            {e.photos.map((p) => (
              <li key={p.id} className="sm:only:col-span-2">
                <Photo photo={p} title={e.title} lazy className="aspect-[3/2]" />
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  )
}
