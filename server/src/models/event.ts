import type { Binary } from 'mongodb';
import type { AdminEvent } from '@/types';
import { db } from '../config/db.ts';

export const events = db.collection<AdminEvent>('events');
export const eventPhotos = db.collection<{ _id: string; data: Binary; expiresAt?: Date }>('eventPhotos');
