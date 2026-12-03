import { MongoClient, type ObjectId } from 'mongodb';
import type { AdminCategory, AdminOrder, AdminProduct, SavedAddress, StockEntry, StoreSettings, WholesaleInquiry } from '@/types';

export type StoredOrder = AdminOrder & { account?: ObjectId; guest?: string; snap?: string };

export const client = new MongoClient(process.env.MONGO_URL ?? 'mongodb://127.0.0.1:27017/gustavo', { ignoreUndefined: true });
const db = client.db();

export const products = db.collection<AdminProduct & { position: number }>('products');
export const stock = db.collection<StockEntry>('stock');
export const lists = db.collection<{ _id: 'categories' | 'settings'; list?: AdminCategory[]; settings?: StoreSettings }>('lists');
export const orders = db.collection<StoredOrder>('orders');
export const admins = db.collection<{ email: string; password: string }>('admins');
export const sessions = db.collection<{ _id: string; email: string; expiresAt: Date }>('sessions');
export const customers = db.collection<{ email: string; name: string; password: string; address?: SavedAddress; wishlist: string[]; createdAt: Date }>('customers');
export const customerSessions = db.collection<{ _id: string; customer: ObjectId; expiresAt: Date }>('customerSessions');
export const counters = db.collection<{ _id: string; seq: number }>('counters');
export const inquiries = db.collection<WholesaleInquiry & { at: Date }>('inquiries');

const orderNumber = (id: string) => Number(/^GCR-(\d+)$/.exec(id)?.[1] ?? 0);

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
  ]);
  const ids = await orders.find({}, { projection: { id: 1 } }).toArray();
  await counters.updateOne({ _id: 'orders' }, { $max: { seq: Math.max(0, ...ids.map(o => orderNumber(o.id))) } }, { upsert: true });
}
