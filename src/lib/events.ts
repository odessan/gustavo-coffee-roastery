import type { ShopEvent } from '@/types'

export const MAX_PHOTOS = 6

export const photoUrl = (id: string) => `/api/event-photos/${id}`

export const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s)

const jakartaDay = (now: Date) => new Date(now.getTime() + 7 * 3_600_000).toISOString().slice(0, 10)

export const isPast = (e: Pick<ShopEvent, 'startsOn' | 'endsOn'>, now = new Date()) => (e.endsOn || e.startsOn) < jakartaDay(now)

export function splitEvents<E extends ShopEvent>(events: E[], now = new Date()) {
  const byStart = events.toSorted((a, b) => a.startsOn.localeCompare(b.startsOn))
  return { upcoming: byStart.filter((e) => !isPast(e, now)), past: byStart.filter((e) => isPast(e, now)).reverse() }
}

const dates = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

export const eventDates = (e: Pick<ShopEvent, 'startsOn' | 'endsOn'>) =>
  e.endsOn && e.endsOn !== e.startsOn ? dates.formatRange(new Date(e.startsOn), new Date(e.endsOn)) : dates.format(new Date(e.startsOn))

export type EventField = 'title' | 'startsOn' | 'endsOn' | 'place' | 'mapUrl' | 'summary' | 'cover'

export function eventErrors(e: ShopEvent, live: boolean) {
  const errors: Partial<Record<EventField, string>> = {}
  if (!e.title.trim()) errors.title = 'Name the event.'
  if (live && !e.summary.trim()) errors.summary = 'Add a short summary.'
  if (e.startsOn ? !isDay(e.startsOn) : live) errors.startsOn = 'Pick the date it starts.'
  if (e.endsOn && (!isDay(e.endsOn) || e.endsOn < e.startsOn)) errors.endsOn = 'Pick an end date on or after the start date.'
  if (live && !e.place.trim()) errors.place = 'Say where it is.'
  if (e.mapUrl?.trim() && !/^https:\/\/[^\s/]+\.\S+$/.test(e.mapUrl.trim())) errors.mapUrl = 'Paste a link that starts with https://, or leave it empty.'
  if (live && !e.cover) errors.cover = 'Add a cover photo.'
  return errors
}
