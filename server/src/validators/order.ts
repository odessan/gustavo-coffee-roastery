import { isEmail } from '@/api/admin';
import { ADMIN_FLOW } from '@/lib/admin';
import { SIZES } from '@/lib/admin-products';
import { GRINDS, MAX_QTY } from '@/lib/options';
import type { CartLine, ShippingArea } from '@/types';
import type { StatusChange } from '../models/order.ts';
import { isObj, isSlug, phoneDigits } from '../utils/checks.ts';
import { Problem } from '../utils/problem.ts';

const GRIND_IDS: string[] = ['whole-bean', ...GRINDS.map((g) => g.id)];
const STATUSES: string[] = ['pending', ...ADMIN_FLOW, 'cancelled'];

const text = (v: unknown, max: number) => (typeof v === 'string' && v.trim() && v.length <= max ? v.trim() : undefined);

function checkLines(lines: unknown): CartLine[] {
  if (
    !Array.isArray(lines) ||
    !lines.length ||
    lines.length > 50 ||
    !lines.every(
      (l) =>
        isObj(l) &&
        isSlug(l.slug) &&
        SIZES.includes(l.size as never) &&
        GRIND_IDS.includes(l.grind as string) &&
        Number.isInteger(l.qty) &&
        (l.qty as number) >= 1 &&
        (l.qty as number) <= MAX_QTY,
    )
  )
    throw new Problem('Your cart has something we can’t sell. Check it and try again.');
  return lines as CartLine[];
}

export function checkOrderForm(body: unknown) {
  const b = isObj(body) ? body : {};
  const lines = checkLines(b.lines);
  const contact = isObj(b.contact) ? b.contact : {};
  const address = isObj(b.address) ? b.address : {};
  const email = text(contact.email, 200);
  const phone = text(contact.phone, 40);
  if (!email || !isEmail(email)) throw new Problem('Enter a valid email address.');
  if (!phone || phoneDigits(phone).length < 8) throw new Problem('Enter a phone number we can WhatsApp.');
  const name = text(address.name, 100);
  const street = text(address.street, 300);
  const city = text(address.city, 100);
  const postal = text(address.postal, 12);
  if (!name || !street || !city || !postal) throw new Problem('Fill in your name, street address, city and postal code.');
  if (!/^\d{5}$/.test(postal)) throw new Problem('Enter a 5-digit postal code.');
  const note = address.note === undefined || address.note === '' ? undefined : text(address.note, 500);
  if (address.note && !note) throw new Problem('Keep the courier note under 500 characters.');
  const area = checkArea(address.area);
  const option = text(b.option, 80);
  if (!option) throw new Problem('Pick a delivery option.');
  return { lines, email: email.toLowerCase(), phone, option, address: { name, street, city, postal, note, area } };
}

export function checkArea(v: unknown): ShippingArea {
  const a = isObj(v) ? v : {};
  const label = text(a.label, 300);
  if (!Number.isSafeInteger(a.id) || (a.id as number) <= 0 || !label) throw new Problem('Pick your area so we can price shipping.');
  return { id: a.id as number, label, city: text(a.city, 100) ?? '', postal: text(a.postal, 12) ?? '' };
}

export function checkQuote(body: unknown) {
  const b = isObj(body) ? body : {};
  return { lines: checkLines(b.lines), destination: checkArea(b.area).id };
}

export function checkAreaSearch(q: unknown) {
  const s = typeof q === 'string' ? q.trim() : '';
  if (s.length < 3 || s.length > 60) throw new Problem('Type at least 3 letters of your area or postal code.');
  return s;
}

export function checkStatusChanges(changes: unknown): StatusChange[] {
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
  return changes as StatusChange[];
}

export type OrderForm = ReturnType<typeof checkOrderForm>;

export const NO_MATCH = "We can't find that order. Check the number and the email or phone you ordered with.";

export function checkTrackQuery(body: unknown) {
  const { number, contact }: Record<string, unknown> = isObj(body) ? body : {};
  if (typeof number !== 'string' || typeof contact !== 'string' || number.length > 40 || contact.length > 200) throw new Problem(NO_MATCH, 404);
  return { id: number.trim().replace(/^#/, '').toUpperCase(), who: contact.trim().toLowerCase() };
}
