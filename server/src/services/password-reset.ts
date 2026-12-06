import { admins, sessions } from '../models/admin.ts';
import { customerSessions, customers } from '../models/customer.ts';
import { resets, type ResetKind } from '../models/reset.ts';
import { newToken, tokenId } from '../utils/cookies.ts';
import { limiter } from '../utils/limiter.ts';
import { adminUrl, siteUrl } from '../utils/links.ts';
import { hashPassword } from '../utils/password.ts';
import { Problem } from '../utils/problem.ts';
import { passwordReset } from './email.ts';

const TTL = 60 * 60_000;
export const EXPIRED = 'This reset link has expired or was already used. Ask for a new one.';
const perEmail = limiter('reset-email', 3, 60 * 60_000);
const perIp = limiter('reset-ip', 20, 60 * 60_000);

const exists = async (kind: ResetKind, email: string) =>
  !!(kind === 'admin' ? await admins.findOne({ email }) : await customers.findOne({ email }));

export async function requestReset(kind: ResetKind, email: string, ip: string) {
  const key = `${kind}|${email}`;
  if ((await perEmail.locked(key)) || (await perIp.locked(ip))) throw new Problem('Too many reset requests. Wait an hour, then try again.', 429);
  await Promise.all([perEmail.hit(key), perIp.hit(ip)]);
  if (!(await exists(kind, email))) return void console.log(`[email skipped] password reset: no ${kind} account for ${email}`);

  const token = newToken();
  await resets.insertOne({ _id: tokenId(token), kind, email, expiresAt: new Date(Date.now() + TTL) });
  const link = kind === 'admin' ? `${adminUrl()}/sign-in?reset=${token}` : `${siteUrl()}/account?reset=${token}`;
  passwordReset(email, link, kind === 'admin');
}

export async function setPassword(kind: ResetKind, token: string, password: string) {
  const reset = await resets.findOneAndDelete({ _id: tokenId(token), kind, expiresAt: { $gt: new Date() } });
  if (!reset) throw new Problem(EXPIRED);
  const hash = await hashPassword(password);
  if (kind === 'admin') {
    const r = await admins.updateOne({ email: reset.email }, { $set: { password: hash } });
    if (!r.matchedCount) throw new Problem(EXPIRED);
    await sessions.deleteMany({ email: reset.email });
  } else {
    const c = await customers.findOneAndUpdate({ email: reset.email }, { $set: { password: hash }, $min: { verifiedAt: new Date() } });
    if (!c) throw new Problem(EXPIRED);
    await customerSessions.deleteMany({ customer: c._id });
  }
  await resets.deleteMany({ kind, email: reset.email });
}
