import { useRef, useState, type RefObject } from 'react'
import { Link } from 'react-router'
import { EllipsisVertical, LayoutGrid, List, Pencil, Plus, Search, Trash2, X } from 'lucide-react'
import { ConfirmDialog } from '@/components/admin/confirm-dialog'
import { Select } from '@/components/admin/select'
import { useAdminProducts } from '@/components/admin/products-provider'
import { Input } from '@/components/ui/input'
import { Sheet, SheetClose, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { btnGhost, btnInk, fieldClass, pillBtn } from '@/lib/admin'
import { filterProducts, listedPrice, origin, STATUS_TEXT, STOCK_LEVEL, stockLevel, stockPill, stockTotal } from '@/lib/admin-products'
import { useAdminTitle, useLast, useUrlFilters } from '@/lib/admin-route'
import { formatIDR } from '@/lib/format'
import { useSheetHistory } from '@/lib/nav'
import { useMedia } from '@/lib/use-media'
import { cn } from '@/lib/utils'
import type { AdminProduct } from '@/types'

const CATEGORIES = [
  ['all', 'All products'],
  ['filter', 'Filter coffee'],
  ['espresso', 'Espresso'],
] as const

export function ProductsPage() {
  const { products } = useAdminProducts()
  const wide = useMedia('(min-width: 768px)')
  const [del, setDel] = useState<AdminProduct>()
  const opener = useRef<HTMLElement>(null)
  useAdminTitle('Products')
  if (!products) return null
  return (
    <>
      {wide ? <DesktopProducts products={products} onDelete={setDel} /> : <PhoneProducts products={products} onDelete={setDel} opener={opener} />}
      <DeleteDialog product={del} onClose={() => setDel(undefined)} opener={opener} />
    </>
  )
}

function DeleteDialog({ product: open, onClose, opener }: { product?: AdminProduct; onClose: () => void; opener: RefObject<HTMLElement | null> }) {
  const { remove, setStatus } = useAdminProducts()
  const product = useLast(open)
  const live = product?.status === 'live'
  return (
    <ConfirmDialog
      open={!!open}
      title={`Delete ${product?.name}?`}
      body={`It comes ${live ? 'off the shop and ' : ''}out of the catalogue. Past orders keep their lines and prices.${live ? ' If you might sell it again, hide it instead.' : ''}`}
      ok="Delete"
      onOk={() => {
        remove(product!)
        onClose()
      }}
      onClose={onClose}
      returnFocus={opener}
    >
      {live && (
        <button
          type="button"
          className={btnGhost}
          onClick={() => {
            setStatus(product!, 'hidden', `${product!.name} hidden from the shop`)
            onClose()
          }}
        >
          Hide from shop
        </button>
      )}
    </ConfirmDialog>
  )
}

const price = (p: AdminProduct) => {
  const n = listedPrice(p)
  return n === undefined ? '[Price]' : `from ${formatIDR(n)}`
}
const notes = (p: AdminProduct) => p.notes.join(' · ') || '[Tasting notes]'

function StockCell({ p, count, short }: { p: AdminProduct; count?: boolean; short?: boolean }) {
  const level = stockLevel(p)
  if (!level) return <span className="font-mono text-xs whitespace-nowrap text-ash">{short ? '[Stock]' : '[Stock count]'}</span>
  return (
    <span className="flex flex-col items-start gap-1.5">
      <span className={cn(stockPill, STOCK_LEVEL[level].pill)}>{STOCK_LEVEL[level].label}</span>
      {count && <span className="font-mono text-xs text-ash">{stockTotal(p)} bags</span>}
    </span>
  )
}

function StatusDot({ status }: { status: AdminProduct['status'] }) {
  return (
    <span className={cn('flex items-center gap-2 text-sm', status === 'live' ? 'text-ink' : 'text-ink-2')}>
      <span className={cn('size-2 rounded-full', status === 'live' ? 'bg-ink' : status === 'hidden' ? 'shadow-[inset_0_0_0_1px] shadow-ink-2' : 'bg-line-strong')} />
      {STATUS_TEXT[status]}
    </span>
  )
}

function ShopSwitch({ p, onToggle }: { p: AdminProduct; onToggle: () => void }) {
  if (p.status === 'draft')
    return (
      <span className="flex items-center gap-2.5">
        <span className="rounded-full border border-dashed border-line-strong px-2 py-px font-mono text-[11px] tracking-[0.06em] text-ink-2 uppercase">Draft</span>
        <Link to={`/admin/products/${p.slug}`} className="flex min-h-11 items-center text-[13px] font-medium text-ink-2 underline underline-offset-3 hover:text-ink">
          Finish<span className="sr-only"> {p.name}</span>
        </Link>
      </span>
    )
  const on = p.status === 'live'
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={`${p.name} on the shop`} onClick={onToggle} className="group/sw flex min-h-11 items-center gap-2.5 text-sm">
      <span className={cn('flex h-[18px] w-8 shrink-0 rounded-full p-0.5 transition-colors duration-150 motion-reduce:transition-none', on ? 'bg-ink group-hover/sw:bg-ink-2' : 'bg-line-strong group-hover/sw:bg-ash')}>
        <span className={cn('size-3.5 rounded-full bg-paper shadow-[0_1px_2px] shadow-ink/25 transition-transform duration-150 motion-reduce:transition-none', on && 'translate-x-3.5')} />
      </span>
      <span aria-hidden="true" className={on ? 'text-ink-2' : 'font-medium text-ink'}>
        {on ? 'On shop' : 'Hidden'}
      </span>
    </button>
  )
}

function Label({ p, className }: { p: AdminProduct; className: string }) {
  return p.image ? (
    <img src={p.image} alt="" className={cn('shrink-0 rounded-[4px] bg-sand object-contain', className)} />
  ) : (
    <span className={cn('flex shrink-0 items-center justify-center rounded-[4px] border border-dashed border-line-strong bg-sand text-center font-mono text-[11px] text-ink-2', className)}>
      [Label]
    </span>
  )
}

function CategoryPills({ products }: { products: AdminProduct[] }) {
  const { params, set } = useUrlFilters()
  const current = params.get('category') ?? 'all'
  return (
    <div role="group" aria-label="Category" className="flex gap-2 max-md:-mx-6 max-md:overflow-x-auto max-md:px-6 max-md:[scrollbar-width:none] md:flex-wrap">
      {CATEGORIES.map(([id, label]) => (
        <button key={id} type="button" aria-pressed={current === id} onClick={() => set('category', id, 'all')} className={pillBtn}>
          {label}
          <span className="font-mono text-xs opacity-70">{products.filter((p) => id === 'all' || p.category === id).length}</span>
        </button>
      ))}
    </div>
  )
}

function SearchBox({ placeholder, className }: { placeholder: string; className?: string }) {
  const { params, set } = useUrlFilters()
  const q = params.get('q') ?? ''
  return (
    <label className={cn('relative block', className)}>
      <span className="sr-only">Search products</span>
      <Search className="absolute top-3.5 left-3.5 size-[18px] text-ash" />
      <Input type="search" placeholder={placeholder} value={q} onChange={(e) => set('q', e.target.value, '')} className={cn(fieldClass, 'pr-12 pl-10.5 [&::-webkit-search-cancel-button]:hidden')} />
      {q && (
        <button type="button" aria-label="Clear search" onClick={() => set('q', '', '')} className="absolute top-0.5 right-0.5 flex size-11 items-center justify-center text-ink-2">
          <X className="size-4" />
        </button>
      )}
    </label>
  )
}

function Selects({ phone }: { phone?: boolean }) {
  const { params, set } = useUrlFilters()
  const select = phone
    ? 'min-h-11 bg-transparent text-sm font-semibold text-ink'
    : 'min-h-11 rounded-[4px] border border-line-strong bg-paper px-3 text-sm text-ink'
  return (
    <>
      <label className="flex items-center gap-2 text-sm text-ink-2">
        Status
        <Select plain={phone} value={params.get('status') ?? 'all'} onChange={(e) => set('status', e.target.value, 'all')} className={select}>
          <option value="all">All</option>
          <option value="live">Live</option>
          <option value="hidden">Hidden</option>
          <option value="draft">Draft</option>
        </Select>
      </label>
      <label className="flex items-center gap-2 text-sm text-ink-2">
        Stock
        <Select plain={phone} value={params.get('stock') ?? 'all'} onChange={(e) => set('stock', e.target.value, 'all')} className={select}>
          <option value="all">All</option>
          <option value="in">In stock</option>
          <option value="low">Low stock</option>
          <option value="out">Sold out</option>
        </Select>
      </label>
      <label className="flex items-center gap-2 text-sm text-ink-2">
        Sort
        <Select plain={phone} value={params.get('sort') ?? 'name'} onChange={(e) => set('sort', e.target.value, 'name')} className={select}>
          <option value="name">Name A–Z</option>
          <option value="stock">Stock, lowest{phone ? '' : ' first'}</option>
          <option value="price">Price, lowest{phone ? '' : ' first'}</option>
        </Select>
      </label>
    </>
  )
}

function NoMatch({ phone }: { phone?: boolean }) {
  const { params, set, clear } = useUrlFilters()
  const q = (params.get('q') ?? '').trim()
  const others = ['status', 'stock', 'category'].filter((k) => params.has(k))
  if (q && !others.length)
    return (
      <div role="status" className={cn('flex flex-col items-center gap-2.5 text-center', phone ? 'mx-4 mt-2 rounded-[4px] border border-dashed border-line-strong px-5 py-7' : 'px-6 py-18')}>
        <h2 className="text-[22px]">No coffees match “{q}”</h2>
        <p className="text-ink-2">Search looks at names, origins, processes and tasting notes. Try a region like Kerinci or a note like peach.</p>
        <button type="button" onClick={() => set('q', '', '')} className={cn(btnGhost, 'mt-2 min-h-12 px-5 text-[15px]')}>
          Clear search
        </button>
        <Link to="/admin/products/new" className="flex min-h-11 items-center font-medium text-cherry underline underline-offset-3 hover:text-ink">
          Add a new coffee
        </Link>
      </div>
    )
  const blockers = [q && `the search “${q}”`, params.has('status') && 'the status filter', params.has('stock') && 'the stock filter', params.has('category') && 'the category'].filter(Boolean)
  return (
    <div role="status" className={cn('flex flex-col items-center gap-3 text-center', phone ? 'mx-4 mt-2 rounded-[4px] border border-dashed border-line-strong px-5 py-7' : 'px-6 py-18')}>
      <h2 className="text-2xl">Nothing fits those filters</h2>
      <p className="text-ink-2">Try changing {blockers.join(', ')}.</p>
      <button type="button" onClick={clear} className={btnGhost}>
        Clear filters
      </button>
    </div>
  )
}

const iconBtn = 'flex size-11 items-center justify-center rounded-[4px] text-ink-2 transition-colors duration-150 hover:bg-sand'
const cols = 'grid items-center gap-4 px-6'
const colsWith = (stock: boolean) =>
  stock
    ? 'grid-cols-[minmax(240px,1.9fr)_minmax(110px,0.9fr)_minmax(180px,1.4fr)_128px_112px_120px_88px]'
    : 'grid-cols-[minmax(240px,1.9fr)_minmax(110px,0.9fr)_minmax(180px,1.4fr)_128px_120px_88px]'

function DesktopProducts({ products, onDelete }: { products: AdminProduct[]; onDelete: (p: AdminProduct) => void }) {
  const { setStatus } = useAdminProducts()
  const { params, set } = useUrlFilters()
  const rows = filterProducts(products, params)
  const grid = params.get('view') === 'grid'
  const live = products.filter((p) => p.status === 'live').length
  const toggleShop = (p: AdminProduct) =>
    p.status === 'live' ? setStatus(p, 'hidden', `${p.name} hidden from the shop`) : setStatus(p, 'live', `${p.name} is back on the shop`)
  const hasStock = products.some((p) => stockTotal(p) !== undefined)

  return (
    <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-7 px-[clamp(20px,4vw,56px)] pt-11 pb-30">
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div className="flex flex-col gap-2.5">
          <nav aria-label="Breadcrumb" className="text-sm text-ash">
            <Link to="/admin" className="text-ash underline underline-offset-3 hover:text-ink">
              Admin
            </Link>{' '}
            / Catalogue
          </nav>
          <h1 className="text-[44px] leading-[1.05]">Products</h1>
          <p className="text-base text-ink-2">
            {products.length} products · {live} live, {products.length - live} not on the shop
          </p>
        </div>
        <Link to="/admin/products/new" className={btnInk}>
          <Plus className="size-[18px]" />
          Add coffee
        </Link>
      </header>

      <CategoryPills products={products} />

      <section aria-label="Product list" className="min-w-0 rounded-[4px] border bg-paper">
        <div className="flex flex-wrap items-center gap-3 border-b px-6 py-4">
          <SearchBox placeholder="Search by name, origin, process or note" className="flex-[1_1_280px] [&_input]:h-11 [&_input]:text-sm" />
          <Selects />
          <div role="group" aria-label="View" className="flex gap-0.5 rounded-[4px] bg-sand p-0.5">
            {[
              ['table', 'Table', List],
              ['grid', 'Grid', LayoutGrid],
            ].map(([id, label, Icon]) => (
              <button
                key={id as string}
                type="button"
                aria-pressed={(id === 'grid') === grid}
                onClick={() => set('view', id as string, 'table')}
                className="flex min-h-11 flex-1 items-center gap-2 rounded-[3px] px-3 text-sm font-medium text-ink-2 aria-pressed:bg-paper aria-pressed:font-semibold aria-pressed:text-ink aria-pressed:shadow-[0_0_0_1px] aria-pressed:shadow-line"
              >
                <Icon className="size-4" />
                {label as string}
              </button>
            ))}
          </div>
        </div>

        {rows.length === 0 ? (
          <NoMatch />
        ) : grid ? (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(232px,1fr))] gap-4 p-6">
            {rows.map((p) => (
              <li key={p.slug} className="flex flex-col overflow-hidden rounded-[4px] border bg-paper">
                {p.image ? (
                  <img src={p.image} alt={`${p.name} label`} className="aspect-square w-full bg-sand object-contain" />
                ) : (
                  <span className="flex aspect-square w-full items-center justify-center border-b border-dashed border-line-strong bg-sand font-mono text-xs text-ink-2">[Label image]</span>
                )}
                <div className="flex flex-1 flex-col gap-2 p-4">
                  <span className="label">{origin(p) || '[Origin]'}</span>
                  <span className="font-heading text-xl font-semibold tracking-tight">{p.name}</span>
                  <span className="text-[13px] text-ink-2">{notes(p)}</span>
                  <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                    <span className="font-mono text-sm font-medium whitespace-nowrap">{price(p)}</span>
                    {p.status !== 'live' ? <StatusDot status={p.status} /> : stockTotal(p) !== undefined && <StockCell p={p} />}
                  </div>
                </div>
                <div className="flex border-t border-sand">
                  <Link to={`/admin/products/${p.slug}`} className="flex min-h-12 flex-1 items-center justify-center border-r border-sand text-sm font-semibold text-ink hover:bg-stone">
                    Edit<span className="sr-only"> {p.name}</span>
                  </Link>
                  <button type="button" aria-haspopup="dialog" onClick={() => onDelete(p)} className="min-h-12 flex-1 text-sm font-semibold text-cherry hover:bg-stone">
                    Delete<span className="sr-only"> {p.name}</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="relative overflow-x-auto">
            <div role="table" aria-label="Products" className={hasStock ? 'min-w-[1116px]' : 'min-w-[976px]'}>
              <div role="row" className={cn(cols, colsWith(hasStock), 'label border-b py-3')}>
                <span role="columnheader">Coffee</span>
                <span role="columnheader">Origin</span>
                <span role="columnheader">Process</span>
                <span role="columnheader" className="text-right">
                  Price
                </span>
                {hasStock && <span role="columnheader">Stock</span>}
                <span role="columnheader" className="pl-3">
                  On shop
                </span>
                <span role="columnheader" className="sr-only">
                  Actions
                </span>
              </div>
              {rows.map((p) => {
                const was = p.sizes[p.listed].oldPrice
                const from = listedPrice(p)
                return (
                  <div key={p.slug} role="row" className={cn(cols, colsWith(hasStock), 'border-b border-sand py-3 transition-colors duration-150 last:border-b-0 hover:bg-stone')}>
                    <div role="cell" className="flex min-w-0 items-center gap-3.5">
                      <Label p={p} className="size-12" />
                      <div className="flex min-w-0 flex-col">
                        <div className="flex min-w-0 items-center gap-2">
                          <Link to={`/admin/products/${p.slug}`} className="truncate text-[15px] font-semibold text-ink hover:underline">
                            {p.name}
                          </Link>
                          {p.isNew && <span className="label shrink-0 rounded-full border border-line-strong px-1.5 leading-4 text-ink-2">New</span>}
                        </div>
                        <span title={notes(p)} className="truncate text-[13px] text-ash">{notes(p)}</span>
                      </div>
                    </div>
                    <div role="cell" className="flex min-w-0 flex-col">
                      <span className="truncate text-sm">{p.region || '[Origin]'}</span>
                      <span className="truncate text-[13px] text-ash">{p.country || '[Country]'}</span>
                    </div>
                    <div role="cell" className="flex min-w-0 flex-col">
                      <span className="truncate text-sm">{p.process || '[Process]'}</span>
                      <span className="truncate text-[13px] text-ash">{p.roast || '[Roast level]'}</span>
                    </div>
                    <div role="cell" className="flex flex-col items-end">
                      <span className="text-sm whitespace-nowrap">
                        {from === undefined ? (
                          <span className="font-mono text-ash">[Price]</span>
                        ) : (
                          <>
                            <span className="text-[13px] text-ash">from </span>
                            <span className="font-mono font-medium">{formatIDR(from)}</span>
                          </>
                        )}
                      </span>
                      {was !== undefined && (
                        <span className="font-mono text-xs text-ash line-through">
                          <span className="sr-only">was </span>
                          {formatIDR(was)}
                        </span>
                      )}
                    </div>
                    {hasStock && (
                      <div role="cell">
                        <StockCell p={p} count />
                      </div>
                    )}
                    <div role="cell" className="pl-3">
                      <ShopSwitch p={p} onToggle={() => toggleShop(p)} />
                    </div>
                    <div role="cell" className="flex justify-end">
                      <Link to={`/admin/products/${p.slug}`} aria-label={`Edit ${p.name}`} className={cn(iconBtn, 'text-ash hover:text-ink')}>
                        <Pencil className="size-4" />
                      </Link>
                      <button type="button" aria-label={`Delete ${p.name}`} aria-haspopup="dialog" onClick={() => onDelete(p)} className={cn(iconBtn, 'text-ash hover:text-cherry')}>
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 text-sm text-ash">
          <span>
            Showing <strong className="font-semibold text-ink">{rows.length}</strong> of {products.length}
          </span>
          <Link to="/admin/inventory" className="flex min-h-11 items-center text-[13px] font-medium text-cherry underline underline-offset-3 hover:text-ink">
            Stock by size in Inventory
          </Link>
        </div>
      </section>
    </div>
  )
}

function PhoneProducts({ products, onDelete, opener }: { products: AdminProduct[]; onDelete: (p: AdminProduct) => void; opener: RefObject<HTMLElement | null> }) {
  const { params } = useUrlFilters()
  const rows = filterProducts(products, params)
  const [actions, setActions] = useState<AdminProduct>()

  return (
    <div className="flex flex-col gap-4 pt-6">
      <div className="flex items-center justify-between px-6">
        <h1 className="text-4xl leading-[1.1]">Products</h1>
        <Link to="/admin/products/new" aria-label="Add coffee" className="flex size-12 items-center justify-center rounded-full bg-ink text-stone">
          <Plus className="size-5" />
        </Link>
      </div>
      <SearchBox placeholder="Name, origin or note" className="mx-6" />
      <div className="px-6">
        <CategoryPills products={products} />
      </div>
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 px-6">
        <Selects phone />
      </div>
      {rows.length === 0 ? (
        <NoMatch phone />
      ) : (
        <ul className="flex flex-col gap-2 px-4">
          {rows.map((p) => (
            <li key={p.slug} className="flex items-center gap-3.5 rounded-[4px] border bg-paper p-3">
              <Label p={p} className="size-19" />
              <Link to={`/admin/products/${p.slug}`} className="flex min-w-0 flex-1 flex-col gap-[3px] text-ink">
                <span className="truncate text-[13px] text-ash">{[p.region, p.process].filter(Boolean).join(' · ') || '[Origin]'}</span>
                <span className="text-base leading-[1.3] font-semibold">{p.name}</span>
                <span className="flex items-center justify-between gap-2 pt-1">
                  <span className="font-mono text-[13px] font-medium whitespace-nowrap">{price(p)}</span>
                  {p.status === 'live' ? (
                    <StockCell p={p} short />
                  ) : (
                    <span className="rounded-full border border-dashed border-line-strong px-2 py-0.5 font-mono text-[11px] tracking-[0.06em] text-ink-2 uppercase">{STATUS_TEXT[p.status]}</span>
                  )}
                </span>
              </Link>
              <button type="button" aria-label={`More actions for ${p.name}`} aria-haspopup="dialog" onClick={(e) => {
                  opener.current = e.currentTarget
                  setActions(p)
                }}
                className={iconBtn}
              >
                <EllipsisVertical className="size-5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <ActionsSheet product={actions} setProduct={setActions} onDelete={onDelete} />
    </div>
  )
}

const sheetRow = 'flex min-h-14 w-full items-center gap-3.5 border-t border-sand px-1 text-base font-medium'

function ActionsSheet({ product, setProduct, onDelete }: { product?: AdminProduct; setProduct: (p?: AdminProduct) => void; onDelete: (p: AdminProduct) => void }) {
  const { setStatus } = useAdminProducts()
  const sheet = useSheetHistory(!!product, (o) => !o && setProduct(undefined))
  const p = useLast(product)
  return (
    <Sheet open={!!product} onOpenChange={sheet.onOpenChange}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        aria-describedby={undefined}
        onClickCapture={sheet.onClickCapture}
        onOpenAutoFocus={sheet.onOpenAutoFocus}
        onCloseAutoFocus={sheet.onCloseAutoFocus}
        className="admin gap-0 rounded-t-xl border-0 px-5 pt-2 pb-[max(16px,env(safe-area-inset-bottom))] text-[15px] elevation-sheet md:hidden"
      >
        <span aria-hidden="true" className="mx-auto mt-1 mb-2.5 h-1 w-10 rounded-full bg-line-strong" />
        <div className="flex items-center justify-between gap-3 pb-2">
          <SheetTitle className="text-2xl font-semibold tracking-tight">{p?.name}</SheetTitle>
          <SheetClose className="flex size-11 shrink-0 items-center justify-center rounded-full" aria-label="Close">
            <X className="size-5" />
          </SheetClose>
        </div>
        {p && (
          <div className="flex flex-col">
            <Link to={`/admin/products/${p.slug}`} className={sheetRow}>
              <Pencil className="size-5" />
              Edit
            </Link>
            {p.status !== 'draft' && (
              <button
                type="button"
                className={sheetRow}
                onClick={() =>
                  sheet.close(() =>
                    p.status === 'live'
                      ? setStatus(p, 'hidden', `${p.name} hidden from the shop`)
                      : setStatus(p, 'live', `${p.name} is back on the shop`),
                  )
                }
              >
                <span className="flex size-5 items-center justify-center">
                  <span className={cn('size-2.5 rounded-full', p.status === 'live' ? 'shadow-[inset_0_0_0_1.5px] shadow-ink' : 'bg-ink')} />
                </span>
                {p.status === 'live' ? 'Hide from shop' : 'Show on shop'}
              </button>
            )}
            <button type="button" aria-haspopup="dialog" className={cn(sheetRow, 'text-cherry')} onClick={() => sheet.close(() => onDelete(p))}>
              <Trash2 className="size-5" />
              Delete
            </button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
