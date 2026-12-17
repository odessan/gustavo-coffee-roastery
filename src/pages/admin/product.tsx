import { useEffect, useRef, useState, type ReactNode } from 'react'
import { PageLoad } from '@/components/admin/form-parts'
import { Link, useNavigate, useNavigation, useParams } from 'react-router'
import { getSettings } from '@/api/admin'
import { ApiError } from '@/api/http'
import { Check, ChevronLeft, ImagePlus, Plus, TriangleAlert, X } from 'lucide-react'
import { ConfirmDialog } from '@/components/admin/confirm-dialog'
import { Select } from '@/components/admin/select'
import { useAdminProducts } from '@/components/admin/products-provider'
import { LeaveGuard } from '@/components/common/leave-guard'
import { btnGhost, btnInk, btnSaved, fieldClass, floatBar, grindShort, money, moneyText, parseMoney, pillBtn, plural } from '@/lib/admin'
import { BASES, composeProcess, parseProcess, ROAST_SHORT, ROAST_TONE, ROASTS, SIZES, slugify, STATUS_HINT, STATUS_TEXT } from '@/lib/admin-products'
import { useAdminTitle } from '@/lib/admin-route'
import { RECIPE_FIELDS, RECIPE_METHODS } from '@/lib/brew'
import { FLAVORS, PROFILE_AXES } from '@/lib/flavors'
import { formatIDR, salePrice } from '@/lib/format'
import { useBack } from '@/lib/nav'
import { useMedia } from '@/lib/use-media'
import { cn } from '@/lib/utils'
import type { AdminProduct, BrewMethod, BrewRecipe, BrewRecipes, FlavorFamily, FlavorProfile, Grind, ProductStatus, Size } from '@/types'

type SizeForm = { on: boolean; price: string; stock: string }

interface Form {
  name: string
  category: string
  slug: string
  description: string
  country: string
  region: string
  altitude: string
  variety: string
  producer: string
  harvest: string
  base: string
  coferment: boolean
  infused: boolean
  roast: string
  roastedOn: string
  notes: string[]
  flavorFamilies: FlavorFamily[]
  profile: FlavorProfile
  recipes: BrewRecipes
  sizes: Record<Size, SizeForm>
  discount: string
  listed: Size
  grinds: Grind[]
  status: ProductStatus
  isNew: boolean
  lowStockEmail: boolean
  lowStockAlert: string
  image?: string
}

const GRINDS: Grind[] = ['whole-bean', 'coarse', 'medium', 'fine']
const COUNTRIES = ['Indonesia', 'Ethiopia']
function toForm(p?: AdminProduct): Form {
  const proc = parseProcess(p?.process ?? '')
  return {
    name: p?.name ?? '',
    category: p?.category ?? '',
    slug: p?.slug ?? '',
    description: p?.description ?? '',
    country: p?.country ?? 'Indonesia',
    region: p?.region ?? '',
    altitude: p?.altitude ?? '',
    variety: p?.variety ?? '',
    producer: p?.producer ?? '',
    harvest: p?.harvest ?? '',
    ...proc,
    roast: p?.roast ?? '',
    roastedOn: p?.roastedOn ?? '',
    notes: p?.notes ?? [],
    flavorFamilies: p?.flavorFamilies ?? [],
    profile: p?.profile ?? {},
    recipes: p?.recipes ?? {},
    sizes: Object.fromEntries(
      SIZES.map((s) => {
        const z = p?.sizes[s] ?? { on: s === '200g' }
        return [s, { on: z.on, price: moneyText(z.price), stock: z.stock === undefined ? '' : String(z.stock) }]
      }),
    ) as Form['sizes'],
    discount: p?.discount === undefined ? '' : String(p.discount),
    listed: p?.listed ?? '200g',
    grinds: p?.grinds ?? GRINDS,
    status: p?.status ?? 'draft',
    isNew: p?.isNew ?? false,
    lowStockEmail: p?.lowStockEmail ?? true,
    lowStockAlert: String(p?.lowStockAlert ?? 10),
    image: p?.image,
  }
}

function toProduct(f: Form): AdminProduct {
  const { base, coferment, infused, sizes, discount, lowStockAlert, ...rest } = f
  return {
    ...rest,
    name: f.name.trim(),
    process: composeProcess({ base, coferment, infused }),
    sizes: Object.fromEntries(
      SIZES.map((s) => [s, { on: sizes[s].on, price: parseMoney(sizes[s].price), stock: parseMoney(sizes[s].stock) }]),
    ) as AdminProduct['sizes'],
    discount: discount === '' ? undefined : Number(discount),
    lowStockAlert: parseMoney(lowStockAlert),
  }
}

async function readLabel(file: File) {
  const bmp = await createImageBitmap(file)
  const k = Math.min(1, 800 / Math.max(bmp.width, bmp.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bmp.width * k)
  canvas.height = Math.round(bmp.height * k)
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/webp', 0.85)
}

export function ProductFormPage() {
  const { slug } = useParams()
  const { products, loadError, retry } = useAdminProducts()
  const navigation = useNavigation()
  const product = products?.find((p) => p.slug === slug)
  useAdminTitle(product?.name ?? (slug ? 'Edit coffee' : 'Add coffee'))
  if (!products) return <PageLoad error={loadError} onRetry={retry} />
  if (slug && !product && navigation.state !== 'idle') return null
  if (slug && !product)
    return (
      <div className="mx-auto flex max-w-[560px] flex-col items-start gap-4 px-6 pt-16 pb-30">
        <h1 className="text-4xl">Coffee not found</h1>
        <p className="text-ink-2">There is no coffee at /coffee/{slug}. It may have been deleted or renamed.</p>
        <Link to="/products" className={btnInk}>
          All products
        </Link>
      </div>
    )
  return <ProductForm key={slug ?? 'new'} product={product} products={products} />
}

type Mode = 'save' | 'draft' | 'publish'

const star = (
  <span aria-hidden="true" className="text-cherry">
    {' '}*
  </span>
)
const optional = <span className="font-normal text-ash"> (optional)</span>
const card = 'flex flex-col rounded-[4px] border bg-paper'
const sec = cn(card, 'gap-6 p-5 md:p-8')
const field = cn(fieldClass, 'w-full border')
const errText = 'flex items-center gap-1.5 text-[13px] text-cherry'

function ProductForm({ product, products }: { product?: AdminProduct; products: AdminProduct[] }) {
  const { save, remove, notify, categories } = useAdminProducts()
  const navigate = useNavigate()
  const back = useBack('/products')
  const wide = useMedia('(min-width: 768px)')
  const [baseline, setBaseline] = useState(() => toForm(product))
  const [f, setForm] = useState(baseline)
  const [draft, setDraft] = useState('')
  const [tried, setTried] = useState<Mode>()
  const [attempt, setAttempt] = useState(0)
  const [failed, setFailed] = useState<Mode>()
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<Mode>()
  const [confirm, setConfirm] = useState<'discard' | 'delete'>()
  const [imgError, setImgError] = useState('')
  const [failReason, setFailReason] = useState('')
  const [discount, setDiscount] = useState(0)

  useEffect(() => {
    getSettings().then((s) => setDiscount(s.discount), () => {})
  }, [])
  const summary = useRef<HTMLDivElement>(null)

  const up = (patch: Partial<Form>) => setForm((x) => ({ ...x, ...patch }))
  const upSize = (s: Size, patch: Partial<SizeForm>) => setForm((x) => ({ ...x, sizes: { ...x.sizes, [s]: { ...x.sizes[s], ...patch } } }))
  const upRecipe = (m: BrewMethod, k: keyof BrewRecipe, v: string) =>
    setForm((x) => {
      const r = { ...x.recipes[m], [k]: v || undefined }
      return { ...x, recipes: { ...x.recipes, [m]: Object.values(r).some(Boolean) ? r : undefined } }
    })
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

  const dirty = JSON.stringify(f) !== JSON.stringify(baseline)
  const draftMode = baseline.status === 'draft'
  const saved = !!product
  const name = f.name.trim() || 'this coffee'
  const slug = slugify(f.slug || f.name)
  const slugTaken = !!slug && (slug === 'new' || products.some((p) => p.slug === slug && p.slug !== product?.slug))
  const process = composeProcess(f)
  const hasPrice = (s: Size) => f.sizes[s].on && (parseMoney(f.sizes[s].price) ?? 0) > 0
  const unpriced = SIZES.filter((s) => f.sizes[s].on && !hasPrice(s))

  const required: [string, string, boolean, string][] = [
    ['name', 'Product name', !f.name.trim(), 'f-name'],
    ['slug', 'Web address', slugTaken, 'f-slug'],
    ['category', 'Category', !f.category, 'f-cat'],
    ['desc', 'Description', !f.description.trim(), 'f-desc'],
    ['process', 'Processing method', !f.base && (f.coferment || f.infused), 'f-proc'],
    ['roast', 'Roast level', !f.roast, 'f-roast'],
    ['notes', 'At least one tasting note', !f.notes.length, 'note-in'],
    ['fams', 'Flavour family', !f.flavorFamilies.length, 'f-fam'],
    ['price', 'A price for the listed (From) size', !hasPrice(f.listed), 'f-sizes'],
    ['image', 'Main image: the label', !f.image, 'f-img'],
  ]
  const goesLive = (mode: Mode) => mode === 'publish' || (mode === 'save' && f.status === 'live')
  const checks = (mode: Mode) => required.filter(([key, , bad]) => bad && (mode === 'publish' || key === 'name' || key === 'slug' || key === 'process' || (key === 'price' && goesLive(mode))))
  const missing = tried ? checks(tried) : []
  const err = (key: string) => missing.some(([k]) => k === key)

  useEffect(() => {
    if (attempt) summary.current?.focus()
  }, [attempt])

  useEffect(() => {
    if (!done) return
    const t = setTimeout(() => setDone(undefined), 2000)
    return () => clearTimeout(t)
  }, [done])
  const justSaved = dirty ? undefined : done
  const showBar = dirty || !!failed || !!justSaved || baseline.status === 'draft'

  async function commit(mode: Mode) {
    if (busy) return
    if (checks(mode).length) {
      setTried(mode)
      setAttempt((a) => a + 1)
      return
    }
    const status: ProductStatus = mode === 'publish' ? 'live' : mode === 'draft' ? 'draft' : f.status
    const next = { ...f, slug, status }
    setBusy(true)
    try {
      await save(toProduct(next), product?.slug)
    } catch (e) {
      setFailReason(e instanceof ApiError ? e.message : '')
      setFailed(mode)
      return
    } finally {
      setBusy(false)
    }
    setTried(undefined)
    setFailed(undefined)
    setForm(next)
    setBaseline(next)
    if (mode !== 'publish' && product?.slug === slug) setDone(mode)
    else notify(mode === 'publish' ? `${next.name.trim()} is live on the shop` : mode === 'draft' ? `${next.name.trim()} saved as a draft` : `${next.name.trim()} saved`)
    if (product?.slug !== slug) navigate(`/products/${slug}`, { replace: true, state: { skipGuard: true } })
  }

  const go = (id: string) => {
    const el = document.getElementById(id)
    el?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    el?.focus({ preventScroll: true })
  }

  const errorFor = (key: string, text: string) =>
    err(key) && (
      <span id={`e-${key}`} className={errText}>
        <TriangleAlert className="size-3.5 shrink-0" />
        {text}
      </span>
    )
  const invalid = (key: string) => ({ 'aria-invalid': err(key) || undefined, 'aria-describedby': err(key) ? `e-${key}` : undefined })
  const req = draftMode ? star : null

  const addNote = () => {
    const v = draft.trim()
    if (v && f.notes.length < 4 && !f.notes.includes(v)) up({ notes: [...f.notes, v] })
    setDraft('')
  }

  const pickImage = async (file?: File) => {
    if (!file) return
    if (!file.type.startsWith('image/')) return setImgError('That file isn’t an image. Use JPG, PNG or WebP.')
    if (file.size > 5 * 1024 * 1024) return setImgError('That image is over 5 MB.')
    setImgError('')
    try {
      up({ image: await readLabel(file) })
    } catch {
      setImgError('That image couldn’t be read. Try another file.')
    }
  }

  const header = wide ? (
    <header className="flex flex-col gap-3.5">
      <Link
        to="/products"
        onClick={(e) => {
          e.preventDefault()
          back()
        }}
        className="inline-flex min-h-11 items-center gap-2 self-start text-sm font-medium text-ink-2 hover:text-ink"
      >
        <ChevronLeft className="size-[18px]" />
        All products
      </Link>
      <TitleRow f={f} saved={saved} big />
    </header>
  ) : (
    <TitleRow f={f} saved={saved} />
  )

  const basics = (
    <section aria-labelledby="s1" className={sec}>
      <h2 id="s1" className="text-2xl">
        Basics
      </h2>
      <div className="grid gap-5 @min-[540px]:grid-cols-2">
        <Fl label={<>Product name{req}</>} error={errorFor('name', 'Name the coffee.')}>
          <input id="f-name" type="text" placeholder="As on the label, e.g. the lot name" value={f.name} onChange={(e) => up({ name: e.target.value })} className={field} {...invalid('name')} />
        </Fl>
        <Fl label={<>Category{req}</>} error={errorFor('category', 'Pick a category.')}>
          <Select block id="f-cat" value={f.category} onChange={(e) => up({ category: e.target.value })} className={field} {...invalid('category')}>
            <option value="">Choose a category</option>
            {categories?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </Fl>
      </div>
      <Fl label="Web address" error={errorFor('slug', 'Another coffee already uses this web address. Pick another.')}>
        <span className={cn('flex overflow-hidden rounded-[4px] border border-line-strong bg-paper focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink', err('slug') && 'border-2 border-cherry')}>
          <span className="flex items-center border-r border-line-strong bg-sand px-3 font-mono text-[13px] whitespace-nowrap text-ink-2">…/coffee/</span>
          <input
            id="f-slug"
            type="text"
            value={f.slug}
            placeholder={slugify(f.name) || 'made-from-the-name'}
            onChange={(e) => up({ slug: e.target.value })}
            className="h-12 min-w-0 flex-1 bg-transparent px-3.5 text-base outline-none"
            {...invalid('slug')}
          />
        </span>
      </Fl>
      <Fl label={<>Description{req}</>} hint="Shown under the name on the product page. Taste before price." error={errorFor('desc', 'Add a line on how it tastes.')}>
        <textarea
          id="f-desc"
          rows={4}
          placeholder="What will it taste like? One or two sentences, in Gustavo’s voice."
          value={f.description}
          onChange={(e) => up({ description: e.target.value })}
          className={cn(field, 'h-auto min-h-26 resize-y py-3 leading-relaxed')}
          {...invalid('desc')}
        />
      </Fl>
    </section>
  )

  const originSec = (
    <section aria-labelledby="s2" className={sec}>
      <div className="flex flex-col gap-1.5">
        <h2 id="s2" className="text-2xl">
          Origin
        </h2>
        <p className="text-[13px] text-ash">Name the region, not only the country: Kerinci, Gedeo, Central Aceh. For a blend, leave these empty.</p>
      </div>
      <div className="grid gap-5 @min-[540px]:grid-cols-3">
        <Fl label={<>Country{optional}</>}>
          <input type="text" list="countries" value={f.country} onChange={(e) => up({ country: e.target.value })} className={field} />
          <datalist id="countries">
            {COUNTRIES.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </Fl>
        <Fl label={<>Region{optional}</>}>
          <input id="f-region" type="text" placeholder="e.g. Kerinci" value={f.region} onChange={(e) => up({ region: e.target.value })} className={field} />
        </Fl>
        <Fl label={<>Altitude{optional}</>}>
          <input type="text" placeholder="[MASL]" value={f.altitude} onChange={(e) => up({ altitude: e.target.value })} className={field} />
        </Fl>
        <Fl label={<>Variety{optional}</>}>
          <input type="text" placeholder="[Variety]" value={f.variety} onChange={(e) => up({ variety: e.target.value })} className={field} />
        </Fl>
        <Fl label={<>Producer{optional}</>}>
          <input type="text" placeholder="[Producer]" value={f.producer} onChange={(e) => up({ producer: e.target.value })} className={field} />
        </Fl>
        <Fl label={<>Harvest{optional}</>}>
          <input type="text" placeholder="[Harvest]" value={f.harvest} onChange={(e) => up({ harvest: e.target.value })} className={field} />
        </Fl>
      </div>
      <p className="text-[13px] text-ash">Empty optional fields are hidden on the shop, never guessed.</p>
    </section>
  )

  const roastIndex = ROASTS.indexOf(f.roast)
  const processSec = (
    <section aria-labelledby="s3" className={cn(sec, 'gap-7')}>
      <h2 id="s3" className="text-2xl">
        Process and roast
      </h2>
      <div className="flex flex-col gap-3">
        <span id="proc-l" className="text-sm font-semibold">
          Processing method{optional}
        </span>
        <div id="f-proc" tabIndex={-1} role="group" aria-labelledby="proc-l" aria-describedby={err('process') ? 'e-process' : undefined} className="flex flex-wrap gap-2">
          {BASES.map((b) => (
            <button key={b} type="button" aria-pressed={f.base === b} onClick={() => up({ base: f.base === b ? '' : b })} className={pillBtn}>
              {b}
            </button>
          ))}
        </div>
        {errorFor('process', 'Pick a method, or untick Co-ferment and Infused.')}
        <div role="group" aria-label="Extra steps" className="flex flex-wrap gap-x-4">
          {(
            [
              ['coferment', 'Co-ferment'],
              ['infused', 'Infused'],
            ] as const
          ).map(([k, label]) => (
            <label key={k} className="inline-flex min-h-11 items-center gap-2.5 text-sm">
              <input type="checkbox" checked={f[k]} onChange={() => up({ [k]: !f[k] })} className="size-5 accent-ink" />
              {label}
            </label>
          ))}
        </div>
        <div role="status" className="flex items-center gap-3 rounded-[4px] bg-stone px-4 py-3">
          <span className="text-sm text-ink-2">On the label</span>
          <span className="font-mono text-sm font-medium">{process || (f.coferment || f.infused ? '[Pick a method]' : 'Not shown')}</span>
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <span id="roast-l" className="text-sm font-semibold">
            Roast level{req}
          </span>
          <span className="font-mono text-[13px]">{f.roast || 'Not set'}</span>
        </div>
        <div id="f-roast" tabIndex={-1} role="group" aria-labelledby="roast-l" aria-describedby={err('roast') ? 'e-roast' : undefined} className="grid grid-cols-5 gap-2">
          {ROASTS.map((r, i) => (
            <button
              key={r}
              type="button"
              aria-pressed={roastIndex === i}
              aria-label={wide ? undefined : r}
              onClick={() => up({ roast: r })}
              className={cn(
                'flex min-h-23 flex-col items-center justify-center gap-2.5 rounded-[4px] border px-1.5 py-3 text-ink',
                roastIndex === i ? 'border-2 border-ink bg-paper' : 'border-line bg-stone hover:bg-sand',
              )}
            >
              <span className={cn('size-7 rounded-full shadow-[inset_0_0_0_1px] shadow-ink/12', ROAST_TONE[i])} />
              <span aria-hidden={!wide} className="text-center text-xs leading-tight font-medium md:text-[13px]">
                {wide ? r : ROAST_SHORT[i]}
              </span>
            </button>
          ))}
        </div>
        {errorFor('roast', 'Pick a roast level.')}
      </div>
      <Fl label={<>Roasted on{optional}</>} hint="Shown on the coffee’s lot card. Update it with each batch.">
        <input type="text" placeholder="[Batch date]" value={f.roastedOn} onChange={(e) => up({ roastedOn: e.target.value })} className={cn(field, '@min-[540px]:max-w-[260px]')} />
      </Fl>
    </section>
  )

  const tasteSec = (
    <section aria-labelledby="s4" className={cn(sec, 'gap-7')}>
      <h2 id="s4" className="text-2xl">
        Taste
      </h2>
      <div className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor="note-in" className="text-sm font-semibold">
            Tasting notes{req}
          </label>
          <span aria-live="polite" className="text-[13px] text-ash">
            {f.notes.length >= 4 ? '4 of 4. Remove one to add another.' : `${f.notes.length} of 4, shown on cards in this order`}
          </span>
        </div>
        <div className={cn('flex min-h-15 flex-wrap items-center gap-2 rounded-[4px] border border-line-strong bg-paper p-2 has-[#note-in:focus-visible]:outline-2 has-[#note-in:focus-visible]:outline-offset-2 has-[#note-in:focus-visible]:outline-ink', err('notes') && 'border-2 border-cherry')}>
          {f.notes.map((n) => (
            <span key={n} className="inline-flex items-center rounded-full bg-sand pl-3.5 text-sm font-medium">
              {n}
              <button type="button" aria-label={`Remove ${n}`} onClick={() => up({ notes: f.notes.filter((x) => x !== n) })} className="flex size-11 items-center justify-center rounded-full text-ink-2">
                <X className="size-3.5" />
              </button>
            </span>
          ))}
          <input
            id="note-in"
            type="text"
            enterKeyHint="done"
            placeholder={f.notes.length >= 4 ? 'Four notes is the most' : 'Add a note, then press Enter'}
            disabled={f.notes.length >= 4}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return
              e.preventDefault()
              addNote()
            }}
            className="min-h-11 min-w-0 flex-[1_1_160px] bg-transparent px-2 text-base outline-none placeholder:text-ash"
            {...invalid('notes')}
          />
        </div>
        {errorFor('notes', 'Add at least one note, then press Enter.')}
      </div>
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <span id="fam-l" className="text-sm font-semibold">
            Flavour family{req}
          </span>
          <span className="text-[13px] text-ash">Drives the shop filters and “Find your coffee”. Pick one or two.</span>
        </div>
        <div id="f-fam" tabIndex={-1} role="group" aria-labelledby="fam-l" aria-describedby={err('fams') ? 'e-fams' : undefined} className="flex flex-wrap gap-2">
          {FLAVORS.map((x) => {
            const on = f.flavorFamilies.includes(x.family)
            return (
              <button
                key={x.family}
                type="button"
                aria-pressed={on}
                onClick={() => up({ flavorFamilies: toggle(f.flavorFamilies, x.family) })}
                className={cn('inline-flex min-h-11 items-center gap-2 rounded-full border pr-4 pl-3 text-sm font-medium text-ink', on ? cn(x.bg, 'border-ink') : 'border-line-strong bg-paper hover:bg-sand')}
              >
                <span className={cn('size-3.5 rounded-full shadow-[inset_0_0_0_1px] shadow-ink/20', x.bg)} />
                {x.label}
              </button>
            )
          })}
        </div>
        {errorFor('fams', 'Pick one or two families.')}
      </div>
      <div className="flex flex-col gap-4">
        <span className="text-sm font-semibold">
          Flavour profile <span className="font-normal text-ash">(set after cupping)</span>
        </span>
        <div className="grid gap-5 @min-[540px]:grid-cols-3">
          {PROFILE_AXES.map(([k, label, lo, hi]) => {
            const v = f.profile[k]
            return (
              <label key={k} className="flex flex-col gap-1">
                <span className="flex justify-between text-sm">
                  <span>{label}</span>
                  <span className="font-mono text-[13px]">{v === undefined ? 'Not set' : `${v} / 5`}</span>
                </span>
                <input
                  type="range"
                  min={1}
                  max={5}
                  step={1}
                  value={v ?? 3}
                  aria-valuetext={v === undefined ? 'Not set' : `${v} of 5, ${v <= 2 ? `towards ${lo}` : v >= 4 ? `towards ${hi}` : 'in the middle'}`}
                  onChange={(e) => up({ profile: { ...f.profile, [k]: Number(e.target.value) } })}
                  className={cn('h-11 w-full accent-ink', v === undefined && 'opacity-40')}
                />
                <span className="flex justify-between text-[13px] text-ash">
                  <span>{lo}</span>
                  <span>{hi}</span>
                </span>
              </label>
            )
          })}
        </div>
      </div>
    </section>
  )

  const recipesSec = (
    <section aria-labelledby="s-brew" className={cn(sec, 'gap-7')}>
      <div className="flex flex-col gap-1.5">
        <h2 id="s-brew" className="text-2xl">
          Brew recipes
        </h2>
        <p className="text-[13px] text-ash">Shown under “Our recipe” on the coffee’s page. Fill in only what the roastery has dialled in.</p>
      </div>
      {RECIPE_METHODS.map((m) => (
        <fieldset key={m} className="flex flex-col gap-3">
          <legend className="pb-3 text-sm font-semibold">
            {m}
            {optional}
          </legend>
          <div className="grid grid-cols-2 gap-4 @min-[540px]:grid-cols-3">
            {RECIPE_FIELDS.map(([k, label]) => (
              <Fl key={k} label={label}>
                <input type="text" value={f.recipes[m]?.[k] ?? ''} onChange={(e) => upRecipe(m, k, e.target.value)} className={cn(field, 'font-mono')} />
              </Fl>
            ))}
          </div>
        </fieldset>
      ))}
    </section>
  )

  const sizeWarning = (s: Size) =>
    (saved || tried) &&
    f.sizes[s].on &&
    !f.sizes[s].price.trim() && (
      <p className={cn(errText, wide && 'pl-[108px]')}>
        <TriangleAlert className="size-3.5 shrink-0" />
        {s} is ticked but has no price, so it stays off the shop. Set one or untick the size.
      </p>
    )
  const moneyBox = 'flex overflow-hidden rounded-[4px] border border-line-strong bg-paper focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink'
  const rp = <span className="flex items-center border-r border-line bg-stone px-2.5 font-mono text-[13px] text-ink-2">Rp</span>
  const inner = 'h-11 min-w-0 flex-1 bg-transparent px-3 font-mono text-sm outline-none placeholder:text-ash'
  const sizeCols = 'grid grid-cols-[96px_minmax(120px,1.4fr)_minmax(96px,1fr)_88px] items-center gap-3'

  const sizesSec = (
    <section aria-labelledby="s5" className={cn(sec, 'gap-5')}>
      <div className="flex flex-col gap-1.5">
        <h2 id="s5" className="text-2xl">
          Price and sizes
        </h2>
        <p className="text-[13px] text-ash">
          {draftMode && <>The listed size needs a price{star}. </>}The shop shows the listed size as “from Rp …”. A size without a price stays off the shop. Enter the regular price: the shop takes off the discount set in Settings and shows this price struck through.
        </p>
      </div>
      <div id="f-sizes" tabIndex={-1} aria-describedby={err('price') ? 'e-price' : undefined} className="flex flex-col">
        {wide && (
          <div aria-hidden="true" className={cn(sizeCols, 'label border-b pb-2.5')}>
            <span>Size</span>
            <span>Price</span>
            <span>Stock</span>
            <span>Listed</span>
          </div>
        )}
        {SIZES.map((s) => {
          const z = f.sizes[s]
          const missing = (saved || tried) && z.on && !hasPrice(s)
          const price = (
            <span className={cn(moneyBox, missing && 'border-2 border-cherry')}>
              {wide && rp}
              <input inputMode="numeric" placeholder="Set price" aria-label={wide ? `${s} price` : undefined} value={z.price} onChange={(e) => upSize(s, { price: money(e, z.price) })} aria-invalid={missing || undefined} className={inner} />
            </span>
          )
          const stock = (
            <input inputMode="numeric" placeholder="[Stock]" aria-label={wide ? `${s} bags in stock` : undefined} value={z.stock} onChange={(e) => /^\d*$/.test(e.target.value) && upSize(s, { stock: e.target.value })} className={cn(field, 'h-11 w-full px-3 font-mono text-sm md:text-sm')} />
          )
          const tick = (
            <label className="flex min-h-11 items-center gap-2.5 font-semibold">
              <input type="checkbox" checked={z.on} onChange={() => setForm((x) => {
                const sizes = { ...x.sizes, [s]: { ...x.sizes[s], on: !x.sizes[s].on } }
                const listed = sizes[x.listed].on ? x.listed : (SIZES.find((o) => sizes[o].on) ?? x.listed)
                return { ...x, sizes, listed }
              })} className="size-5 accent-ink" />
              <span className="font-mono text-sm">{s}</span>
              <span className="sr-only">on sale</span>
            </label>
          )
          const listed = (
            <label className="flex min-h-11 items-center gap-2 text-[13px] text-ink-2">
              <input type="radio" name="listed" checked={f.listed === s} disabled={!z.on} onChange={() => up({ listed: s })} className="size-5 accent-ink" />
              <span className="sr-only">List the {s} price as “from”</span>
              <span aria-hidden="true">{f.listed === s ? 'From' : ''}</span>
            </label>
          )
          return wide ? (
            <div key={s} className="flex flex-col gap-2 border-b border-sand py-3">
              <div className={cn(sizeCols, !z.on && 'opacity-50')}>
                {tick}
                {price}
                {stock}
                {listed}
              </div>
              {sizeWarning(s)}
            </div>
          ) : (
            <div key={s} className="flex flex-col gap-2.5 border-b border-sand py-3.5">
              <div className="flex items-center justify-between">
                {tick}
                {listed}
              </div>
              <div className={cn('grid grid-cols-[1fr_88px] gap-2', !z.on && 'opacity-50')}>
                <label className="flex min-w-0 flex-col gap-1.5 text-[13px] font-semibold">
                  Price, Rp
                  {price}
                </label>
                <label className="flex min-w-0 flex-col gap-1.5 text-[13px] font-semibold">
                  Stock
                  {stock}
                </label>
              </div>
              {sizeWarning(s)}
            </div>
          )
        })}
        {errorFor('price', 'Set a price for at least one size.')}
      </div>
      <label className="flex flex-col gap-2">
        <span className="text-sm font-semibold">Discount, %</span>
        <input inputMode="numeric" placeholder={String(discount)} value={f.discount} onChange={(e) => /^\d{0,2}$/.test(e.target.value) && up({ discount: e.target.value })} className={cn(field, 'w-24 font-mono')} />
        <span className="text-[13px] text-ash">Empty uses the store discount from Settings ({discount}%). 0 sells this coffee at full price. Up to 90.</span>
      </label>
      <fieldset className="flex flex-wrap items-center gap-x-8 gap-y-1">
        <legend className="float-left mr-8 min-h-11 pt-3 text-sm font-semibold">Grind options</legend>
        {GRINDS.map((g) => (
          <label key={g} className="inline-flex min-h-11 items-center gap-2.5 text-sm">
            <input type="checkbox" checked={f.grinds.includes(g)} onChange={() => up({ grinds: toggle(f.grinds, g) })} className="size-5 accent-ink" />
            {grindShort(g)}
          </label>
        ))}
      </fieldset>
    </section>
  )

  const listedPrice = parseMoney(f.sizes[f.listed].price)
  const off = f.discount === '' ? discount : Number(f.discount)
  const preview = (
    <section aria-labelledby="pv" className={cn(card, 'gap-4 p-6')}>
      <div className="flex items-baseline justify-between">
        <h2 id="pv" className="text-xl">
          Shop preview
        </h2>
        <span className="text-[13px] text-ash">Updates as you type</span>
      </div>
      <div className="overflow-hidden rounded-[4px] border bg-stone">
        {f.image ? (
          <img src={f.image} alt={`${f.name} label`} className="aspect-square w-full bg-sand object-contain" />
        ) : (
          <span className="flex aspect-square w-full items-center justify-center border-b border-dashed border-line-strong bg-sand font-mono text-[13px] text-ink-2">[Label image needed]</span>
        )}
        <div className="flex flex-col gap-1.5 p-4.5">
          <span className="label">{[f.region, f.country].filter(Boolean).join(', ') || 'Origin: Not shown'}</span>
          <span className="font-heading text-2xl leading-[1.15] font-semibold tracking-tight">{f.name || 'New coffee'}</span>
          <span className="text-sm text-ink-2">{f.notes.join(', ') || '[Tasting notes]'}</span>
          <span className="text-[13px] text-ash">Process: {process || '[Process]'}</span>
          <div className="flex items-end justify-between pt-2">
            <span className="flex flex-col">
              <span className="font-mono text-[15px] font-medium">{listedPrice !== undefined ? `from ${formatIDR(salePrice(listedPrice, off))}` : '[Price]'}</span>
              {listedPrice !== undefined && off > 0 && <span className="font-mono text-xs text-ash line-through">{formatIDR(listedPrice)}</span>}
            </span>
            <span aria-hidden="true" className="flex size-11 items-center justify-center rounded-full bg-ink text-stone">
              <Plus className="size-5" />
            </span>
          </div>
        </div>
      </div>
    </section>
  )

  const statusSeg = !draftMode && (
    <div className="flex flex-col gap-3">
      <div role="group" aria-label="Status" className="flex gap-0.5 rounded-[4px] bg-sand p-0.5">
        {(['live', 'hidden', 'draft'] as const).map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={f.status === s}
            onClick={() => up({ status: s })}
            className="min-h-11 flex-1 rounded-[3px] px-3 text-sm font-medium text-ink-2 aria-pressed:bg-paper aria-pressed:font-semibold aria-pressed:text-ink aria-pressed:shadow-[0_0_0_1px] aria-pressed:shadow-line"
          >
            {STATUS_TEXT[s]}
          </button>
        ))}
      </div>
      <span className="text-[13px] text-ash">{STATUS_HINT[f.status]}</span>
    </div>
  )
  const draftNote = draftMode && (
    <p className="text-sm text-ink-2">
      New coffees start as drafts that only admins see. <strong className="font-semibold text-ink">Publish</strong> puts it on the shop once the required fields are in.
    </p>
  )

  const availability = (
    <section aria-labelledby="av" className={cn(card, 'gap-5 p-5 md:p-6')}>
      <h2 id="av" className="text-xl">
        Availability
      </h2>
      {wide && (statusSeg || draftNote)}
      <ul className="flex flex-col">
        {(
          [
            ['isNew', 'Mark as New', 'Adds the “New” badge on cards'],
            ['lowStockEmail', 'Email me on low stock', 'Sent to the store admin'],
          ] as const
        ).map(([k, label, hint]) => (
          <li key={k} className="flex items-center justify-between gap-4 border-t border-sand py-3">
            <span className="flex flex-col gap-0.5">
              <span id={`tg-${k}`} className="text-sm font-semibold">
                {label}
              </span>
              <span className="text-[13px] text-ash">{hint}</span>
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={f[k]}
              aria-labelledby={`tg-${k}`}
              onClick={() => up({ [k]: !f[k] })}
              className="relative flex h-11 w-12 shrink-0 items-center justify-center"
            >
              <span className={cn('flex h-6.5 w-11 rounded-full p-[3px] transition-colors duration-150', f[k] ? 'bg-ink' : 'bg-line-strong')}>
                <span className={cn('size-5 rounded-full bg-paper shadow-[0_1px_2px] shadow-ink/25 transition-transform duration-150 motion-reduce:transition-none', f[k] && 'translate-x-[18px]')} />
              </span>
            </button>
          </li>
        ))}
      </ul>
      <label className="flex flex-col gap-2 border-t border-sand pt-4">
        <span className="text-sm font-semibold">Low-stock alert</span>
        <span className="flex items-center gap-2.5">
          <input inputMode="numeric" value={f.lowStockAlert} onChange={(e) => /^\d*$/.test(e.target.value) && up({ lowStockAlert: e.target.value })} className={cn(field, 'w-24 font-mono')} />
          <span className="text-[13px] text-ash">bags or fewer, all sizes together</span>
        </span>
      </label>
    </section>
  )

  const images = (
    <section aria-labelledby="im" className={cn(card, 'gap-4 p-5 md:p-6')}>
      <h2 id="im" className="text-xl">
        Images
      </h2>
      {f.image && (
        <div className="relative">
          <img src={f.image} alt={`${f.name} label, main image`} className="aspect-square w-full rounded-[4px] bg-sand object-contain" />
          <span className="label absolute top-2.5 left-2.5 rounded-full bg-paper px-2.5 py-0.5 text-ink">Main label</span>
        </div>
      )}
      <div className="grid grid-cols-3 gap-2">
        {['bag', 'beans', 'cup'].map((x) => (
          <span key={x} className="flex aspect-square items-center justify-center rounded-[4px] border border-dashed border-line-strong bg-sand p-1.5 text-center font-mono text-[11px] text-ink-2">
            [Photo: {x}]
          </span>
        ))}
      </div>
      <label
        id="f-img"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          pickImage(e.dataTransfer.files[0])
        }}
        className={cn(
          'flex cursor-pointer flex-col items-center gap-2 rounded-[4px] border border-dashed border-ash bg-stone px-4 py-5.5 text-center focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink',
          err('image') && 'border-2 border-cherry',
        )}
      >
        <ImagePlus className="size-6 text-ink-2" />
        <span className="text-sm font-semibold">
          {f.image ? 'Replace the label image: drop it here or ' : <>Main image: the label{req}. Drop it here or </>}
          <span className="text-cherry underline underline-offset-3">browse</span>
        </span>
        <span className="text-[13px] text-ash">Square, JPG, PNG or WebP, up to 5 MB. Labels are never cropped.</span>
        <input type="file" accept="image/*" className="sr-only" onChange={(e) => pickImage(e.target.files?.[0])} {...invalid('image')} />
      </label>
      {imgError && <span className={errText}>{imgError}</span>}
      {errorFor('image', 'Add the label image. It is the card on the shop.')}
      <p className="text-[13px] text-ash">Bag, beans and cup photos can be added once Gustavo sends them.</p>
    </section>
  )

  const deleteSec = saved && (
    <section aria-label="Delete" className="flex items-center justify-between gap-3 rounded-[4px] border px-6 py-5">
      <span className="flex flex-col gap-0.5">
        <span className="text-sm font-semibold">Delete this coffee</span>
        <span className="text-[13px] text-ash">Past orders keep their lines.</span>
      </span>
      <button type="button" aria-haspopup="dialog" onClick={() => setConfirm('delete')} className={cn(btnGhost, 'border-cherry text-cherry')}>
        Delete
      </button>
    </section>
  )

  const summaryBox = missing.length > 0 && (
    <div ref={summary} role="alert" tabIndex={-1} className="flex flex-col gap-2.5 rounded-[4px] border-2 border-cherry bg-paper px-6 py-5">
      <h2 className="text-xl">
        {tried === 'publish'
          ? `${plural(missing.length, 'thing')} to fill in before publishing`
          : missing.length === 1 && missing[0][0] === 'name'
            ? tried === 'draft'
              ? 'A draft needs a name'
              : 'A coffee needs a name'
            : `${plural(missing.length, 'thing')} to fix before saving`}
      </h2>
      <ul className="list-disc pl-5 [column-gap:32px] [columns:2_240px]">
        {missing.map(([key, label, , anchor]) => (
          <li key={key}>
            <a
              href={`#${anchor}`}
              onClick={(e) => {
                e.preventDefault()
                go(anchor)
              }}
              className="inline-flex min-h-11 items-center text-[15px] text-cherry underline underline-offset-3 hover:text-ink"
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  )

  const hint = draftMode && (
    <p className="text-sm text-ash">
      Fields marked{star} are needed to publish. Save a draft any time.
    </p>
  )

  const savedLabel = (
    <>
      <Check className="size-[18px]" strokeWidth={2.5} />
      Saved
    </>
  )
  const statusLine = dirty ? 'Unsaved changes' : saved ? 'All changes saved' : 'Nothing entered yet'
  const warning = tried && goesLive(tried) && missing.length ? plural(missing.length, 'required field') + ' left' : saved && unpriced.length ? `${unpriced.join(', ')} ${unpriced.length === 1 ? 'has' : 'have'} no price and stay${unpriced.length === 1 ? 's' : ''} off the shop.` : ''
  const shortWarning = tried && goesLive(tried) && missing.length ? warning : unpriced.length && saved ? `${plural(unpriced.length, 'size')} ${unpriced.length === 1 ? 'has' : 'have'} no price` : ''
  const actions = draftMode ? (
    <>
      {(wide || saved) && (
        <button type="button" disabled={!dirty} onClick={() => setConfirm('discard')} className={btnGhost}>
          Discard
        </button>
      )}
      <button type="button" disabled={busy} onClick={() => commit('draft')} className={cn(justSaved === 'draft' ? btnSaved : btnGhost, 'md:min-w-28')}>
        {justSaved === 'draft' ? savedLabel : 'Save draft'}
      </button>
      <button type="button" disabled={busy} onClick={() => commit('publish')} className={btnInk}>
        Publish
      </button>
    </>
  ) : (
    <>
      <button type="button" disabled={!dirty} onClick={() => setConfirm('discard')} className={btnGhost}>
        Discard{wide ? ' changes' : ''}
      </button>
      <button type="button" disabled={busy} onClick={() => commit('save')} className={cn(justSaved === 'save' ? btnSaved : btnInk, 'md:min-w-28')}>
        {justSaved === 'save' ? savedLabel : `Save${wide ? '' : ' changes'}`}
      </button>
    </>
  )

  const saveBar = failed ? (
    <div role="alert" className={cn(floatBar, 'gap-y-3 py-4')}>
      <TriangleAlert className="size-[22px] shrink-0 text-cherry" />
      <span className="flex flex-[1_1_calc(100%-42px)] flex-col gap-0.5">
        <strong className="font-semibold">Save failed, try again</strong>
        <span className="text-sm text-ink-2">{failReason || `${name} wasn’t saved.`} Your changes are still on this page.</span>
      </span>
      <span className="flex flex-[1_1_100%] justify-end gap-2.5 max-md:[&>*]:flex-1">
        <button type="button" onClick={() => setConfirm('discard')} className={btnGhost}>
          Discard changes
        </button>
        <button type="button" disabled={busy} onClick={() => commit(failed)} className={btnInk}>
          Try again
        </button>
      </span>
    </div>
  ) : (
    <div className={cn(floatBar, 'gap-y-2 py-3 md:py-3.5')}>
      <span role="status" className={cn('flex items-center gap-2 text-sm', dirty ? 'text-cherry' : justSaved ? 'font-semibold text-success' : 'text-ink-2')}>
        <span className={cn('size-2 shrink-0 rounded-full', dirty ? 'bg-cherry' : justSaved ? 'bg-success' : 'bg-line-strong')} />
        <span>
          {statusLine}
          {!wide && shortWarning && <span className="text-cherry">, {shortWarning}</span>}
        </span>
      </span>
      {wide && warning && <span className="text-sm text-cherry">{warning}</span>}
      <span className="flex flex-1 justify-end gap-2.5 max-md:basis-full max-md:[&>*]:min-h-12 max-md:[&>*]:flex-1">{actions}</span>
    </div>
  )

  const dialogs = (
    <>
      <ConfirmDialog
        open={confirm === 'discard'}
        title={draftMode && !saved ? 'Discard this coffee?' : 'Discard your changes?'}
        body={saved ? `Everything you changed on ${name} since the last save goes back to how it was.` : 'Everything you entered is cleared. Nothing was saved yet.'}
        cancel="Keep editing"
        ok={draftMode && !saved ? 'Discard' : 'Discard changes'}
        onClose={() => setConfirm(undefined)}
        onOk={() => {
          setForm(baseline)
          setTried(undefined)
          setFailed(undefined)
          setDraft('')
          setConfirm(undefined)
          notify(saved ? 'Changes discarded' : 'Coffee discarded')
        }}
      />
      <ConfirmDialog
        open={confirm === 'delete'}
        title={`Delete ${name}?`}
        body={
          baseline.status === 'draft'
            ? 'It comes out of the catalogue. Past orders keep their lines and prices.'
            : 'It comes off the shop and out of the catalogue. Past orders keep their lines and prices. To stop selling it for now, set it to Hidden instead.'
        }
        ok="Delete coffee"
        onClose={() => setConfirm(undefined)}
        onOk={() => {
          setConfirm(undefined)
          Promise.resolve(navigate('/products', { replace: true, state: { skipGuard: true } })).then(() => remove(product!))
        }}
      />
      <LeaveGuard when={dirty} text={`Your changes to ${name} aren’t saved yet. If you leave, they’re lost.`} />
    </>
  )

  if (!wide)
    return (
      <div className="flex min-h-dvh flex-col">
        <header className="sticky top-0 z-20 grid h-14 grid-cols-[1fr_auto_1fr] items-center border-b bg-paper px-2">
          <button type="button" onClick={back} className="flex min-h-11 items-center gap-1 justify-self-start pr-3 font-semibold">
            <ChevronLeft className="size-[22px]" />
            Products
          </button>
          <span className="font-semibold">{saved ? 'Edit coffee' : 'Add coffee'}</span>
        </header>
        <div className="flex flex-col gap-4 px-4 pt-5 pb-8 @container">
          <div className="flex flex-col gap-2 px-2">{header}</div>
          {hint && <div className="px-2">{hint}</div>}
          {summaryBox}
          {images}
          {(statusSeg || draftNote) && <section className={cn(card, 'p-5')}>{statusSeg || draftNote}</section>}
          {basics}
          {originSec}
          {processSec}
          {tasteSec}
          {recipesSec}
          {sizesSec}
          {availability}
          {deleteSec}
        </div>
        {showBar && (
          <div data-save-bar className="page-in sticky bottom-0 z-20 mt-auto px-3 pb-[max(12px,env(safe-area-inset-bottom))]">
            {saveBar}
          </div>
        )}
        {dialogs}
      </div>
    )

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[1180px] flex-col px-[clamp(20px,4vw,56px)] pt-9 @container">
      <div className="flex flex-col gap-7 pb-10">
        {header}
        {hint}
        {summaryBox}
        <div className="grid items-start gap-6 @min-[1000px]:grid-cols-[minmax(0,1fr)_380px]">
          <div className="flex min-w-0 flex-col gap-6 @container">
            {basics}
            {originSec}
            {processSec}
            {tasteSec}
            {recipesSec}
          </div>
          <div className="order-1 min-w-0 @min-[1000px]:order-none @min-[1000px]:col-span-2">{sizesSec}</div>
          <div className="order-2 flex min-w-0 flex-col gap-6 @min-[1000px]:order-none @min-[1000px]:col-start-2 @min-[1000px]:row-start-1">
            {preview}
            {availability}
            {images}
            {deleteSec}
          </div>
        </div>
      </div>
      {showBar && (
        <div data-save-bar className="page-in sticky bottom-0 z-10 mt-auto pb-6">
          {saveBar}
        </div>
      )}
      {dialogs}
    </div>
  )
}

function TitleRow({ f, saved, big }: { f: Form; saved: boolean; big?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <h1 className={big ? 'text-[44px] leading-[1.05]' : 'text-[34px] leading-[1.05]'}>{f.name.trim() || (saved ? 'Untitled coffee' : 'New coffee')}</h1>
      <span
        className={cn(
          'rounded-full border px-2.5 py-1 font-mono text-[11px] tracking-[0.06em] uppercase',
          f.status === 'live' && saved ? 'border-ink bg-ink text-paper' : 'border-line-strong text-ink-2',
        )}
      >
        {saved ? STATUS_TEXT[f.status] : 'Draft, not saved'}
      </span>
    </div>
  )
}

function Fl({ label, hint, error, children }: { label: ReactNode; hint?: string; error?: ReactNode; children: ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-2">
      <span className="text-sm font-semibold">{label}</span>
      {children}
      {hint && <span className="text-[13px] text-ash">{hint}</span>}
      {error}
    </label>
  )
}
