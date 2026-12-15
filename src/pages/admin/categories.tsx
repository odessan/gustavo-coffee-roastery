import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { ArrowDown, ArrowUp, Check, Plus, TriangleAlert } from 'lucide-react'
import { ConfirmDialog } from '@/components/admin/confirm-dialog'
import { Fl, PageLoad, Switch } from '@/components/admin/form-parts'
import { Label } from '@/components/admin/order-parts'
import { useAdminProducts } from '@/components/admin/products-provider'
import { LeaveGuard } from '@/components/common/leave-guard'
import { btnGhost, btnInk, btnSaved, fieldClass, floatBar, plural } from '@/lib/admin'
import { categoryProblem, categorySlug, slugify, STATUS_TEXT, STOCK_LEVEL, stockLevel, stockPill } from '@/lib/admin-products'
import { useAdminTitle, useLast } from '@/lib/admin-route'
import { useMedia } from '@/lib/use-media'
import { cn } from '@/lib/utils'
import type { AdminCategory, AdminProduct } from '@/types'

export function CategoriesPage() {
  const { products, categories, loadError, retry } = useAdminProducts()
  useAdminTitle('Categories')
  if (!products || !categories) return <PageLoad error={loadError} onRetry={retry} />
  return <Categories products={products} saved={categories} />
}

const card = 'rounded-[4px] border bg-paper'
const field = cn(fieldClass, 'w-full border')
const shopPill = 'inline-flex min-h-9 items-center rounded-full px-3.5 text-sm font-medium'
const moveBtn =
  'flex size-11 items-center justify-center rounded-[4px] border bg-paper text-ink transition-colors duration-150 hover:bg-sand disabled:bg-transparent disabled:text-line-strong'
const star = (
  <span aria-hidden="true" className="text-cherry">
    {' '}*
  </span>
)

const title = (c: AdminCategory) => c.name.trim() || 'New category'

function Categories({ products, saved }: { products: AdminProduct[]; saved: AdminCategory[] }) {
  const { saveCategories, notify } = useAdminProducts()
  const wide = useMedia('(min-width: 768px)')
  const [list, setList] = useState(saved)
  const [sel, setSel] = useState(saved[0]?.id)
  const [tried, setTried] = useState(false)
  const [announce, setAnnounce] = useState('')
  const [confirm, setConfirm] = useState<'discard' | 'delete'>()
  const [busy, setBusy] = useState(false)
  const [justSaved, setJustSaved] = useState(false)
  const [error, setError] = useState('')
  const [focusTick, setFocusTick] = useState(0)
  const focusNext = useRef<string>(undefined)
  const listHeading = useRef<HTMLHeadingElement>(null)

  const dirty = JSON.stringify(list) !== JSON.stringify(saved)
  const showBar = dirty || justSaved || !!error

  useEffect(() => {
    if (!justSaved) return
    const t = setTimeout(() => setJustSaved(false), 2000)
    return () => clearTimeout(t)
  }, [justSaved])

  useEffect(() => {
    const key = focusNext.current
    if (!key) return
    focusNext.current = undefined
    document.querySelector<HTMLElement>(`[data-focus="${key}"]`)?.focus()
  }, [list, sel, focusTick])

  const coffeesIn = (id: string) => products.filter((p) => p.category === id)
  const liveIn = (id: string) => coffeesIn(id).filter((p) => p.status === 'live').length
  const onShop = (c: AdminCategory) => c.show && liveIn(c.id) > 0
  const shown = list.filter(onShop)
  const cur = list.find((c) => c.id === sel) ?? list[0]
  const deleting = useLast(confirm === 'delete' && cur ? title(cur) : undefined)

  const patch = (id: string, change: Partial<AdminCategory>) => {
    setList((l) => l.map((c) => (c.id === id ? { ...c, ...change } : c)))
    setError('')
  }

  const pick = (id: string) => {
    setSel(id)
    setTried(false)
    if (!wide) {
      focusNext.current = 'editor'
      setFocusTick((n) => n + 1)
    }
  }

  const move = (i: number, d: -1 | 1) => {
    const c = list[i]
    const j = i + d
    focusNext.current = `${c.id}:${j === 0 ? 'down' : j === list.length - 1 ? 'up' : d < 0 ? 'up' : 'down'}`
    setList(list.toSpliced(i, 1).toSpliced(j, 0, c))
    setAnnounce(`${title(c)} moved to position ${j + 1} of ${list.length}`)
  }

  const add = () => {
    const c: AdminCategory = { id: crypto.randomUUID(), name: '', pill: '', slug: '', description: '', show: false }
    setList((l) => [...l, c])
    setSel(c.id)
    setTried(false)
    focusNext.current = 'name'
    setAnnounce('New category added at the end')
  }

  const save = async () => {
    const bad = list.find((c) => categoryProblem(c, list))
    if (bad) {
      setSel(bad.id)
      setTried(true)
      focusNext.current = categoryProblem(bad, list)
      setFocusTick((n) => n + 1)
      return
    }
    setBusy(true)
    try {
      const next = await saveCategories(list)
      setList((cur) => (cur === list ? next : cur))
      setTried(false)
      setError('')
      setJustSaved(true)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const discard = () => {
    setList(saved)
    if (!saved.some((c) => c.id === sel)) setSel(saved[0]?.id)
    setTried(false)
    setError('')
    setConfirm(undefined)
    notify('Changes discarded')
  }

  const remove = () => {
    if (!cur) return
    const i = list.indexOf(cur)
    const next = list.filter((c) => c.id !== cur.id)
    setConfirm(undefined)
    setList(next)
    setSel(next[Math.max(0, i - 1)]?.id)
    notify(`${title(cur)} deleted`, () => {
      setList((l) => (l.some((x) => x.id === cur.id) ? l : [...l.slice(0, i), cur, ...l.slice(i)]))
      setSel(cur.id)
      setAnnounce('Category restored')
    })
  }

  const meta = (c: AdminCategory) => {
    const all = coffeesIn(c.id)
    const drafts = all.filter((p) => p.status === 'draft').length
    return all.length ? plural(all.length, 'coffee') + (drafts ? `, ${drafts} draft` : '') : 'No coffees yet'
  }

  const warning = (c: AdminCategory) => {
    if (!c.show || liveIn(c.id)) return undefined
    const all = coffeesIn(c.id)
    if (!all.length) return 'No coffees yet, so the shop keeps this pill hidden.'
    return `${title(c)} has no live coffee yet, so the shop keeps its pill hidden until ${all.length === 1 ? `${all[0].name} goes live` : 'one of them goes live'}.`
  }

  const moves = (c: AdminCategory, i: number) => (
    <>
      <button type="button" data-focus={`${c.id}:up`} aria-label={`Move ${title(c)} up`} disabled={i === 0} onClick={() => move(i, -1)} className={moveBtn}>
        <ArrowUp className="size-[18px]" />
      </button>
      <button type="button" data-focus={`${c.id}:down`} aria-label={`Move ${title(c)} down`} disabled={i === list.length - 1} onClick={() => move(i, 1)} className={moveBtn}>
        <ArrowDown className="size-[18px]" />
      </button>
    </>
  )

  const showSwitch = (c: AdminCategory) => <Switch on={c.show} aria-label={`Show ${title(c)} on the shop`} onClick={() => patch(c.id, { show: !c.show })} />

  const warn = (c: AdminCategory, className: string) => {
    const text = warning(c)
    return (
      text && (
        <p className={cn('flex items-start gap-2 text-[13px] text-cherry', className)}>
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          {text}
        </p>
      )
    )
  }

  const preview = (heading: string, className: string) => (
    <div className={cn('flex flex-col gap-2.5 rounded-[4px] p-4', className)}>
      <span className="text-sm font-semibold">{heading}</span>
      <ol aria-label="Shop category pills" className="flex flex-wrap gap-2">
        <li className={cn(shopPill, 'bg-ink text-stone')}>All</li>
        {shown.map((c) => (
          <li key={c.id} className={cn(shopPill, 'border border-line-strong bg-paper')}>
            {c.pill.trim() || c.name.trim()}
          </li>
        ))}
        <li className={cn(shopPill, 'border border-dashed border-ash text-ink-2')}>New releases</li>
      </ol>
      <span className="text-[13px] text-ink-2">
        “New releases” fills itself from coffees marked New. Hidden categories, categories with no live coffee and a category that holds every coffee don’t get a pill.
      </span>
    </div>
  )

  const status = <span role="status" className="sr-only">{announce}</span>
  const empty = !list.length && <p className="rounded-[4px] border border-dashed border-line-strong p-4 text-sm text-ink-2">No categories. Add one to group coffees on the shop.</p>

  const rowsWide = (
    <ol className="flex flex-col gap-1">
      {list.map((c, i) => {
        const selected = c.id === cur?.id
        return (
          <li key={c.id} className="flex flex-col border-t border-sand pt-1">
            <div className={cn('grid grid-cols-[minmax(0,1fr)_auto_48px_92px] items-center gap-4 rounded-[4px] py-2.5 pr-3 pl-2 transition-colors duration-150', selected && 'bg-sand')}>
              <button type="button" aria-pressed={selected} onClick={() => pick(c.id)} className="flex min-h-14 flex-col items-start justify-center gap-0.5 rounded-[4px] px-2.5 py-1.5 text-left hover:bg-sand">
                <span className="text-base font-semibold">{title(c)}</span>
                <span className="text-[13px] text-ash">{meta(c)}</span>
              </button>
              <span className={cn(stockPill, onShop(c) ? 'border-line-strong bg-paper text-ink' : 'border-dashed border-line-strong text-ink-2')}>{onShop(c) ? 'On shop' : 'Hidden'}</span>
              {showSwitch(c)}
              <span className="flex gap-1">{moves(c, i)}</span>
            </div>
            {warn(c, 'mb-2 ml-[18px]')}
          </li>
        )
      })}
    </ol>
  )

  const rowsPhone = (
    <ol className="flex flex-col gap-2 px-4">
      {list.map((c, i) => {
        const selected = c.id === cur?.id
        return (
          <li key={c.id} className={cn(card, 'flex flex-col gap-3 py-3.5 pr-3.5 pl-4', selected && 'border-ink ring-1 ring-ink')}>
            <div className="flex items-center justify-between gap-3">
              <button type="button" aria-pressed={selected} onClick={() => pick(c.id)} className="flex min-h-11 min-w-0 flex-1 flex-col justify-center text-left">
                <span className="text-base font-semibold">{title(c)}</span>
                <span className="text-[13px] text-ash">
                  {meta(c)}, {onShop(c) ? 'on shop' : 'hidden'}
                </span>
              </button>
              {showSwitch(c)}
            </div>
            {warn(c, '')}
            <div className="flex justify-end gap-1.5 border-t border-sand pt-2.5">{moves(c, i)}</div>
          </li>
        )
      })}
    </ol>
  )

  const editor = cur && (
    <Editor
      key={cur.id}
      cur={cur}
      list={list}
      tried={tried}
      coffees={coffeesIn(cur.id)}
      live={liveIn(cur.id)}
      onChange={(change) => patch(cur.id, change)}
      onDelete={() => setConfirm('delete')}
    />
  )

  const saveBar = showBar && (
    <div className={cn(floatBar, 'gap-y-2 py-3 md:py-3.5')}>
      <span role={error ? 'alert' : 'status'} className={cn('flex items-center gap-2 text-sm', error || dirty ? 'text-cherry' : 'font-semibold text-success')}>
        <span className={cn('size-2 shrink-0 rounded-full', error || dirty ? 'bg-cherry' : 'bg-success')} />
        {error || (dirty ? 'Unsaved changes' : 'All changes saved')}
      </span>
      <span className="flex flex-1 justify-end gap-2.5">
        <button type="button" disabled={!dirty} onClick={() => setConfirm('discard')} className={btnGhost}>
          Discard{wide ? ' changes' : ''}
        </button>
        <button type="button" disabled={busy} onClick={save} className={cn(justSaved && !dirty ? btnSaved : btnInk, 'md:min-w-28')}>
          {justSaved && !dirty ? (
            <>
              <Check className="size-[18px]" strokeWidth={2.5} />
              Saved
            </>
          ) : (
            'Save'
          )}
        </button>
      </span>
    </div>
  )

  const dialogs = (
    <>
      <ConfirmDialog
        open={confirm === 'discard'}
        title="Discard your changes?"
        body="Names, order and shop visibility go back to how they were at the last save."
        cancel="Keep editing"
        ok="Discard changes"
        returnFocus={listHeading}
        onClose={() => setConfirm(undefined)}
        onOk={discard}
      />
      <ConfirmDialog
        open={confirm === 'delete'}
        title={`Delete ${deleting ?? 'this category'}?`}
        body="It has no coffees, so nothing on the shop changes."
        ok="Delete category"
        returnFocus={listHeading}
        onClose={() => setConfirm(undefined)}
        onOk={remove}
      />
      <LeaveGuard when={dirty} text="Your category changes aren’t saved yet. If you leave, they’re lost." />
    </>
  )

  const listHead = (
    <h2 id="cat-list" ref={listHeading} tabIndex={-1} className="text-2xl">
      All categories
    </h2>
  )

  if (!wide)
    return (
      <div className="flex flex-col gap-5 pt-6">
        <div className="flex flex-col gap-2 px-6">
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-4xl leading-[1.1]">Categories</h1>
            <button type="button" aria-label="New category" onClick={add} className="flex size-12 shrink-0 items-center justify-center rounded-full bg-ink text-stone">
              <Plus className="size-5" strokeWidth={2} />
            </button>
          </div>
          <p className="text-ink-2">The order here is the order of the category pills on the shop.</p>
        </div>
        {preview('On the shop now', 'mx-4 bg-sand')}
        <section aria-labelledby="cat-list" className="flex flex-col gap-3">
          <div className="sr-only">{listHead}</div>
          {rowsPhone}
          {empty && <div className="px-4">{empty}</div>}
          {status}
        </section>
        {editor && <div className="px-4 pb-4">{editor}</div>}
        {saveBar && (
          <div data-save-bar="tabs" className="page-in sticky bottom-[calc(80px+env(safe-area-inset-bottom))] z-20 px-3">
            {saveBar}
          </div>
        )}
        {dialogs}
      </div>
    )

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[1180px] flex-col px-[clamp(20px,4vw,56px)] pt-11 @container">
      <div className="flex flex-col gap-7 pb-10">
        <header className="flex flex-wrap items-end justify-between gap-6">
          <div className="flex max-w-[640px] flex-col gap-2.5">
            <h1 className="text-[44px] leading-[1.05]">Categories</h1>
            <p className="text-base text-ink-2">How coffees are grouped on the shop. The order here is the order of the category pills on the shop page.</p>
          </div>
          <button type="button" onClick={add} className={btnGhost}>
            <Plus className="size-[18px]" strokeWidth={2} />
            New category
          </button>
        </header>
        <div className="grid items-start gap-6 @min-[1000px]:grid-cols-[minmax(0,1fr)_440px]">
          <section aria-labelledby="cat-list" className={cn(card, 'flex min-w-0 flex-col gap-5 p-7')}>
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              {listHead}
              <span className="text-[13px] text-ash">
                {plural(list.length, 'category', 'categories')}, {shown.length} on the shop
              </span>
            </div>
            {preview('On the shop, in this order', 'bg-stone')}
            {rowsWide}
            {empty}
            {status}
          </section>
          {editor}
        </div>
      </div>
      {saveBar && (
        <div data-save-bar className="page-in sticky bottom-0 z-10 mt-auto pb-6">
          {saveBar}
        </div>
      )}
      {dialogs}
    </div>
  )
}

function Editor({
  cur,
  list,
  tried,
  coffees,
  live,
  onChange,
  onDelete,
}: {
  cur: AdminCategory
  list: AdminCategory[]
  tried: boolean
  coffees: AdminProduct[]
  live: number
  onChange: (change: Partial<AdminCategory>) => void
  onDelete: () => void
}) {
  const problem = categoryProblem(cur, list)
  const nameErr = tried && problem === 'name'
  const slugErr = problem === 'slug'
  const n = coffees.length
  const showHint = !cur.show ? 'Hidden. Its coffees still show under All.' : live ? 'Shown as a pill on the shop.' : 'On, but hidden until one of its coffees is live.'

  return (
    <section aria-labelledby="cat-edit" className={cn(card, 'flex min-w-0 flex-col gap-5.5 p-5 md:p-7')}>
      <h2 id="cat-edit" data-focus="editor" tabIndex={-1} className="text-2xl">
        {cur.name.trim() ? `Edit ${cur.name.trim()}` : 'New category'}
      </h2>
      <Fl label={<>Name{star}</>} error={nameErr && 'Give the category a name before saving.'}>
        <input data-focus="name" type="text" required value={cur.name} onChange={(e) => onChange({ name: e.target.value })} aria-invalid={nameErr || undefined} className={field} />
      </Fl>
      <Fl label="Shop pill label" hint="The short name on the shop’s category pills. Empty uses the name.">
        <input type="text" value={cur.pill} placeholder={cur.name} onChange={(e) => onChange({ pill: e.target.value })} className={field} />
      </Fl>
      <Fl
        label="Web address"
        error={slugErr && (categorySlug(cur) === 'new' ? '“new” is used by New releases. Pick another.' : 'Another category already uses this web address. Pick another.')}
      >
        <span className={cn('flex overflow-hidden rounded-[4px] border border-line-strong bg-paper focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink', slugErr && 'border-2 border-cherry')}>
          <span className="flex items-center border-r border-line-strong bg-sand px-3 font-mono text-[13px] whitespace-nowrap text-ink-2">…/shop?category=</span>
          <input
            data-focus="slug"
            type="text"
            value={cur.slug}
            placeholder={slugify(cur.name) || 'made-from-the-name'}
            onChange={(e) => onChange({ slug: e.target.value })}
            aria-invalid={slugErr || undefined}
            className="h-12 min-w-0 flex-1 bg-transparent px-3.5 font-mono text-sm outline-none"
          />
        </span>
      </Fl>
      <Fl label="Description">
        <textarea
          maxLength={160}
          rows={4}
          placeholder="[Category description]"
          value={cur.description}
          onChange={(e) => onChange({ description: e.target.value })}
          className={cn(field, 'h-auto min-h-26 resize-y py-3 leading-relaxed')}
        />
        <span className="flex justify-between gap-3 text-[13px] text-ash">
          <span>Shown above the coffees when this category is picked. Empty shows nothing.</span>
          <span className="font-mono">{cur.description.length}/160</span>
        </span>
      </Fl>
      <div className="flex items-center justify-between gap-4 border-y border-sand py-3">
        <span className="flex flex-col gap-0.5">
          <span id="cat-show" className="text-sm font-semibold">
            Show on shop
          </span>
          <span className="text-[13px] text-ash">{showHint}</span>
        </span>
        <Switch on={cur.show} aria-labelledby="cat-show" onClick={() => onChange({ show: !cur.show })} />
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-semibold">Coffees in this category</span>
          <Link to={`/products?category=${cur.id}`} className="flex min-h-11 items-center text-sm font-medium text-cherry underline underline-offset-3">
            All products
          </Link>
        </div>
        {n ? (
          <ul className="flex flex-col">
            {coffees.map((p) => {
              const out = p.status === 'live' && stockLevel(p) === 'out'
              return (
                <li key={p.slug} className="flex items-center gap-3 border-t border-sand py-1.5">
                  <Label p={p} className="size-10" />
                  <Link to={`/products/${p.slug}`} className="flex min-h-11 min-w-0 flex-1 items-center font-medium hover:underline">
                    {p.name}
                  </Link>
                  <span
                    className={cn(
                      stockPill,
                      out ? STOCK_LEVEL.out.pill : p.status === 'live' ? 'border-sand bg-sand text-ink' : 'border-dashed border-line-strong text-ink-2',
                    )}
                  >
                    {out ? STOCK_LEVEL.out.label : STATUS_TEXT[p.status]}
                  </span>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="rounded-[4px] border border-dashed border-line-strong p-4 text-sm text-ink-2">No coffees yet. Pick this category on a coffee’s edit page to add it here.</p>
        )}
      </div>
      <div className="flex items-center justify-between gap-4 pt-2">
        <span className="flex flex-col gap-0.5">
          <span className="text-sm font-semibold">Delete category</span>
          <span className="text-[13px] text-ash">{n ? `Move its ${plural(n, 'coffee')} to another category first.` : 'It has no coffees, so it can go.'}</span>
        </span>
        <button type="button" disabled={n > 0} onClick={onDelete} className={cn(btnGhost, !n && 'border-cherry text-cherry')}>
          Delete
        </button>
      </div>
    </section>
  )
}
