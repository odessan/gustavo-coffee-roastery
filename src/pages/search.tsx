import { Search, X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { getCoffees, peekCoffees, searchAll, searchWords } from '@/api'
import { BREW_METHODS, METHOD_GRIND, slugify } from '@/lib/brew'
import { FLAVORS } from '@/lib/flavors'
import { formatIDR } from '@/lib/format'
import { labelThumb } from '@/lib/label-image'
import { useBack } from '@/lib/nav'
import { placeOf, sizeLabel } from '@/lib/options'
import { PROCESS_TERMS, termsIn } from '@/lib/processes'
import type { Coffee, SearchResults } from '@/types'


const wrap = 'mx-auto w-full max-w-[1360px] px-6 md:px-14'
const TRY = ['Kerinci', 'Anaerobic', 'Peach Jelly', 'V60', 'Natural']

const PAGES = [
  {
    label: 'Find your coffee',
    to: '/find',
    sub: 'Two quick questions, matched to what’s on the shelf',
  },
  {
    label: 'Our story',
    to: '/about',
    sub: 'Gustavo Coffee Roastery and founder Albert Gustavo',
  },
  {
    label: 'Our expertise',
    to: '/expertise',
    sub: 'How we roast, logged in Cropster',
  },
  {
    label: 'Wholesale',
    to: '/wholesale',
    sub: 'For cafés, restaurants, hotels and offices',
  },
  {
    label: 'Shipping',
    to: '/help/shipping',
    sub: 'Roasting and shipping Monday to Saturday',
  },
]

const matchedField = (c: Coffee, q: string) => {
  const notes = c.notes.join(', ')
  return [notes, placeOf(c), c.process, c.variety].find((f) => searchWords(q).some((w) => has(f, w))) ?? notes
}

const has = (text: string, q: string) => searchWords(q).every((w) => text.toLowerCase().includes(w))
const capitalize = (s: string) => s[0].toUpperCase() + s.slice(1)

function Hl({ text, q }: { text: string; q: string }) {
  const words = searchWords(q).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  if (!words.length) return text
  const parts = text.split(new RegExp(`(${words.join('|')})`, 'gi'))
  return parts.map((p, i) =>
    i % 2 ? (
      <mark key={i} className="rounded-xs bg-flavor-bright px-px text-ink">
        {p}
      </mark>
    ) : (
      p
    ),
  )
}

function Row({
  to,
  title,
  sub,
  right,
  img,
}: {
  to: string
  title: ReactNode
  sub: ReactNode
  right?: ReactNode
  img?: string
}) {
  return (
    <Link
      to={to}
      className="group flex min-h-14 items-center gap-3.5 border-t border-line py-2 last:border-b md:min-h-15 md:gap-4 md:py-3"
    >
      {img && <img src={img} alt="" className="size-14 flex-none rounded-lg object-cover md:size-18" />}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 md:gap-1">
        <b className="font-semibold group-hover:underline md:text-base">{title}</b>
        <span className="text-[13px] text-ink-2 md:text-sm">{sub}</span>
      </div>
      {right ?? <span aria-hidden>→</span>}
    </Link>
  )
}

function Group({ title, children }: { title: string; children: ReactNode[] }) {
  if (!children.length) return null
  return (
    <section className="flex flex-col">
      <h2 className="label pb-2 text-ink md:pb-3">{title}</h2>
      {children}
    </section>
  )
}

export function SearchPage() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const typed = q.trim()
  const [all, setAll] = useState<Coffee[]>(() => peekCoffees() ?? [])
  const [found, setFound] = useState<SearchResults & { q: string }>({
    q: '',
    coffees: [],
    articles: [],
  })

  useEffect(() => {
    getCoffees().then(setAll)
  }, [])

  useEffect(() => {
    let live = true
    const timer = setTimeout(() => searchAll(typed).then((r) => live && setFound({ ...r, q: typed })), 250)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [typed])
  const query = found.q

  const close = useBack('/')
  const setQ = (value: string) => setParams(value ? { q: value } : {}, { replace: true })

  const collections = !query
    ? []
    : [
        ...FLAVORS.map((f) => ({
          label: f.label,
          to: `/shop?flavor=${f.family}`,
          about: f.hint,
          items: all.filter((c) => c.flavorFamilies.includes(f.family)),
        })),
        ...PROCESS_TERMS.map((t) => ({
          label: `${t.term} process`,
          to: `/shop?process=${t.term}`,
          about: capitalize(t.text).replace(/\.$/, ''),
          items: all.filter((c) => termsIn(c.process).includes(t)),
        })),
      ]
        .map((col) => ({
          ...col,
          direct: has(col.label, query) || has(col.about, query),
          via: col.items.find((c) => found.coffees.includes(c)),
        }))
        .filter((col) => col.items.length && (col.direct || col.via))
        .sort((a, b) => Number(b.direct) - Number(a.direct))
        .slice(0, 3)
  const guides = query ? BREW_METHODS.filter((m) => has(m, query)) : []
  const pages = query ? PAGES.filter((p) => has(p.label, query) || has(p.sub, query)) : []
  const total = found.coffees.length + collections.length + guides.length + found.articles.length + pages.length

  const tryList = (
    <section className="flex flex-col gap-5 md:gap-3">
      <h2 className="label">Try</h2>
      <div className="flex flex-wrap gap-2">
        {TRY.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setQ(t)}
            className="h-11 rounded-full border border-line-strong px-3.5 text-sm hover:border-ink"
          >
            {t}
          </button>
        ))}
      </div>
    </section>
  )

  return (
    <div className={`${wrap} flex flex-col gap-6 pt-3 pb-24 md:gap-10 md:pt-7 md:pb-24`}>
      <h1 className="sr-only">Search</h1>
      <form role="search" className="flex items-center gap-2 md:gap-6" onSubmit={(e) => e.preventDefault()}>
        <label htmlFor="q" className="sr-only">
          Search Gustavo
        </label>
        <div className="flex h-12 min-w-0 flex-1 items-center gap-2 rounded-lg border-[1.5px] border-ink bg-paper pr-1.5 pl-3.5 focus-within:ring-3 focus-within:ring-ink/20 md:h-15 md:gap-3 md:pr-2.5 md:pl-5">
          <Search aria-hidden className="size-[18px] flex-none md:size-[22px]" strokeWidth={1.6} />
          <input
            id="q"
            type="search"
            autoComplete="off"
            autoFocus
            maxLength={100}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && close()}
            placeholder="Coffee, origin, process, brew method"
            className="min-w-0 flex-1 self-stretch bg-transparent text-base outline-none placeholder:text-ash md:font-heading md:text-2xl md:font-medium [&::-webkit-search-cancel-button]:hidden"
          />
          {q && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setQ('')}
              className="flex size-11 items-center justify-center text-ash hover:text-ink md:hidden"
            >
              <X className="size-4" />
            </button>
          )}
          <span className="label hidden md:inline">Esc to close</span>
        </div>
        <button type="button" onClick={close} className="h-11 px-1.5 text-[15px] md:hidden">
          Cancel
        </button>
        <button
          type="button"
          onClick={close}
          aria-label="Close search"
          className="hidden size-12 items-center justify-center rounded-lg hover:bg-sand md:flex"
        >
          <X className="size-[22px]" strokeWidth={1.6} />
        </button>
      </form>

      {!typed ? (
        tryList
      ) : !query ? null : total ? (
        <>
          <p className="label wrap-anywhere" aria-live="polite">
            {total} {total === 1 ? 'result' : 'results'} for “{query}”
          </p>
          <div className="flex flex-col gap-8 md:flex-row md:flex-wrap md:gap-[clamp(28px,4vw,64px)]">
            <div className="flex flex-col gap-8 empty:hidden md:flex-[1.4_1_340px] md:empty:flex">
              <Group title="Coffee">
                {found.coffees.map((c) => (
                  <Row
                    key={c.slug}
                    to={`/coffee/${c.slug}`}
                    img={labelThumb(c.image)}
                    title={<Hl text={c.name} q={query} />}
                    sub={<Hl text={matchedField(c, query)} q={query} />}
                    right={<span className="font-mono text-[13px] md:text-sm">{formatIDR(c.price)} / {sizeLabel(c.priceSize)}</span>}
                  />
                ))}
              </Group>
              <Group title="Collections">
                {collections.map((col) => (
                  <Row
                    key={col.label}
                    to={col.to}
                    title={<Hl text={col.label} q={query} />}
                    sub={
                      <>
                        {col.direct ? (
                          <Hl text={col.about} q={query} />
                        ) : (
                          <>
                            Includes <Hl text={col.via!.name} q={query} />
                          </>
                        )}
                        {`, ${col.items.length} ${col.items.length === 1 ? 'coffee' : 'coffees'}`}
                      </>
                    }
                  />
                ))}
              </Group>
            </div>
            <div className="empty:hidden md:flex-[1_1_280px] md:empty:block">
              <Group title="Brewing guides">
                {guides.map((m) => (
                  <Row key={m} to={`/learn/brew/${slugify(m)}`} title={<Hl text={m} q={query} />} sub={m === 'V60' ? 'Brewing guide' : `${METHOD_GRIND[m]} grind`} />
                ))}
              </Group>
            </div>
            <div className="empty:hidden md:flex-[1_1_280px] md:empty:block">
              <Group title={found.articles.length ? 'Journal & pages' : 'Pages'}>
                {[
                  ...found.articles.map((a) => (
                    <Row
                      key={a.slug}
                      to={`/journal/${a.slug}`}
                      title={<Hl text={a.title} q={query} />}
                      sub={`${capitalize(a.category.replace('-', ' '))}, ${a.readingMinutes} min read`}
                    />
                  )),
                  ...pages.map((p) => (
                    <Row
                      key={p.to}
                      to={p.to}
                      title={<Hl text={p.label} q={query} />}
                      sub={<Hl text={p.sub} q={query} />}
                    />
                  )),
                ]}
              </Group>
            </div>
          </div>
          {tryList}
        </>
      ) : (
        <div aria-live="polite" className="flex max-w-[520px] flex-col gap-3">
          <h2 className="text-[22px] wrap-anywhere md:text-[28px]">No match for “{query}”</h2>
          <p className="text-[15px] leading-[1.6] text-ink-2">
            Nothing on the shelf or in the guides matches that right now. Try one of these, or{' '}
            <Link to="/find" className="link">
              find your coffee by taste
            </Link>
            .
          </p>
          <div className="pt-3">{tryList}</div>
        </div>
      )}
    </div>
  )
}
