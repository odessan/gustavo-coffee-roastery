import { useState } from 'react'
import { Link } from 'react-router'
import { ArrowLeft, Printer } from 'lucide-react'
import { NoIndex } from '@/components/admin/admin-layout'
import { OrdersProvider, useAdminOrders } from '@/components/admin/orders-provider'
import { ProductsProvider, useAdminProducts } from '@/components/admin/products-provider'
import { shelfLabel } from '@/lib/admin-products'
import { grindShort, roastSheet, weight } from '@/lib/admin'
import { grindLabel } from '@/lib/options'
import { useAdminTitle } from '@/lib/admin-route'
import { cn } from '@/lib/utils'

const box = 'inline-block size-4 shrink-0 rounded-[2px] border-[1.5px] border-ink align-middle'
const th = 'label px-2 pb-1.5 text-left text-xs tracking-[0.06em] text-ink-2'
const td = 'border-b border-line-strong px-2 py-[7px] align-middle'

export function RoastSheetPage() {
  return (
    <ProductsProvider>
      <OrdersProvider>
        <RoastSheet />
      </OrdersProvider>
    </ProductsProvider>
  )
}

function RoastSheet() {
  const { orders } = useAdminOrders()
  useAdminTitle('Roast sheet')
  const [now] = useState(() => new Date())

  return (
    <div className="admin roast-print min-h-dvh bg-stone text-ink print:bg-white">
      <NoIndex />
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b bg-paper px-3 py-2 print:hidden">
        <Link to="/" className="flex min-h-11 items-center gap-2 rounded-[4px] px-3 font-medium">
          <ArrowLeft className="size-[18px]" />
          Roast day
        </Link>
        <button
          type="button"
          onClick={() => print()}
          className="inline-flex min-h-11 items-center gap-2 rounded-[4px] border border-ink bg-ink px-[18px] text-sm font-semibold text-stone hover:bg-ink-2"
        >
          <Printer className="size-[18px]" />
          Print
        </button>
      </div>

      {orders && (
        <article className="mx-auto my-6 flex w-full max-w-[794px] flex-col gap-6 bg-white px-5 py-8 text-[13px] leading-[1.4] shadow-[0_1px_3px] shadow-ink/15 sm:px-[72px] sm:py-[72px] print:m-0 print:max-w-none print:p-0 print:shadow-none">
          <header className="flex items-end justify-between gap-6 border-b-2 border-ink pb-4">
            <div className="flex flex-col gap-1.5">
              <h1 className="text-[40px] leading-none tracking-[-0.02em]">Roast sheet</h1>
              <span className="text-[15px]">{now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
            </div>
            <div className="flex flex-col items-end gap-2.5">
              <img src="/images/logo.webp" alt="Gustavo Coffee Roastery" className="h-9 w-auto" />
              <span className="label rounded-full border border-dashed border-ink-2 px-2 py-0.5 text-ink-2">Sample orders</span>
            </div>
          </header>
          <Body orders={orders} />
          <footer className="flex justify-between gap-4 border-t border-line-strong pt-2.5 text-xs text-ink-2">
            <span>Gustavo Coffee Roastery, Store admin</span>
            <span className="font-mono">Printed {now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
          </footer>
        </article>
      )}
    </div>
  )
}

function Body({ orders }: { orders: NonNullable<ReturnType<typeof useAdminOrders>['orders']> }) {
  const sheet = roastSheet(orders)
  const { products } = useAdminProducts()
  if (!sheet.rows.length) return <p className="py-10 text-center text-base">Nothing to roast or pack yet: no paid orders are waiting.</p>

  return (
    <>
      <dl className="grid grid-cols-3 rounded-[4px] border border-line-strong">
        {[
          ['Bags', String(sheet.bags)],
          ['Coffee to bag', weight(sheet.grams)],
          ['Paid orders', String(sheet.orders)],
        ].map(([k, v], i) => (
          <div key={k} className={cn('px-3.5 py-2.5', i && 'border-l border-line-strong')}>
            <dt className="label text-xs tracking-[0.06em] text-ink-2">{k}</dt>
            <dd className="font-mono text-[22px] font-medium">{v}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="by-coffee" className="flex flex-col gap-2">
        <h2 id="by-coffee" className="text-xl">
          By coffee
        </h2>
        <p className="text-xs text-ink-2">[Client decision: roast to order, or pull from shelf stock]</p>
        <div className="overflow-x-auto print:overflow-visible">
          <table className="w-full min-w-[640px] border-collapse print:min-w-0">
            <thead>
              <tr className="border-b-[1.5px] border-ink">
                <th className={cn(th, 'w-8')}>
                  <span className="sr-only">Bagged</span>
                </th>
                <th className={th}>Coffee</th>
                <th className={th}>Size</th>
                <th className={th}>Grind</th>
                <th className={cn(th, 'text-right')}>Bags</th>
                <th className={cn(th, 'text-right')}>Weight</th>
                <th className={cn(th, 'text-right')}>Stock left</th>
                <th className={th}>For order</th>
              </tr>
            </thead>
            <tbody>
              {sheet.rows.map((r) => (
                <tr key={r.keys[0]} className="break-inside-avoid">
                  <td className={td}>
                    <span className={box} aria-hidden="true" />
                  </td>
                  <td className={cn(td, 'text-sm font-semibold')}>{r.name}</td>
                  <td className={cn(td, 'font-mono')}>{r.size}</td>
                  <td className={td}>{grindShort(r.grind)}</td>
                  <td className={cn(td, 'text-right font-mono text-base font-medium')}>{r.n}</td>
                  <td className={cn(td, 'text-right font-mono font-medium')}>{weight(r.grams)}</td>
                  <td className={cn(td, 'text-right font-mono text-ink-2')}>{shelfLabel(products, r.slug, r.size)}</td>
                  <td className={cn(td, 'font-mono')}>{r.orderIds.join(', ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="by-order" className="flex flex-col gap-2.5">
        <h2 id="by-order" className="text-xl">
          By order
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {sheet.paid.map((o) => (
            <div key={o.id} className="flex break-inside-avoid flex-col gap-2 rounded-[4px] border border-ink p-3">
              <div className="flex flex-col border-b border-line-strong pb-1.5">
                <span className="font-mono text-sm font-medium">{o.id}</span>
                <span>
                  {o.customer.name}, {o.customer.city}
                </span>
              </div>
              {o.lines.map((l, i) => (
                <div key={i} className="flex items-start gap-2">
                  <span className={cn(box, 'mt-px')} aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    {l.name}
                    <br />
                    <span className="text-xs text-ink-2">
                      {l.size}, {grindLabel(l.grind).toLowerCase()}
                    </span>
                  </span>
                  <span className="font-mono font-medium">×{l.qty}</span>
                </div>
              ))}
              <div className="mt-auto flex flex-col gap-3.5 pt-2.5 text-xs text-ink-2">
                {['Packed by', 'Tracking'].map((k) => (
                  <span key={k} className="flex items-end gap-1.5">
                    {k}
                    <span className="flex-1 border-b border-ink-2" />
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="notes" className="flex break-inside-avoid flex-col gap-1.5">
        <h2 id="notes" className="text-xl">
          Notes
        </h2>
        <div aria-hidden="true" className="flex flex-col">
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} className="h-7 border-b border-line-strong" />
          ))}
        </div>
      </section>
    </>
  )
}
