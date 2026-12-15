import { useCallback, useEffect, useState } from 'react'
import { ChevronLeft, ImagePlus, TriangleAlert, X } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { deleteAdminEvent, getAdminEvents, saveAdminEvent, uploadEventPhoto } from '@/api/admin'
import { ApiError } from '@/api/http'
import { ConfirmDialog } from '@/components/admin/confirm-dialog'
import { Fl, PageLoad } from '@/components/admin/form-parts'
import { useAdminProducts } from '@/components/admin/products-provider'
import { LeaveGuard } from '@/components/common/leave-guard'
import { btnGhost, btnInk, fieldClass, floatBar, plural } from '@/lib/admin'
import { useAdminTitle } from '@/lib/admin-route'
import { eventErrors, MAX_PHOTOS, photoUrl, type EventField } from '@/lib/events'
import { useBack } from '@/lib/nav'
import { cn } from '@/lib/utils'
import type { AdminEvent, EventPhoto } from '@/types'

const BLANK: AdminEvent = { slug: '', title: '', startsOn: '', place: '', summary: '', photos: [], status: 'draft' }
const MAX_UPLOAD = 1_900_000

const reason = (e: unknown) => (e instanceof ApiError ? e.message : 'Try again.')

async function readPhoto(file: File) {
  const bmp = await createImageBitmap(file)
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bmp.width * k)
  canvas.height = Math.round(bmp.height * k)
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height)
  const best = canvas.toDataURL('image/jpeg', 0.82)
  return best.length <= MAX_UPLOAD ? best : canvas.toDataURL('image/jpeg', 0.5)
}

export function EventFormPage() {
  const { slug } = useParams()
  const [events, setEvents] = useState<AdminEvent[]>()
  const [error, setError] = useState<string>()
  const load = useCallback(() => {
    if (slug) getAdminEvents().then(setEvents, (e) => setError(reason(e)))
  }, [slug])
  useEffect(load, [load])
  const event = events?.find((e) => e.slug === slug)
  useAdminTitle(slug ? (event?.title ?? 'Edit event') : 'Add event')

  if (!slug) return <EventForm key="new" event={BLANK} />
  if (!events)
    return (
      <div className="px-5 md:px-14">
        <PageLoad
          error={error}
          onRetry={() => {
            setError(undefined)
            load()
          }}
        />
      </div>
    )
  if (!event)
    return (
      <div className="mx-auto flex max-w-[560px] flex-col items-start gap-4 px-6 pt-16 pb-30">
        <h1 className="text-4xl">Event not found</h1>
        <p className="text-ink-2">It may have been deleted.</p>
        <Link to="/events" className={btnInk}>
          All events
        </Link>
      </div>
    )
  return <EventForm key={slug} event={event} />
}

const star = (
  <span aria-hidden="true" className="text-cherry">
    {' '}*
  </span>
)
const optional = <span className="font-normal text-ash"> (optional)</span>
const sec = 'flex flex-col gap-6 rounded-[4px] border bg-paper p-5 md:p-8'
const field = cn(fieldClass, 'w-full border')
const area = cn(field, 'h-auto resize-y py-3 leading-relaxed')

function EventForm({ event }: { event: AdminEvent }) {
  const { notify } = useAdminProducts()
  const navigate = useNavigate()
  const back = useBack('/events')
  const [baseline, setBaseline] = useState(event)
  const [e, setEvent] = useState(event)
  const [tried, setTried] = useState<AdminEvent['status']>()
  const [busy, setBusy] = useState<'save' | 'photo'>()
  const [failed, setFailed] = useState('')
  const [photoError, setPhotoError] = useState('')
  const [confirm, setConfirm] = useState(false)

  const up = (patch: Partial<AdminEvent>) => setEvent((x) => ({ ...x, ...patch }))
  const dirty = JSON.stringify(e) !== JSON.stringify(baseline)
  const errors = tried ? eventErrors(e, tried === 'live') : {}
  const live = baseline.status === 'live'
  const name = e.title.trim() || 'this event'
  const invalid = (key: EventField) => ({ id: `f-${key}`, 'aria-invalid': !!errors[key] || undefined })

  async function save(status: AdminEvent['status']) {
    if (busy) return
    const [first] = Object.keys(eventErrors(e, status === 'live'))
    setFailed('')
    setTried(status)
    if (first) return document.getElementById(`f-${first}`)?.focus()
    setBusy('save')
    try {
      const saved = await saveAdminEvent({ ...e, status })
      setTried(undefined)
      setEvent(saved)
      setBaseline(saved)
      notify(status === 'draft' ? `${saved.title} saved as a draft` : live ? `${saved.title} saved` : `${saved.title} is live on the shop`)
      if (!e.slug) navigate(`/events/${saved.slug}`, { replace: true, state: { skipGuard: true } })
    } catch (err) {
      setFailed(reason(err))
    } finally {
      setBusy(undefined)
    }
  }

  async function addPhotos(files: File[], add: (photo: EventPhoto) => void) {
    if (busy || !files.length) return
    setBusy('photo')
    setPhotoError('')
    for (const file of files) {
      try {
        const image = await readPhoto(file).catch(() => undefined)
        if (!image) setPhotoError(`${file.name} couldn’t be read. Use a JPG, PNG or WebP photo.`)
        else add(await uploadEventPhoto(image))
      } catch (err) {
        setPhotoError(`${file.name} wasn’t uploaded. ${reason(err)}`)
      }
    }
    setBusy(undefined)
  }

  async function remove() {
    setConfirm(false)
    setBusy('save')
    try {
      await deleteAdminEvent(e.slug)
      notify(`${baseline.title} deleted`)
      navigate('/events', { replace: true, state: { skipGuard: true } })
    } catch (err) {
      setFailed(reason(err))
      setBusy(undefined)
    }
  }

  const upPhoto = (id: string, alt: string) => up({ photos: e.photos.map((p) => (p.id === id ? { ...p, alt: alt || undefined } : p)) })

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[860px] flex-col px-4 pt-5 md:px-[clamp(20px,4vw,56px)] md:pt-9">
      <div className="flex flex-col gap-5 pb-10 md:gap-7">
        <header className="flex flex-col gap-2">
          <Link
            to="/events"
            onClick={(ev) => {
              ev.preventDefault()
              back()
            }}
            className="inline-flex min-h-11 items-center gap-2 self-start text-sm font-medium text-ink-2 hover:text-ink"
          >
            <ChevronLeft className="size-[18px]" />
            All events
          </Link>
          <h1 className="text-[34px] leading-[1.05] [overflow-wrap:anywhere] md:text-[44px]">{e.title.trim() || 'New event'}</h1>
          <p className="text-sm text-ink-2">
            {live ? 'Live on the shop.' : 'Only admins can see a draft.'} Fields marked{star} are needed to publish.
          </p>
        </header>

        <section aria-labelledby="s-about" className={sec}>
          <h2 id="s-about" className="text-2xl">
            About the event
          </h2>
          <Fl label={<>Title{star}</>} error={errors.title}>
            <input type="text" value={e.title} onChange={(ev) => up({ title: ev.target.value })} className={field} {...invalid('title')} />
          </Fl>
          <Fl label={<>Short summary{star}</>} hint="One or two sentences. Shown under the title." error={errors.summary}>
            <textarea rows={2} value={e.summary} onChange={(ev) => up({ summary: ev.target.value })} className={area} {...invalid('summary')} />
          </Fl>
          <Fl label={<>Full text{optional}</>} hint="Leave an empty line between paragraphs. After the event, add how it went.">
            <textarea rows={7} value={e.body ?? ''} onChange={(ev) => up({ body: ev.target.value || undefined })} className={area} />
          </Fl>
        </section>

        <section aria-labelledby="s-when" className={sec}>
          <h2 id="s-when" className="text-2xl">
            When and where
          </h2>
          <div className="grid gap-5 sm:grid-cols-3">
            <Fl label={<>Starts on{star}</>} error={errors.startsOn}>
              <input type="date" value={e.startsOn} onChange={(ev) => up({ startsOn: ev.target.value })} className={field} {...invalid('startsOn')} />
            </Fl>
            <Fl label={<>Ends on{optional}</>} error={errors.endsOn}>
              <input type="date" min={e.startsOn || undefined} value={e.endsOn ?? ''} onChange={(ev) => up({ endsOn: ev.target.value || undefined })} className={field} {...invalid('endsOn')} />
            </Fl>
            <Fl label={<>Time{optional}</>}>
              <input type="text" placeholder="e.g. 10.00 to 15.00" value={e.time ?? ''} onChange={(ev) => up({ time: ev.target.value || undefined })} className={field} />
            </Fl>
          </div>
          <Fl label={<>Place{star}</>} error={errors.place}>
            <input type="text" placeholder="Venue and city" value={e.place} onChange={(ev) => up({ place: ev.target.value })} className={field} {...invalid('place')} />
          </Fl>
          <Fl label={<>Google Maps link{optional}</>} error={errors.mapUrl}>
            <input type="url" placeholder="https://" value={e.mapUrl ?? ''} onChange={(ev) => up({ mapUrl: ev.target.value || undefined })} className={field} {...invalid('mapUrl')} />
          </Fl>
        </section>

        <section aria-labelledby="s-photos" className={sec}>
          <div className="flex flex-col gap-1.5">
            <h2 id="s-photos" className="text-2xl">
              Photos
            </h2>
            <p className="text-[13px] text-ash">Use your own photos. The description is read aloud to people who can’t see the photo.</p>
          </div>
          <div className="flex flex-col gap-3">
            <span className="text-sm font-semibold">Cover{star}</span>
            {e.cover && (
              <PhotoRow
                photo={e.cover}
                label="Cover"
                onAlt={(alt) => up({ cover: { ...e.cover!, alt: alt || undefined } })}
                onRemove={() => up({ cover: undefined })}
              />
            )}
            <Upload
              id="f-cover"
              label={e.cover ? 'Replace the cover' : 'Add a cover photo'}
              disabled={!!busy}
              invalid={!!errors.cover}
              onFiles={(files) => addPhotos(files.slice(0, 1), (cover) => up({ cover }))}
            />
            {errors.cover && <Problem text={errors.cover} />}
          </div>
          <div className="flex flex-col gap-3">
            <span className="text-sm font-semibold">
              More photos <span className="font-normal text-ash">({e.photos.length} of {MAX_PHOTOS})</span>
            </span>
            {e.photos.map((p, i) => (
              <PhotoRow key={p.id} photo={p} label={`Photo ${i + 1}`} onAlt={(alt) => upPhoto(p.id, alt)} onRemove={() => up({ photos: e.photos.filter((x) => x.id !== p.id) })} />
            ))}
            {e.photos.length < MAX_PHOTOS && (
              <Upload
                label="Add photos"
                multiple
                disabled={!!busy}
                onFiles={(files) => {
                  const room = MAX_PHOTOS - e.photos.length
                  addPhotos(files.slice(0, room), (p) => setEvent((x) => ({ ...x, photos: [...x.photos, p] }))).then(() => {
                    if (files.length > room) setPhotoError(`Only ${plural(room, 'photo')} could be added. ${MAX_PHOTOS} is the most.`)
                  })
                }}
              />
            )}
          </div>
          <div aria-live="polite">
            {busy === 'photo' && <p className="text-sm text-ink-2">Uploading…</p>}
            {photoError && <Problem text={photoError} />}
          </div>
        </section>

        {baseline.slug && (
          <section aria-label="Delete" className="flex items-center justify-between gap-3 rounded-[4px] border px-5 py-5 md:px-6">
            <span className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold">Delete this event</span>
              <span className="text-[13px] text-ash">Its photos are deleted too.</span>
            </span>
            <button type="button" aria-haspopup="dialog" disabled={!!busy} onClick={() => setConfirm(true)} className={cn(btnGhost, 'border-cherry text-cherry')}>
              Delete
            </button>
          </section>
        )}
      </div>

      <div data-save-bar className="sticky bottom-0 z-20 mt-auto pb-[max(12px,env(safe-area-inset-bottom))] md:pb-6">
        <div className={cn(floatBar, 'gap-y-2 py-3 md:py-3.5')}>
          <span role="status" className={cn('flex items-center gap-2 text-sm', dirty ? 'text-cherry' : 'text-ink-2')}>
            <span className={cn('size-2 shrink-0 rounded-full', dirty ? 'bg-cherry' : 'bg-line-strong')} />
            {failed ? `Not saved. ${failed}` : Object.keys(errors).length ? `${plural(Object.keys(errors).length, 'field')} to fix` : dirty ? 'Unsaved changes' : baseline.slug ? 'All changes saved' : 'Nothing entered yet'}
          </span>
          <span className="flex flex-1 justify-end gap-2.5 max-md:basis-full max-md:[&>*]:min-h-12 max-md:[&>*]:flex-1">
            <button type="button" disabled={!!busy} onClick={() => save('draft')} className={btnGhost}>
              {live ? 'Move to draft' : 'Save draft'}
            </button>
            <button type="button" disabled={!!busy} onClick={() => save('live')} className={btnInk}>
              {live ? 'Save changes' : 'Publish'}
            </button>
          </span>
        </div>
      </div>

      <ConfirmDialog
        open={confirm}
        title={`Delete ${name}?`}
        body={`The event and its photos are deleted for good.${live ? ' To take it off the shop for now, move it to draft instead.' : ''}`}
        ok="Delete event"
        onClose={() => setConfirm(false)}
        onOk={remove}
      />
      <LeaveGuard when={dirty} text={`Your changes to ${name} aren’t saved yet. If you leave, they’re lost.`} />
    </div>
  )
}

function Problem({ text }: { text: string }) {
  return (
    <p className="flex items-center gap-1.5 text-[13px] text-cherry">
      <TriangleAlert className="size-4 shrink-0" />
      {text}
    </p>
  )
}

function PhotoRow({ photo, label, onAlt, onRemove }: { photo: EventPhoto; label: string; onAlt: (alt: string) => void; onRemove: () => void }) {
  return (
    <div className="flex items-center gap-3 rounded-[4px] border p-2.5">
      <img src={photoUrl(photo.id)} alt={photo.alt ?? label} className="size-20 shrink-0 rounded-[4px] bg-sand object-cover" />
      <label className="flex min-w-0 flex-1 flex-col gap-1.5 text-[13px] font-semibold">
        <span>
          {label} description{optional}
        </span>
        <input type="text" value={photo.alt ?? ''} onChange={(e) => onAlt(e.target.value)} className={cn(field, 'h-11')} />
      </label>
      <button type="button" aria-label={`Remove ${label.toLowerCase()}`} onClick={onRemove} className="flex size-11 shrink-0 items-center justify-center rounded-[4px] text-ink-2 hover:bg-sand">
        <X className="size-4" />
      </button>
    </div>
  )
}

function Upload({ id, label, multiple, disabled, invalid, onFiles }: { id?: string; label: string; multiple?: boolean; disabled: boolean; invalid?: boolean; onFiles: (files: File[]) => void }) {
  return (
    <label
      className={cn(
        'flex min-h-16 cursor-pointer items-center justify-center gap-2.5 rounded-[4px] border border-dashed border-ash bg-stone px-4 text-sm font-semibold focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink',
        disabled && 'cursor-default opacity-50',
        invalid && 'border-2 border-cherry',
      )}
    >
      <ImagePlus aria-hidden className="size-5 text-ink-2" />
      {label}
      <input
        id={id}
        type="file"
        accept="image/*"
        multiple={multiple}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        className="sr-only"
        onChange={(e) => {
          const files = [...(e.target.files ?? [])]
          e.target.value = ''
          onFiles(files)
        }}
      />
    </label>
  )
}
