import type { ObjectId } from 'mongodb';
import type { AdminOrder, AdminOrderStatus } from '@/types';
import { db } from '../config/db.ts';

export type StoredOrder = AdminOrder & { account?: ObjectId; guest?: string; snap?: string };
export type StatusChange = { id: string; status: AdminOrderStatus; tracking?: string };

export const orders = db.collection<StoredOrder>('orders');
export const counters = db.collection<{ _id: string; seq: number }>('counters');

export const orderNumber = (id: string) => Number(/^GCR-(\d+)$/.exec(id)?.[1] ?? 0);

export const allOrders = () =>
  orders.find({}, { projection: { _id: 0, account: 0, guest: 0, snap: 0 } }).sort({ _id: 1 }).toArray() as Promise<AdminOrder[]>;

export async function nextOrderId() {
  const c = await counters.findOneAndUpdate({ _id: 'orders' }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: 'after' });
  return `GCR-${String(c!.seq).padStart(4, '0')}`;
}
