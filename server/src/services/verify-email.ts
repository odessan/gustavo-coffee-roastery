import { customers } from '../models/customer.ts';
import { resets } from '../models/reset.ts';
import { newToken, tokenId } from '../utils/cookies.ts';
import { limiter } from '../utils/limiter.ts';
import { siteUrl } from '../utils/links.ts';
import { Problem } from '../utils/problem.ts';
import { confirmEmail } from './email.ts';
import type { SignedInCustomer } from './account.ts';

const TTL = 7 * 86_400_000;
export const VERIFY_EXPIRED = 'This confirmation link has expired or was already used. Sign in to get a new one.';
const resends = limiter('verify-resend', 3, 60 * 60_000);

export async function sendConfirmation(email: string, name: string) {
  const token = newToken();
  await resets.insertOne({ _id: tokenId(token), kind: 'verify', email, expiresAt: new Date(Date.now() + TTL) });
  confirmEmail(email, name, `${siteUrl()}/account?verify=${token}`);
}

export async function resendConfirmation(customer: SignedInCustomer) {
  if (customer.verifiedAt) return;
  if (await resends.locked(customer.email)) throw new Problem('We’ve sent 3 links in the last hour. Wait an hour, then try again.', 429);
  await resends.hit(customer.email);
  await sendConfirmation(customer.email, customer.name);
}

export async function verify(token: string) {
  const found = await resets.findOneAndDelete({ _id: tokenId(token), kind: 'verify', expiresAt: { $gt: new Date() } });
  if (!found) throw new Problem(VERIFY_EXPIRED);
  const r = await customers.updateOne({ email: found.email }, { $min: { verifiedAt: new Date() } });
  if (!r.matchedCount) throw new Problem(VERIFY_EXPIRED);
  await resets.deleteMany({ kind: 'verify', email: found.email });
}
