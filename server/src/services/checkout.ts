import type { ObjectId } from 'mongodb';
import { courierLabel, itemsTotal } from '@/lib/admin';
import { salePrice } from '@/lib/format';
import { PARCEL_GRAMS, sizeLabel } from '@/lib/options';
import type { AdminOrderLine, CartLine, OrderStatus, PlacedOrder, ShippingQuote, TrackedOrder } from '@/types';
import { customers } from '../models/customer.ts';
import { lists } from '../models/list.ts';
import { nextOrderId, orders, type StoredOrder } from '../models/order.ts';
import { products } from '../models/product.ts';
import { phoneDigits } from '../utils/checks.ts';
import { tokenId } from '../utils/cookies.ts';
import { orderKeyMatches } from '../utils/links.ts';
import { limiter } from '../utils/limiter.ts';
import { Problem } from '../utils/problem.ts';
import { NO_MATCH, type OrderForm } from '../validators/order.ts';
import { customerFor } from './account.ts';
import { orderReceived } from './email.ts';
import { getSettings } from './settings.ts';
import { rates } from './shipping.ts';

const tracking = limiter('tracking', 10, 15 * 60_000);

const CUSTOMER_STATUS: Record<StoredOrder['status'], OrderStatus> = {
  pending: 'pending',
  paid: 'paid',
  packed: 'roasting',
  shipped: 'shipped',
  delivered: 'delivered',
  cancelled: 'cancelled',
};

export function toPlaced(o: StoredOrder): PlacedOrder {
  const subtotal = itemsTotal(o);
  return {
    id: o.id,
    placedAt: o.placedAt,
    status: CUSTOMER_STATUS[o.status],
    lines: o.lines.map(({ slug, size, grind, qty, price, name, image }) => ({ slug, size, grind, qty, price, name, image })),
    subtotal,
    shipping: o.shipping?.cost,
    courier: o.shipping && courierLabel(o.shipping),
    total: subtotal + (o.shipping?.cost ?? 0),
    contact: { email: o.email ?? '', phone: o.phone ?? '' },
    address: {
      name: o.address?.name ?? o.customer.name,
      street: o.address?.street ?? '',
      city: o.address?.city ?? o.customer.city,
      postal: o.address?.postal ?? '',
      note: o.address?.note,
      area: o.address?.area,
    },
    tracking: o.tracking,
    sample: o.sample,
  };
}

async function priced(cart: CartLine[]): Promise<AdminOrderLine[]> {
  const found = await products.find({ slug: { $in: cart.map((l) => l.slug) }, status: 'live', category: { $ne: '' } }).toArray();
  const categories = (await lists.findOne({ _id: 'categories' }))?.list ?? [];
  const { discount } = await getSettings();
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
    return { slug: p.slug, name: p.name, image: p.image ?? '', size: l.size, grind: l.grind, qty: l.qty, price: salePrice(size.price, p.discount ?? discount) };
  });
}

async function quoteFor(lines: AdminOrderLine[], destination: number): Promise<ShippingQuote> {
  const grams = lines.reduce((n, l) => n + PARCEL_GRAMS[l.size] * l.qty, 0);
  const subtotal = lines.reduce((n, l) => n + l.price * l.qty, 0);
  const [options, { shipOffFrom, shipOff }] = await Promise.all([rates(destination, grams), getSettings()]);
  return { options, off: shipOffFrom !== undefined && shipOff && subtotal >= shipOffFrom ? shipOff : 0 };
}

export async function quote(cart: CartLine[], destination: number) {
  return quoteFor(await priced(cart), destination);
}

export async function placeOrder(form: OrderForm, owner: { account: ObjectId } | { guest: string }) {
  const lines = await priced(form.lines);
  const q = await quoteFor(lines, form.address.area.id);
  const pick = q.options.find((o) => o.id === form.option);
  if (!pick) throw new Problem('That delivery option has changed. Pick one again.', 409);
  const off = Math.min(q.off, pick.cost);
  const now = new Date().toISOString();
  const order: StoredOrder = {
    id: await nextOrderId(),
    placedAt: now,
    status: 'pending',
    history: { pending: now },
    customer: { name: form.address.name, city: form.address.city, orderNumber: (await orders.countDocuments({ email: form.email })) + 1 },
    address: form.address,
    phone: form.phone,
    email: form.email,
    lines,
    shipping: { name: pick.name, service: pick.service, etd: pick.etd, cost: pick.cost - off, off },
    ...('account' in owner ? { account: owner.account } : { guest: tokenId(owner.guest) }),
  };
  await orders.insertOne({ ...order });
  if ('account' in owner) await customers.updateOne({ _id: owner.account }, { $set: { address: { ...form.address, phone: form.phone } } });
  orderReceived(order);
  return toPlaced(order);
}

export async function ownedOrder(id: string, customerToken?: string, guestToken?: string, key?: unknown) {
  const o = await orders.findOne({ id });
  const customer = o?.account && !orderKeyMatches(o.id, key) ? await customerFor(customerToken) : null;
  const mine =
    o && (orderKeyMatches(o.id, key) || (customer && o.account?.equals(customer._id)) || (guestToken && o.guest === tokenId(guestToken)));
  if (!mine) throw new Problem('Order not found.', 404);
  return o;
}

export async function trackOrder(id: string, who: string, ip: string | undefined): Promise<TrackedOrder> {
  const keys = [`${ip}|n|${id}`, `${ip}|c|${who}`];
  if ((await Promise.all(keys.map((k) => tracking.locked(k)))).some(Boolean)) throw new Problem('Too many tries. Wait 15 minutes, then try again.', 429);

  const o = await orders.findOne({ id });
  const phone = phoneDigits(who);
  const match =
    o && (who.includes('@') ? o.email === who : phone.length >= 8 && !!o.phone && phone === phoneDigits(o.phone));
  if (!match) {
    await Promise.all(keys.map((k) => tracking.hit(k)));
    throw new Problem(NO_MATCH, 404);
  }
  const { contact: _contact, address: _address, ...tracked } = toPlaced(o);
  return tracked;
}

export async function ordersFor(account: ObjectId) {
  const list = await orders.find({ account, $nor: [{ status: 'cancelled', 'history.paid': { $exists: false } }] }).sort({ placedAt: -1 }).toArray();
  return list.map(toPlaced);
}
