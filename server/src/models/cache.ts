import { db } from '../config/db.ts';

export const shippingCache = db.collection<{ _id: string; data: unknown; until: Date }>('shippingCache');
