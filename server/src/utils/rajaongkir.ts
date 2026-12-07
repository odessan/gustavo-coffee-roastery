import { shippingCache } from '../models/cache.ts';
import { isObj } from './checks.ts';
import { Problem } from './problem.ts';

const BASE = 'https://rajaongkir.komerce.id/api/v1';
export const COURIERS = 'jne:sentral';

export const stubbed = () => !process.env.RAJAONGKIR_KEY && process.env.NODE_ENV !== 'production';

export function origin() {
  const id = Number(process.env.RAJAONGKIR_ORIGIN);
  if (!process.env.RAJAONGKIR_KEY || !Number.isSafeInteger(id) || id <= 0) {
    console.error('Shipping needs RAJAONGKIR_KEY and RAJAONGKIR_ORIGIN (the roastery area id).');
    throw new Problem("Shipping rates aren't set up yet. WhatsApp us to order.", 503);
  }
  return id;
}

export async function rajaongkir(path: string, form?: Record<string, string | number>): Promise<Record<string, unknown>[]> {
  const res = await fetch(`${BASE}${path}`, {
    method: form ? 'POST' : 'GET',
    headers: { key: process.env.RAJAONGKIR_KEY ?? '', accept: 'application/json', ...(form && { 'content-type': 'application/x-www-form-urlencoded' }) },
    body: form && new URLSearchParams(Object.entries(form).map(([k, v]) => [k, String(v)])),
    signal: AbortSignal.timeout(15_000),
  }).catch(() => undefined);
  const json: unknown = await res?.json().catch(() => undefined);
  if (res?.status === 404) return [];
  if (!res?.ok || !isObj(json) || !Array.isArray(json.data)) {
    console.error(`RajaOngkir ${path} failed: ${res?.status ?? 'no answer'} ${JSON.stringify(isObj(json) ? json.meta : '')}`);
    throw new Problem("We can't price shipping right now. Try again in a minute, or WhatsApp us.", 502);
  }
  return json.data.filter(isObj);
}

export async function cached<T>(key: string, ms: number, load: () => Promise<T>): Promise<T> {
  const hit = await shippingCache.findOne({ _id: key, until: { $gt: new Date() } });
  if (hit) return hit.data as T;
  const data = await load();
  await shippingCache.updateOne({ _id: key }, { $set: { data, until: new Date(Date.now() + ms) } }, { upsert: true });
  return data;
}
