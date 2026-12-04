import { createHash, timingSafeEqual } from 'node:crypto';
import { isObj } from './checks.ts';
import { Problem } from './problem.ts';

const production = () => process.env.MIDTRANS_PRODUCTION === 'true';
export const snapBase = () => (production() ? 'https://app.midtrans.com/snap' : 'https://app.sandbox.midtrans.com/snap');
export const apiBase = () => (production() ? 'https://api.midtrans.com/v2' : 'https://api.sandbox.midtrans.com/v2');

export async function midtrans(url: string, body?: unknown): Promise<{ status: number; data: Record<string, unknown> }> {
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

export const signed = (n: Record<string, unknown>) => {
  const key = process.env.MIDTRANS_SIGNATURE_KEY || process.env.MIDTRANS_SERVER_KEY;
  if (!key) throw new Problem('Payments are not set up.', 503);
  const fields = [n.order_id, n.status_code, n.gross_amount, n.signature_key, n.transaction_status];
  if (!fields.every(f => typeof f === 'string')) return false;
  const expected = createHash('sha512').update(`${n.order_id}${n.status_code}${n.gross_amount}${key}`).digest();
  const got = Buffer.from(n.signature_key as string, 'hex');
  return got.length === expected.length && timingSafeEqual(got, expected);
};
