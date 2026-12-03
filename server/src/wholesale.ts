import { Router } from 'express';
import { isEmail } from '@/api/admin';
import type { AdminInquiry, WholesaleInquiry } from '@/types';
import { limiter } from './auth.ts';
import { isObj } from './catalog.ts';
import { inquiries } from './db.ts';
import { Problem } from './http.ts';

const FIELDS = ['name', 'company', 'email', 'phone', 'businessType', 'city', 'setup', 'volume', 'notes'] as const;
const sends = limiter(10, 60 * 60_000);

function checkInquiry(v: unknown): WholesaleInquiry {
  if (!isObj(v)) throw new Problem('Check the form and send it again.');
  const t = (k: (typeof FIELDS)[number]) => {
    const s = v[k] ?? '';
    if (typeof s !== 'string' || s.length > (k === 'notes' ? 4000 : 200)) throw new Problem('Check the form and send it again.');
    return s.trim();
  };
  const i: WholesaleInquiry = {
    name: t('name'),
    company: t('company'),
    email: t('email'),
    phone: t('phone'),
    businessType: t('businessType') || undefined,
    city: t('city'),
    setup: t('setup') || undefined,
    volume: t('volume') || undefined,
    notes: t('notes'),
  };
  if (!i.name) throw new Problem('Enter your name.');
  if (!isEmail(i.email)) throw new Problem('Enter a valid email address.');
  return i;
}

export const wholesale = Router();

wholesale.post('/wholesale', async (req, res) => {
  const ip = req.ip ?? '';
  if (sends.locked(ip)) throw new Problem('Too many inquiries from here. Wait an hour, or message us on WhatsApp.', 429);
  const inquiry = checkInquiry(req.body);
  sends.hit(ip);
  await inquiries.insertOne({ ...inquiry, at: new Date() });
  res.status(204).end();
});

wholesale.get('/admin/wholesale', async (_req, res) => {
  const list = await inquiries.find().sort({ at: -1 }).limit(500).toArray();
  res.json(list.map(({ _id, at, ...i }): AdminInquiry => ({ ...i, id: _id.toHexString(), at: at.toISOString() })));
});
