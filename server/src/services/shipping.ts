import type { ShippingArea, ShippingOption } from '@/types';
import { limiter } from '../utils/limiter.ts';
import { Problem } from '../utils/problem.ts';
import { cached, COURIERS, origin, rajaongkir, stubbed } from '../utils/rajaongkir.ts';

const DAY = 86_400_000;
const OFFERED: Record<string, { name: string; services: Record<string, string> }> = {
  jne: { name: 'JNE', services: { REG: 'REG', YES: 'YES', OKE: 'OKE', CTC: 'CTC', CTCYES: 'CTC YES' } },
  sentral: { name: 'Sentral Cargo', services: { 'DARAT NON ELEKTRONIK': 'Darat' } },
};
const lookups = limiter('shipping', 120, 60 * 60_000);

export async function guard(ip: string | undefined) {
  const key = ip ?? 'unknown';
  if (await lookups.locked(key)) throw new Problem('Too many shipping lookups. Wait a few minutes, then try again.', 429);
  await lookups.hit(key);
}

const text = (v: unknown) => (typeof v === 'string' || typeof v === 'number' ? String(v).trim() : '');

export async function searchAreas(q: string): Promise<ShippingArea[]> {
  if (stubbed()) return [{ id: 1, label: `[Test area, no RajaOngkir key] ${q}`, city: 'Jakarta Barat', postal: '11460' }];
  const search = q.toLowerCase();
  return cached(`area|${search}`, 30 * DAY, async () =>
    (await rajaongkir(`/destination/domestic-destination?search=${encodeURIComponent(search)}&limit=10&offset=0`)).flatMap(d => {
      const id = Number(d.id);
      const label = text(d.label);
      return Number.isSafeInteger(id) && id > 0 && label ? [{ id, label, city: text(d.city_name), postal: text(d.zip_code) }] : [];
    }),
  );
}

export async function rates(destination: number, grams: number): Promise<ShippingOption[]> {
  if (stubbed()) return [{ id: 'test:TEST', name: 'Test rate', service: 'no RajaOngkir key', etd: '', cost: 10_000 * Math.ceil(grams / 1000) }];
  const from = origin();
  return cached(`rate|${from}|${destination}|${grams}`, DAY / 4, async () =>
    (await rajaongkir('/calculate/domestic-cost', { origin: from, destination, weight: grams, courier: COURIERS })).flatMap(r => {
      const cost = Number(r.cost);
      const code = text(r.code).toLowerCase();
      const service = text(r.service);
      const label = OFFERED[code]?.services[service];
      return Number.isSafeInteger(cost) && cost > 0 && label ? [{ id: `${code}:${service}`, name: OFFERED[code].name, service: label, etd: text(r.etd), cost }] : [];
    }),
  );
}
