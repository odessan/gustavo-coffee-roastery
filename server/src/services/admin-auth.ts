import { admins, sessions } from '../models/admin.ts';
import { newToken, tokenId } from '../utils/cookies.ts';
import { limiter } from '../utils/limiter.ts';
import { passwordMatches, unknownUser } from '../utils/password.ts';
import { Problem } from '../utils/problem.ts';

const SHORT = 12 * 3_600_000;
const LONG = 30 * 86_400_000;
export const ADMIN_WRONG = "That email and password don't match. Try again, or reset your password.";
const signIns = limiter('admin-sign-in', 5, 15 * 60_000);

export async function sessionFor(token?: string) {
  return token ? sessions.findOne({ _id: tokenId(token), expiresAt: { $gt: new Date() } }) : null;
}

export async function signIn(email: string, password: string, keep: boolean, ip: string | undefined) {
  const key = `${ip}|${email}`;
  if (await signIns.locked(key)) throw new Problem('Too many tries. Wait 15 minutes, then try again.', 429);

  const admin = await admins.findOne({ email });
  const matches = await passwordMatches(password, admin?.password ?? unknownUser);
  if (!admin || !matches) {
    await signIns.hit(key);
    throw new Problem(ADMIN_WRONG, 401);
  }
  await signIns.clear(key);

  const token = newToken();
  const ttl = keep ? LONG : SHORT;
  await sessions.insertOne({ _id: tokenId(token), email: admin.email, expiresAt: new Date(Date.now() + ttl) });
  return { token, ttl, email: admin.email };
}

export async function signOut(token?: string) {
  if (token) await sessions.deleteOne({ _id: tokenId(token) });
}
