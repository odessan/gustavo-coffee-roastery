import type { AdminProduct, Size } from '@/types';
import { db } from '../config/db.ts';

export const products = db.collection<AdminProduct & { position: number }>('products');

const HIDE = { projection: { _id: 0, position: 0 } };
export const allProducts = () => products.find({}, HIDE).sort({ position: 1 }).toArray() as Promise<AdminProduct[]>;
export const liveProducts = () => products.find({ status: 'live', category: { $ne: '' } }, HIDE).sort({ position: 1 }).toArray();
export const incStock = (slug: string, size: Size, delta: number) =>
  products.updateOne({ slug }, { $inc: { [`sizes.${size}.stock`]: delta } });
