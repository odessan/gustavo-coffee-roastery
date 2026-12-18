import type { ObjectId } from 'mongodb';
import type { ReviewStatus } from '@/types';
import { db } from '../config/db.ts';

export const reviews = db.collection<{ account: ObjectId; order: string; slug: string; coffee: string; name: string; rating: number; text: string; at: Date; status: ReviewStatus }>('reviews');
