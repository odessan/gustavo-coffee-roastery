import { isEmail } from '@/api/admin';
import type { WholesaleInquiry } from '@/types';
import { isObj } from '../utils/checks.ts';
import { Problem } from '../utils/problem.ts';

const FIELDS = ['name', 'company', 'email', 'phone', 'businessType', 'city', 'setup', 'volume', 'notes'] as const;

export function checkInquiry(v: unknown): WholesaleInquiry {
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
