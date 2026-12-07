import { ADMIN_FLOW } from '@/lib/admin';
import type { AdminOrder, AdminOrderStatus } from '@/types';
import { allOrders, orders, type StatusChange, type StoredOrder } from '../models/order.ts';
import { products } from '../models/product.ts';
import { Problem } from '../utils/problem.ts';
import { orderShipped, paidNotice, paymentReceived } from './email.ts';
import { moveStock } from './stock.ts';

const isOut = (s: AdminOrderStatus) => ADMIN_FLOW.includes(s);

function withStatus(o: StoredOrder, c: StatusChange, now: string): StoredOrder {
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
    .map(l => ({ slug: l.slug, size: l.size, delta: isOut(status) ? -l.qty : l.qty }));
  if (moves.length) await moveStock(moves, `Order ${o.id} ${isOut(status) ? 'paid' : 'cancelled'}`, true);
}

export async function markPaid(id: string, payment: NonNullable<AdminOrder['payment']>) {
  const o = await orders.findOneAndUpdate(
    { id, 'history.paid': { $exists: false } },
    { $set: { status: 'paid', 'history.paid': new Date().toISOString(), payment }, $unset: { 'history.cancelled': '' } },
  );
  if (!o) return false;
  await moveOrderStock(o, 'paid');
  paymentReceived(o);
  paidNotice(o);
  return true;
}

export async function cancelUnpaid(id: string) {
  await orders.updateOne({ id, status: 'pending' }, { $set: { status: 'cancelled', 'history.cancelled': new Date().toISOString() } });
}

export const listOrders = allOrders;

export async function markPaidByAdmin(id: string, email: string) {
  const o = await orders.findOne({ id });
  if (!o) throw new Problem('That order no longer exists. Reload the page.', 404);
  if (o.status !== 'pending') throw new Problem(`${o.id} isn't awaiting payment.`, 409);
  if (!(await markPaid(o.id, { by: 'admin', email }))) throw new Problem(`${o.id} is already paid.`, 409);
  return allOrders();
}

export async function changeStatus(list: StatusChange[]) {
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
    const next = withStatus(o, c, now);
    await orders.replaceOne({ id: o.id }, next);
    if (isOut(o.status) !== isOut(c.status)) await moveOrderStock(o, c.status);
    if (c.status === 'shipped' && (!o.history.shipped || next.tracking !== o.tracking)) orderShipped(next);
  }
  return allOrders();
}
