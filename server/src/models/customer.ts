import type { ObjectId } from 'mongodb';
import type { SavedAddress } from '@/types';
import { db } from '../config/db.ts';

export const customers = db.collection<{ email: string; name: string; password: string; address?: SavedAddress; wishlist: string[]; createdAt: Date; verifiedAt?: Date }>('customers');
export const customerSessions = db.collection<{ _id: string; customer: ObjectId; expiresAt: Date }>('customerSessions');
