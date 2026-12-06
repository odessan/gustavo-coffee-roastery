import { db } from '../config/db.ts';

export const limits = db.collection<{ _id: string; count: number; until: Date }>('limits');
