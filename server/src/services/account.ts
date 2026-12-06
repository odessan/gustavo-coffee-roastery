import type { ObjectId } from 'mongodb';
import type { Customer } from '@/types';
import { customerSessions, customers } from '../models/customer.ts';
import { isSlug } from '../utils/checks.ts';
import { newToken, tokenId } from '../utils/cookies.ts';
import { limiter } from '../utils/limiter.ts';
import { hashPassword, passwordMatches, unknownUser } from '../utils/password.ts';
import { Problem } from '../utils/problem.ts';
import { sendConfirmation } from './verify-email.ts';

export const SESSION_TTL = 30 * 86_400_000;
export const CUSTOMER_WRONG = "That email and password don't match. Try again.";
const signIns = limiter('customer-sign-in', 5, 15 * 60_000);
const signUps = limiter('sign-up', 50, 60 * 60_000);
const MAX_WISHLIST = 200;

const slugs = (v: unknown) => (Array.isArray(v) ? v.filter(isSlug) : []);
const view = (c: { name: string; email: string; verifiedAt?: Date }): Customer => ({ name: c.name, email: c.email, verified: !!c.verifiedAt });

export async function customerFor(token?: string) {
  const session = token && (await customerSessions.findOne({ _id: tokenId(token), expiresAt: { $gt: new Date() } }));
  return session ? customers.findOne({ _id: session.customer }) : null;
}

export type SignedInCustomer = NonNullable<Awaited<ReturnType<typeof customerFor>>>;
export { view as customerView };

async function startSession(id: ObjectId, wishlist: unknown) {
  const token = newToken();
  await customerSessions.insertOne({ _id: tokenId(token), customer: id, expiresAt: new Date(Date.now() + SESSION_TTL) });
  const merge = slugs(wishlist);
  if (merge.length) await customers.updateOne({ _id: id }, { $addToSet: { wishlist: { $each: merge } } });
  return token;
}

export async function signUp(input: { name: string; email: string; password: string }, wishlist: unknown, ip: string) {
  if (await signUps.locked(ip)) throw new Problem('Too many new accounts from here. Wait an hour, then try again.', 429);
  await signUps.hit(ip);

  if (await customers.findOne({ email: input.email })) throw new Problem('An account with that email already exists. Sign in instead.', 409);
  const doc = { email: input.email, name: input.name, password: await hashPassword(input.password), wishlist: [], createdAt: new Date() };
  const { insertedId } = await customers.insertOne(doc).catch((e) => {
    if (e?.code === 11000) throw new Problem('An account with that email already exists. Sign in instead.', 409);
    throw e;
  });
  await sendConfirmation(doc.email, doc.name);
  return { token: await startSession(insertedId, wishlist), customer: view(doc) };
}

export async function signIn(email: string, password: string, wishlist: unknown, ip: string | undefined) {
  const key = `${ip}|${email}`;
  if (await signIns.locked(key)) throw new Problem('Too many tries. Wait 15 minutes, then try again.', 429);

  const customer = await customers.findOne({ email });
  const matches = await passwordMatches(password, customer?.password ?? unknownUser);
  if (!customer || !matches) {
    await signIns.hit(key);
    throw new Problem(CUSTOMER_WRONG, 401);
  }
  await signIns.clear(key);
  return { token: await startSession(customer._id, wishlist), customer: view(customer) };
}

export async function signOut(token?: string) {
  if (token) await customerSessions.deleteOne({ _id: tokenId(token) });
}

export async function saveWishlist(customer: SignedInCustomer, slug: string, saved: boolean) {
  const { _id, wishlist } = customer;
  const next = saved ? [slug, ...wishlist.filter((s) => s !== slug)].slice(0, MAX_WISHLIST) : wishlist.filter((s) => s !== slug);
  await customers.updateOne({ _id }, { $set: { wishlist: next } });
  return next;
}
