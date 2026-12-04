import type { WholesaleInquiry } from '@/types';
import { db } from '../config/db.ts';

export const inquiries = db.collection<WholesaleInquiry & { at: Date }>('inquiries');
