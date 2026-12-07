import { courierLabel, orderTotal } from '@/lib/admin';
import { orders, type StoredOrder } from '../models/order.ts';
import { isObj } from '../utils/checks.ts';
import { apiBase, midtrans, signed, snapBase } from '../utils/midtrans.ts';
import { Problem } from '../utils/problem.ts';
import { toPlaced } from './checkout.ts';
import { cancelUnpaid, markPaid } from './orders.ts';

const METHODS = ['other_qris', 'gopay', 'shopeepay', 'bca_va', 'bni_va', 'bri_va', 'permata_va', 'echannel', 'other_va'];
const FAILED = ['deny', 'cancel', 'expire', 'failure'];

type Status = { order_id: string; gross_amount: string; transaction_status: string; fraud_status?: unknown; payment_type?: unknown };

async function apply(o: StoredOrder, n: Status) {
  if (Number(n.gross_amount) !== orderTotal(o)) throw new Problem('The amount does not match the order.', 409);
  const settled = n.transaction_status === 'settlement' || n.transaction_status === 'capture';
  if (settled && (n.fraud_status === undefined || n.fraud_status === 'accept'))
    await markPaid(o.id, { by: 'midtrans', method: typeof n.payment_type === 'string' ? n.payment_type : undefined });
  else if (FAILED.includes(n.transaction_status)) await cancelUnpaid(o.id);
}

export async function handleNotification(n: unknown) {
  if (!isObj(n) || !signed(n)) throw new Problem('Signature does not match.', 403);
  const o = await orders.findOne({ id: n.order_id as string });
  if (!o) throw new Problem('Order not found.', 404);
  await apply(o, n as Status);
}

export async function startPayment(o: StoredOrder, origin: string | undefined) {
  if (o.status !== 'pending') throw new Problem('This order is no longer waiting for payment.', 409);
  const clientKey = process.env.MIDTRANS_CLIENT_KEY;
  if (!process.env.MIDTRANS_SERVER_KEY || !clientKey) throw new Problem("Online payment isn't set up yet. WhatsApp us to order.", 503);
  let token = o.snap;
  if (!token) {
    const site = process.env.SITE_URL ?? origin;
    const r = await midtrans(`${snapBase()}/v1/transactions`, {
      transaction_details: { order_id: o.id, gross_amount: orderTotal(o) },
      item_details: [
        ...o.lines.map(l => ({ id: `${l.slug}-${l.size}`, price: l.price, quantity: l.qty, name: `${l.name} ${l.size}`.slice(0, 50) })),
        ...(o.shipping?.cost ? [{ id: 'shipping', price: o.shipping.cost, quantity: 1, name: `Shipping ${courierLabel(o.shipping)}`.slice(0, 50) }] : []),
      ],
      customer_details: { first_name: o.address?.name ?? o.customer.name, email: o.email, phone: o.phone },
      enabled_payments: METHODS,
      ...(site && { callbacks: { finish: `${site}/order/${o.id}/thanks` } }),
    });
    if (typeof r.data.token !== 'string') {
      console.error(`Midtrans refused ${o.id}: ${r.status} ${JSON.stringify(r.data.error_messages ?? '')}`);
      throw new Problem("We couldn't open the payment window. Try again in a minute.", 502);
    }
    token = r.data.token;
    await orders.updateOne({ id: o.id }, { $set: { snap: token } });
  }
  return { token, clientKey, script: `${snapBase()}/snap.js` };
}

export async function refreshPayment(o: StoredOrder) {
  if (o.status === 'pending' && o.snap && process.env.MIDTRANS_SERVER_KEY) {
    const r = await midtrans(`${apiBase()}/${encodeURIComponent(o.id)}/status`).catch(() => undefined);
    const s = r?.data;
    if (s && s.order_id === o.id && typeof s.transaction_status === 'string' && typeof s.gross_amount === 'string') {
      await apply(o, s as Status);
      o = (await orders.findOne({ id: o.id }))!;
    }
  }
  return toPlaced(o);
}

export async function cancelPayment(o: StoredOrder) {
  await cancelUnpaid(o.id);
  return toPlaced((await orders.findOne({ id: o.id }))!);
}
