import { Router, type Request } from 'express';
import { isEmail } from '@/api/admin';
import { SIZES } from '@/lib/admin-products';
import { GRINDS, MAX_QTY, sizeLabel } from '@/lib/options';
import type { AdminOrderLine, CartLine, OrderStatus, PlacedOrder } from '@/types';
import { limiter, newToken, readCookie, setCookie, tokenId } from './auth.ts';
import { isObj } from './catalog.ts';
import { currentCustomer, customerOf, isSlug } from './customers.ts';
import { counters, customers, lists, orders, products, type StoredOrder } from './db.ts';
import { Problem } from './http.ts';

const GUEST = 'gcr_guest';
const GRIND_IDS: string[] = ['whole-bean', ...GRINDS.map((g) => g.id)];
const NOT_FOUND = 'Order not found.';
const NO_MATCH = "We can't find that order. Check the number and the email or phone you ordered with.";
const tracking = limiter(10, 15 * 60_000);

const CUSTOMER_STATUS: Record<StoredOrder['status'], OrderStatus> = {
  pending: 'pending',
  paid: 'paid',
  packed: 'roasting',
  shipped: 'shipped',
  delivered: 'delivered',
  cancelled: 'cancelled',
};

export const phoneDigits = (s: string) => s.replace(/\D/g, '').replace(/^0/, '62');

export function toPlaced(o: StoredOrder): PlacedOrder {
  const subtotal = o.lines.reduce((sum, l) => sum + l.price * l.qty, 0);
  return {
    id: o.id,
    placedAt: o.placedAt,
    status: CUSTOMER_STATUS[o.status],
    lines: o.lines.map(({ slug, size, grind, qty, price, name, image }) => ({ slug, size, grind, qty, price, name, image })),
    subtotal,
    total: subtotal,
    contact: { email: o.email ?? '', phone: o.phone ?? '' },
    address: {
      name: o.address?.name ?? o.customer.name,
      street: o.address?.street ?? '',
      city: o.address?.city ?? o.customer.city,
      postal: o.address?.postal ?? '',
      note: o.address?.note,
    },
    tracking: o.tracking,
    sample: o.sample,
  };
}

const text = (v: unknown, max: number) => (typeof v === 'string' && v.trim() && v.length <= max ? v.trim() : undefined);

function readForm(body: unknown) {
  const b = isObj(body) ? body : {};
  const lines = b.lines;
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
  const note = address.note === undefined || address.note === '' ? undefined : text(address.note, 500);
  if (address.note && !note) throw new Problem('Keep the courier note under 500 characters.');
  return { lines: lines as CartLine[], email: email.toLowerCase(), phone, address: { name, street, city, postal, note } };
}

async function priced(cart: CartLine[]): Promise<AdminOrderLine[]> {
  const found = await products.find({ slug: { $in: cart.map((l) => l.slug) }, status: 'live', category: { $ne: '' } }).toArray();
  const categories = (await lists.findOne({ _id: 'categories' }))?.list ?? [];
  return cart.map((l) => {
    const p = found.find((x) => x.slug === l.slug && categories.some((c) => c.id === x.category));
    const size = p?.sizes[l.size];
    if (!p || !size?.on || !size.price) throw new Problem('A coffee in your cart is no longer sold. Remove it and try again.', 409);
    const wanted = cart.filter((x) => x.slug === l.slug && x.size === l.size).reduce((n, x) => n + x.qty, 0);
    if (size.stock !== undefined && size.stock < wanted)
      throw new Problem(
        size.stock <= 0
          ? `${p.name} ${sizeLabel(l.size)} is sold out. Remove it from your cart.`
          : `Only ${size.stock} bags of ${p.name} ${sizeLabel(l.size)} left. Lower the amount in your cart.`,
        409,
      );
    return { slug: p.slug, name: p.name, image: p.image ?? '', size: l.size, grind: l.grind, qty: l.qty, price: size.price };
  });
}

async function nextId() {
  const c = await counters.findOneAndUpdate({ _id: 'orders' }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: 'after' });
  return `GCR-${String(c!.seq).padStart(4, '0')}`;
}

function guestToken(req: Request) {
  return readCookie(req, GUEST);
}

export const checkout = Router();

checkout.post('/orders', async (req, res) => {
  const form = readForm(req.body);
  const lines = await priced(form.lines);
  const customer = await currentCustomer(req);
  let guest: string | undefined;
  if (!customer) {
    guest = guestToken(req);
    if (!guest) {
      guest = newToken();
      setCookie(res, GUEST, guest, 90 * 86_400_000);
    }
  }
  const now = new Date().toISOString();
  const order: StoredOrder = {
    id: await nextId(),
    placedAt: now,
    status: 'pending',
    history: { pending: now },
    customer: { name: form.address.name, city: form.address.city, orderNumber: (await orders.countDocuments({ email: form.email })) + 1 },
    address: form.address,
    phone: form.phone,
    email: form.email,
    lines,
    ...(customer ? { account: customer._id } : { guest: tokenId(guest!) }),
  };
  await orders.insertOne({ ...order });
  if (customer) await customers.updateOne({ _id: customer._id }, { $set: { address: { ...form.address, phone: form.phone } } });
  res.status(201).json(toPlaced(order));
});

export async function ownOrder(req: Request) {
  const o = await orders.findOne({ id: String(req.params.id) });
  const customer = o?.account ? await currentCustomer(req) : null;
  const guest = guestToken(req);
  const mine = o && ((customer && o.account?.equals(customer._id)) || (guest && o.guest === tokenId(guest)));
  if (!mine) throw new Problem(NOT_FOUND, 404);
  return o;
}

checkout.get('/orders/:id', async (req, res) => {
  res.json(toPlaced(await ownOrder(req)));
});

checkout.post('/orders/track', async (req, res) => {
  const { number, contact } = req.body ?? {};
  if (typeof number !== 'string' || typeof contact !== 'string' || number.length > 40 || contact.length > 200) throw new Problem(NO_MATCH, 404);
  const id = number.trim().replace(/^#/, '').toUpperCase();
  const who = contact.trim().toLowerCase();
  const keys = [`${req.ip}|n|${id}`, `${req.ip}|c|${who}`];
  if (keys.some((k) => tracking.locked(k))) throw new Problem('Too many tries. Wait 15 minutes, then try again.', 429);

  const o = await orders.findOne({ id });
  const phone = phoneDigits(who);
  const match =
    o && (who.includes('@') ? o.email === who : phone.length >= 8 && !!o.phone && phone === phoneDigits(o.phone));
  if (!match) {
    keys.forEach((k) => tracking.hit(k));
    throw new Problem(NO_MATCH, 404);
  }
  res.json(toPlaced(o));
});

checkout.get('/account/orders', async (req, res) => {
  const list = await orders.find({ account: customerOf(req)._id }).sort({ placedAt: -1 }).toArray();
  res.json(list.map(toPlaced));
});
