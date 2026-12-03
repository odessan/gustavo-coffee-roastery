import { Router } from 'express';
import { ADMIN_FLOW } from '@/lib/admin';
import type { AdminOrder, AdminOrderStatus } from '@/types';
import { isObj, moveStock } from './catalog.ts';
import { orders, products } from './db.ts';
import { Problem } from './http.ts';

type Change = { id: string; status: AdminOrderStatus; tracking?: string };

const STATUSES: string[] = [...ADMIN_FLOW, 'cancelled'];
const all = () => orders.find({}, { projection: { _id: 0 } }).sort({ _id: 1 }).toArray() as Promise<AdminOrder[]>;
const out = (s: AdminOrderStatus) => ADMIN_FLOW.indexOf(s) >= ADMIN_FLOW.indexOf('packed');

function nextOrder(o: AdminOrder, c: Change, now: string): AdminOrder {
  if (c.status === 'cancelled') return { ...o, status: c.status, history: { ...o.history, cancelled: now }, tracking: undefined };
  const upTo = ADMIN_FLOW.indexOf(c.status);
  const history = Object.fromEntries(ADMIN_FLOW.slice(0, upTo + 1).map(s => [s, o.history[s] ?? now]));
  const shipped = upTo >= ADMIN_FLOW.indexOf('shipped');
  return { ...o, status: c.status, history, tracking: shipped ? (c.tracking ?? o.tracking) : undefined };
}

async function moveOrderStock(o: AdminOrder, status: AdminOrderStatus) {
  const counted = await products.find({ slug: { $in: o.lines.map(l => l.slug) } }).toArray();
  const moves = o.lines
    .filter(l => counted.find(p => p.slug === l.slug)?.sizes[l.size].stock !== undefined)
    .map(l => ({ slug: l.slug, size: l.size, delta: out(status) ? -l.qty : l.qty }));
  const reason = out(status)
    ? `Order ${o.id} packed`
    : status === 'cancelled'
      ? `Order ${o.id} cancelled`
      : `Order ${o.id} moved back to paid`;
  if (moves.length) await moveStock(moves, reason, true);
}

export const adminOrders = Router();

adminOrders.get('/admin/orders', async (_req, res) => {
  res.json(await all());
});

adminOrders.post('/admin/orders/status', async (req, res) => {
  const changes: unknown = req.body?.changes;
  if (
    !Array.isArray(changes) ||
    !changes.length ||
    !changes.every(
      c =>
        isObj(c) &&
        typeof c.id === 'string' &&
        STATUSES.includes(c.status as string) &&
        (c.tracking === undefined || typeof c.tracking === 'string'),
    )
  )
    throw new Problem('Check the order status and try again.');

  const list = changes as Change[];
  const found = await orders.find({ id: { $in: list.map(c => c.id) } }, { projection: { _id: 0 } }).toArray();
  if (list.some(c => !found.some(o => o.id === c.id))) throw new Problem('That order no longer exists. Reload the page.', 404);

  const now = new Date().toISOString();
  for (const o of found) {
    const c = list.find(x => x.id === o.id)!;
    await orders.replaceOne({ id: o.id }, nextOrder(o, c, now));
    if (out(o.status) !== out(c.status)) await moveOrderStock(o, c.status);
  }
  res.json(await all());
});
