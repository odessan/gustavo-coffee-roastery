import { MongoClient } from 'mongodb';
import type { AdminCategory, AdminOrder, AdminProduct, StockEntry, StoreSettings } from '@/types';

export const client = new MongoClient(process.env.MONGO_URL ?? 'mongodb://127.0.0.1:27017/gustavo', { ignoreUndefined: true });
const db = client.db();

export const products = db.collection<AdminProduct & { position: number }>('products');
export const stock = db.collection<StockEntry>('stock');
export const lists = db.collection<{ _id: 'categories' | 'settings'; list?: AdminCategory[]; settings?: StoreSettings }>('lists');
export const orders = db.collection<AdminOrder>('orders');
export const admins = db.collection<{ email: string; password: string }>('admins');
export const sessions = db.collection<{ _id: string; email: string; expiresAt: Date }>('sessions');

export async function ensureIndexes() {
  await Promise.all([
    products.createIndex({ slug: 1 }, { unique: true }),
    products.createIndex({ position: 1 }),
    stock.createIndex({ id: 1 }, { unique: true }),
    stock.createIndex({ at: -1 }),
    orders.createIndex({ id: 1 }, { unique: true }),
    admins.createIndex({ email: 1 }, { unique: true }),
    sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
  ]);
}
