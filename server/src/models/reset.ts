import { db } from '../config/db.ts';

export type ResetKind = 'admin' | 'customer';

export const resets = db.collection<{ _id: string; kind: ResetKind | 'verify'; email: string; expiresAt: Date }>('resets');
