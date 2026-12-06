import type { AdminInquiry } from '@/types';
import { inquiries } from '../models/inquiry.ts';
import { limiter } from '../utils/limiter.ts';
import { Problem } from '../utils/problem.ts';
import { checkInquiry } from '../validators/inquiry.ts';

const sends = limiter('wholesale', 10, 60 * 60_000);

export async function sendInquiry(body: unknown, ip: string) {
  if (await sends.locked(ip)) throw new Problem('Too many inquiries from here. Wait an hour, or message us on WhatsApp.', 429);
  const inquiry = checkInquiry(body);
  await sends.hit(ip);
  await inquiries.insertOne({ ...inquiry, at: new Date() });
}

export async function listInquiries() {
  const found = await inquiries.find().sort({ at: -1 }).limit(500).toArray();
  return found.map(({ _id, at, ...i }): AdminInquiry => ({ ...i, id: _id.toHexString(), at: at.toISOString() }));
}
