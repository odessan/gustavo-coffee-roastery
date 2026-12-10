import { useEffect, useState } from 'react'
import { getShippingQuote } from '@/api'
import type { CartLine, ShippingArea, ShippingQuote } from '@/types'

export const shippingCharge = (cost: number, quote?: ShippingQuote) => Math.max(0, cost - (quote?.off ?? 0))

export function useShippingQuote(area: ShippingArea | undefined, lines: CartLine[]) {
  const [quoted, setQuoted] = useState<{ key: string; quote?: ShippingQuote; error?: string }>({ key: '' })
  const [option, setOption] = useState<string>()
  const cartKey = JSON.stringify(lines)
  const quoteKey = area && lines.length ? `${area.id}|${cartKey}` : ''
  useEffect(() => {
    if (!quoteKey || !area) return
    let live = true
    getShippingQuote(area, JSON.parse(cartKey)).then(
      (q) => {
        if (!live) return
        setQuoted({ key: quoteKey, quote: q })
        setOption((o) => (q.options.some((x) => x.id === o) ? o : q.options.toSorted((a, b) => a.cost - b.cost)[0]?.id))
      },
      (e: Error) => live && setQuoted({ key: quoteKey, error: e.message }),
    )
    return () => {
      live = false
    }
  }, [area, cartKey, quoteKey])
  return {
    quote: quoted.key === quoteKey ? quoted.quote : undefined,
    error: quoted.key === quoteKey ? quoted.error : undefined,
    option,
    setOption,
  }
}
