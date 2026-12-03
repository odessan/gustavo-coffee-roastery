import { createHash, timingSafeEqual } from 'node:crypto';
import { Router } from 'express';
import { itemsTotal } from '@/lib/admin';
import { isObj } from './catalog.ts';
import { ownOrder, toPlaced } from './checkout.ts';
import { orders, type StoredOrder } from './db.ts';
import { Problem } from './http.ts';
import { cancelUnpaid, markPaid } from './orders.ts';

const METHODS = ['other_qris', 'gopay', 'shopeepay', 'bca_va', 'bni_va', 'bri_va', 'permata_va', 'echannel', 'other_va'];
const FAILED = ['deny', 'cancel', 'expire', 'failure'];

const production = () => process.env.MIDTRANS_PRODUCTION === 'true';
const snapBase = () => (production() ? 'https://app.midtrans.com/snap' : 'https://app.sandbox.midtrans.com/snap');
const apiBase = () => (production() ? 'https://api.midtrans.com/v2' : 'https://api.sandbox.midtrans.com/v2');

async function midtrans(url: string, body?: unknown): Promise<{ status: number; data: Record<string, unknown> }> {
  const res = await fetch(url, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      authorization: `Basic ${Buffer.from(`${process.env.MIDTRANS_SERVER_KEY}:`).toString('base64')}`,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });
  const data: unknown = await res.json().catch(() => ({}));
  return { status: res.status, data: isObj(data) ? data : {} };
}

type Status = { order_id: string; gross_amount: string; transaction_status: string; fraud_status?: unknown; payment_type?: unknown };

async function apply(o: StoredOrder, n: Status) {
  if (Number(n.gross_amount) !== itemsTotal(o)) throw new Problem('The amount does not match the order.', 409);
  const settled = n.transaction_status === 'settlement' || n.transaction_status === 'capture';
  if (settled && (n.fraud_status === undefined || n.fraud_status === 'accept'))
    await markPaid(o.id, { by: 'midtrans', method: typeof n.payment_type === 'string' ? n.payment_type : undefined });
  else if (FAILED.includes(n.transaction_status)) await cancelUnpaid(o.id);
}

const signed = (n: Record<string, unknown>) => {
  const key = process.env.MIDTRANS_SIGNATURE_KEY || process.env.MIDTRANS_SERVER_KEY;
  if (!key) throw new Problem('Payments are not set up.', 503);
  const fields = [n.order_id, n.status_code, n.gross_amount, n.signature_key, n.transaction_status];
  if (!fields.every(f => typeof f === 'string')) return false;
  const expected = createHash('sha512').update(`${n.order_id}${n.status_code}${n.gross_amount}${key}`).digest();
  const got = Buffer.from(n.signature_key as string, 'hex');
  return got.length === expected.length && timingSafeEqual(got, expected);
};

export const payments = Router();

payments.post('/payments/midtrans/notification', async (req, res) => {
  const n: unknown = req.body;
  if (!isObj(n) || !signed(n)) throw new Problem('Signature does not match.', 403);
  const o = await orders.findOne({ id: n.order_id as string });
  if (!o) throw new Problem('Order not found.', 404);
  await apply(o, n as Status);
  res.json({ ok: true });
});

payments.post('/orders/:id/pay', async (req, res) => {
  const o = await ownOrder(req);
  if (o.status !== 'pending') throw new Problem('This order is no longer waiting for payment.', 409);
  const clientKey = process.env.MIDTRANS_CLIENT_KEY;
  if (!process.env.MIDTRANS_SERVER_KEY || !clientKey) throw new Problem("Online payment isn't set up yet. WhatsApp us to order.", 503);
  let token = o.snap;
  if (!token) {
    const site = process.env.SITE_URL ?? req.get('origin');
    const r = await midtrans(`${snapBase()}/v1/transactions`, {
      transaction_details: { order_id: o.id, gross_amount: itemsTotal(o) },
      item_details: o.lines.map(l => ({ id: `${l.slug}-${l.size}`, price: l.price, quantity: l.qty, name: `${l.name} ${l.size}`.slice(0, 50) })),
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
  res.json({ token, clientKey, script: `${snapBase()}/snap.js` });
});

payments.post('/orders/:id/check', async (req, res) => {
  let o = await ownOrder(req);
  if (o.status === 'pending' && o.snap && process.env.MIDTRANS_SERVER_KEY) {
    const r = await midtrans(`${apiBase()}/${encodeURIComponent(o.id)}/status`).catch(() => undefined);
    const s = r?.data;
    if (s && s.order_id === o.id && typeof s.transaction_status === 'string' && typeof s.gross_amount === 'string') {
      await apply(o, s as Status);
      o = (await orders.findOne({ id: o.id }))!;
    }
  }
  res.json(toPlaced(o));
});

payments.post('/orders/:id/cancel', async (req, res) => {
  const o = await ownOrder(req);
  await cancelUnpaid(o.id);
  res.json(toPlaced((await orders.findOne({ id: o.id }))!));
});
