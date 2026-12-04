import type { StockEntry } from '@/types';
import { db } from '../config/db.ts';

export const stock = db.collection<StockEntry>('stock');

export const stockHistory = () =>
  stock
    .find({}, { projection: { _id: 0 } })
    .sort({ at: -1 })
    .toArray() as Promise<StockEntry[]>;
