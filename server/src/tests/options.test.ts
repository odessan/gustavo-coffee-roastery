import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cartLimit, comparePrice, compareSize, originOf, pricePerGram, startSize } from '@/lib/options'
import type { CartLine, Coffee } from '@/types'

const coffee = (offers: Coffee['offers'], over: Partial<Coffee> = {}) =>
  ({ slug: 'x', country: 'Indonesia', region: 'Bali', price: 1, sizes: Object.keys(offers), offers, priceSize: '100g', soldOut: false, ...over }) as Coffee

const bag = (price: number, stock?: number) => ({ price, stock, soldOut: stock === 0 })
const line = (grind: CartLine['grind'], qty: number): CartLine => ({ slug: 'x', size: '200g', grind, qty })

test('the cart never takes more bags than there are, counting every grind', () => {
  const c = coffee({ '200g': bag(100, 3) })
  assert.deepEqual(cartLimit([], c, '200g', 'fine'), { room: 3, note: 'Only 3 bags in stock' })
  assert.equal(cartLimit([line('whole-bean', 2)], c, '200g', 'fine').room, 1)
  assert.equal(cartLimit([line('whole-bean', 5)], c, '200g', 'fine').room, 0)
  assert.equal(cartLimit([], coffee({ '200g': bag(100, 1) }), '200g', 'fine').note, 'Only 1 bag in stock')
})

test('ten bags is the most per line when stock is higher or not counted', () => {
  assert.deepEqual(cartLimit([line('fine', 10)], coffee({ '200g': bag(100, 50) }), '200g', 'fine'), { room: 0, note: '10 bags is the most per order' })
  assert.equal(cartLimit([], coffee({ '200g': bag(100) }), '200g', 'fine').room, 10)
})

test('prices are compared on the 200 g bag, or by weight when there is none', () => {
  const both = coffee({ '100g': bag(80), '200g': bag(140) })
  assert.equal(startSize(both), '100g')
  assert.equal(compareSize(both), '200g')
  assert.equal(comparePrice(both), 140)
  assert.ok(pricePerGram(coffee({ '100g': bag(80) })) > pricePerGram(both))
  assert.equal(compareSize(coffee({ '100g': bag(80), '200g': bag(140, 0) })), '100g')
})

test('origins group by province at home and by country abroad', () => {
  assert.equal(originOf(coffee({}, { region: 'Kerinci, Jambi' })), 'Jambi')
  assert.equal(originOf(coffee({}, { country: 'Ethiopia', region: 'Gedeo' })), 'Ethiopia')
})
