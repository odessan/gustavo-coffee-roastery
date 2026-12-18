import { admins, sessions } from './admin.ts';
import { shippingCache } from './cache.ts';
import { customerSessions, customers } from './customer.ts';
import { eventPhotos, events } from './event.ts';
import { inquiries } from './inquiry.ts';
import { limits } from './limit.ts';
import { counters, orderNumber, orders } from './order.ts';
import { products } from './product.ts';
import { resets } from './reset.ts';
import { reviews } from './review.ts';
import { stock } from './stock.ts';

export async function ensureIndexes() {
  await Promise.all([
    products.createIndex({ slug: 1 }, { unique: true }),
    products.createIndex({ position: 1 }),
    stock.createIndex({ id: 1 }, { unique: true }),
    stock.createIndex({ at: -1 }),
    orders.createIndex({ id: 1 }, { unique: true }),
    admins.createIndex({ email: 1 }, { unique: true }),
    sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    customers.createIndex({ email: 1 }, { unique: true }),
    customerSessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    orders.createIndex({ account: 1 }),
    inquiries.createIndex({ at: -1 }),
    events.createIndex({ slug: 1 }, { unique: true }),
    eventPhotos.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    reviews.createIndex({ account: 1, slug: 1 }, { unique: true }),
    reviews.createIndex({ slug: 1, status: 1, at: -1 }),
    resets.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    limits.createIndex({ until: 1 }, { expireAfterSeconds: 0 }),
    shippingCache.createIndex({ until: 1 }, { expireAfterSeconds: 0 }),
  ]);
  const ids = await orders.find({}, { projection: { id: 1 } }).toArray();
  await counters.updateOne({ _id: 'orders' }, { $max: { seq: Math.max(0, ...ids.map(o => orderNumber(o.id))) } }, { upsert: true });
}
