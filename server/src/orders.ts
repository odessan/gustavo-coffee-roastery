import { Router } from 'express';
import { ADMIN_FLOW } from '@/lib/admin';
import type { AdminOrder, AdminOrderStatus } from '@/types';
import { currentSession } from './auth.ts';
import { isObj, moveStock } from './catalog.ts';
import { orders, products, type StoredOrder } from './db.ts';
import { Problem } from './http.ts';

type Change = { id: string; status: AdminOrderStatus; tracking?: string };

const STATUSES: string[] = ['pending', ...ADMIN_FLOW, 'cancelled'];
const all = () =>
  orders.find({}, { projection: { _id: 0, account: 0, guest: 0, snap: 0 } }).sort({ _id: 1 }).toArray() as Promise<AdminOrder[]>;
const out = (s: AdminOrderStatus) => ADMIN_FLOW.includes(s);

function nextOrder(o: StoredOrder, c: Change, now: string): StoredOrder {
  if (c.status === 'pending') return { ...o, status: c.status, history: { pending: o.history.pending ?? now }, tracking: undefined };
  if (c.status === 'cancelled') return { ...o, status: c.status, history: { ...o.history, cancelled: now }, tracking: undefined };
  const upTo = ADMIN_FLOW.indexOf(c.status);
  const history = {
    ...(o.history.pending && { pending: o.history.pending }),
    ...Object.fromEntries(ADMIN_FLOW.slice(0, upTo + 1).map(s => [s, o.history[s] ?? now])),
  };
  const shipped = upTo >= ADMIN_FLOW.indexOf('shipped');
  return { ...o, status: c.status, history, tracking: shipped ? (c.tracking ?? o.tracking) : undefined };
}

async function moveOrderStock(o: AdminOrder, status: AdminOrderStatus) {
  const counted = await products.find({ slug: { $in: o.lines.map(l => l.slug) } }).toArray();
  const moves = o.lines
    .filter(l => counted.find(p => p.slug === l.slug)?.sizes[l.size].stock !== undefined)
    .map(l => ({ slug: l.slug, size: l.size, delta: out(status) ? -l.qty : l.qty }));
  if (moves.length) await moveStock(moves, `Order ${o.id} ${out(status) ? 'paid' : 'cancelled'}`, true);
}

export async function markPaid(id: string, payment: NonNullable<AdminOrder['payment']>) {
  const o = await orders.findOneAndUpdate(
    { id, 'history.paid': { $exists: false } },
    { $set: { status: 'paid', 'history.paid': new Date().toISOString(), payment }, $unset: { 'history.cancelled': '' } },
  );
  if (o) await moveOrderStock(o, 'paid');
  return !!o;
}

export async function cancelUnpaid(id: string) {
  await orders.updateOne({ id, status: 'pending' }, { $set: { status: 'cancelled', 'history.cancelled': new Date().toISOString() } });
}

export const adminOrders = Router();

adminOrders.get('/admin/orders', async (_req, res) => {
  res.json(await all());
});

adminOrders.post('/admin/orders/:id/paid', async (req, res) => {
  const o = await orders.findOne({ id: req.params.id });
  if (!o) throw new Problem('That order no longer exists. Reload the page.', 404);
  if (o.status !== 'pending') throw new Problem(`${o.id} isn't awaiting payment.`, 409);
  const session = await currentSession(req);
  if (!(await markPaid(o.id, { by: 'admin', email: session!.email }))) throw new Problem(`${o.id} is already paid.`, 409);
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
  for (const o of found) {
    const to = list.find(x => x.id === o.id)!.status;
    if (!o.history.paid && to !== 'pending' && to !== 'cancelled') throw new Problem(`${o.id} isn't paid yet. Mark it paid first.`, 409);
    if (o.history.paid && to === 'pending') throw new Problem(`${o.id} is already paid.`, 409);
  }

  const now = new Date().toISOString();
  for (const o of found) {
    const c = list.find(x => x.id === o.id)!;
    await orders.replaceOne({ id: o.id }, nextOrder(o, c, now));
    if (out(o.status) !== out(c.status)) await moveOrderStock(o, c.status);
  }
  res.json(await all());
});
