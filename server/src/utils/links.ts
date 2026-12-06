import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const secret =
  process.env.LINK_SECRET ||
  (console.warn('LINK_SECRET is not set: order links in emails stop working when the server restarts.'), randomBytes(32).toString('hex'));

export const siteUrl = () => (process.env.SITE_URL ?? 'http://localhost:5173').replace(/\/$/, '');
export const adminUrl = () => (process.env.ADMIN_URL ?? 'http://admin.localhost:5174').replace(/\/$/, '');

export const orderKey = (id: string) => createHmac('sha256', secret).update(`order:${id}`).digest('base64url');

export function orderKeyMatches(id: string, key: unknown) {
  if (typeof key !== 'string') return false;
  const got = Buffer.from(key);
  const expected = Buffer.from(orderKey(id));
  return got.length === expected.length && timingSafeEqual(got, expected);
}

export const orderLink = (id: string) => `${siteUrl()}/order/${encodeURIComponent(id)}/thanks?key=${orderKey(id)}`;
