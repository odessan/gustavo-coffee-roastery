import { randomUUID } from 'node:crypto';
import type { StockMove } from '@/api/admin';
import { stockLevel, stockTotal } from '@/lib/admin-products';
import type { AdminProduct } from '@/types';
import { incStock, products } from '../models/product.ts';
import { stock } from '../models/stock.ts';
import { stockNotice } from './email.ts';
import { Problem } from '../utils/problem.ts';

export async function moveStock(moves: StockMove[], reason: string, allowNegative = false) {
  const before = await products.find({ slug: { $in: moves.map(m => m.slug) } }).toArray();
  const done: StockMove[] = [];
  try {
    for (const m of moves) {
      const path = `sizes.${m.size}.stock`;
      const enough = m.delta < 0 && !allowNegative ? { [path]: { $gte: -m.delta } } : {};
      const r = await products.updateOne({ slug: m.slug, ...enough }, { $inc: { [path]: m.delta } });
      if (!r.modifiedCount) {
        const p = await products.findOne({ slug: m.slug });
        throw new Problem(
          p ? `Only ${p.sizes[m.size].stock ?? 0} bags of ${m.size} on hand.` : 'Pick a coffee and a whole number of bags.',
        );
      }
      done.push(m);
    }
  } catch (e) {
    await Promise.all(done.map(m => incStock(m.slug, m.size, -m.delta)));
    throw e;
  }

  const after = await products.find({ slug: { $in: done.map(m => m.slug) } }).toArray();
  alertStock(before, after);
  const names = new Map(after.map(p => [p.slug, p.name]));
  const at = new Date().toISOString();
  const entries = done.map(m => ({
    id: randomUUID(),
    at,
    slug: m.slug,
    name: names.get(m.slug) ?? m.slug,
    size: m.size,
    delta: m.delta,
    reason,
  }));
  if (entries.length) await stock.insertMany(entries);
  return entries.map(e => e.id);
}

export async function undoStock(ids: string[]) {
  const at = new Date().toISOString();
  for (const id of ids) {
    const e = await stock.findOneAndUpdate({ id, undone: { $ne: true } }, { $set: { undone: true } });
    if (!e) continue;
    await incStock(e.slug, e.size, -e.delta);
    await stock.insertOne({ id: randomUUID(), at, slug: e.slug, name: e.name, size: e.size, delta: -e.delta, reason: `Undo: ${e.reason}` });
  }
}

function alertStock(before: AdminProduct[], after: AdminProduct[]) {
  const sold = after.flatMap(p => {
    const was = before.find(b => b.slug === p.slug);
    return (Object.keys(p.sizes) as (keyof AdminProduct['sizes'])[])
      .filter(size => (was?.sizes[size].stock ?? 0) > 0 && (p.sizes[size].stock ?? 1) <= 0)
      .map(size => ({ name: p.name, size, left: p.sizes[size].stock ?? 0 }));
  });
  const low = after
    .filter(p => {
      const was = before.find(b => b.slug === p.slug);
      return was && stockLevel(was) === 'in' && stockLevel(p) === 'low';
    })
    .map(p => ({ name: p.name, size: '', left: stockTotal(p) ?? 0 }));
  stockNotice('sold', sold);
  stockNotice('low', low);
}
