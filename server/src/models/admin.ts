import { db } from '../config/db.ts';

export const admins = db.collection<{ email: string; password: string }>('admins');
export const sessions = db.collection<{ _id: string; email: string; expiresAt: Date }>('sessions');
