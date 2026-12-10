import type { AdminCategory, StoreSettings } from '@/types';
import { db } from '../config/db.ts';

export const lists = db.collection<{ _id: 'categories' | 'settings' | 'roast-sheet'; list?: AdminCategory[]; settings?: StoreSettings; sentOn?: string }>('lists');

export const allCategories = async () => (await lists.findOne({ _id: 'categories' }))?.list ?? [];
