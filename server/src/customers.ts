import { Router, type Request, type RequestHandler } from 'express';
import type { ObjectId } from 'mongodb';
import { isEmail } from '@/api/admin';
import type { Customer, SavedAddress } from '@/types';
import { hashPassword, limiter, newToken, passwordMatches, readCookie, setCookie, tokenId, unknownUser } from './auth.ts';
import { customerSessions, customers } from './db.ts';
import { Problem } from './http.ts';

const COOKIE = 'gcr_customer';
const TTL = 30 * 86_400_000;
const WRONG = "That email and password don't match. Try again.";
const signIns = limiter(5, 15 * 60_000);
const signUps = limiter(50, 60 * 60_000);
const MAX_WISHLIST = 200;

export const isSlug = (v: unknown): v is string => typeof v === 'string' && /^[a-z0-9-]{1,120}$/.test(v);
const slugs = (v: unknown) => (Array.isArray(v) ? v.filter(isSlug) : []);

export async function currentCustomer(req: Request) {
  const token = readCookie(req, COOKIE);
  const session = token && (await customerSessions.findOne({ _id: tokenId(token), expiresAt: { $gt: new Date() } }));
  return session ? customers.findOne({ _id: session.customer }) : null;
}

const signedIn = new WeakMap<Request, NonNullable<Awaited<ReturnType<typeof currentCustomer>>>>();
export const customerOf = (req: Request) => signedIn.get(req)!;

export const requireCustomer: RequestHandler = async (req, _res, next) => {
  const customer = await currentCustomer(req);
  if (!customer) throw new Problem('Sign in to continue.', 401);
  signedIn.set(req, customer);
  next();
};

async function startSession(res: Parameters<typeof setCookie>[0], id: ObjectId, wishlist: unknown) {
  const token = newToken();
  await customerSessions.insertOne({ _id: tokenId(token), customer: id, expiresAt: new Date(Date.now() + TTL) });
  setCookie(res, COOKIE, token, TTL);
  const merge = slugs(wishlist);
  if (merge.length) await customers.updateOne({ _id: id }, { $addToSet: { wishlist: { $each: merge } } });
}

const view = (c: { name: string; email: string }): Customer => ({ name: c.name, email: c.email });

export const accounts = Router();

accounts.post('/accounts', async (req, res) => {
  const { name, email, password, wishlist } = req.body ?? {};
  if (typeof name !== 'string' || !name.trim() || name.length > 100) throw new Problem('Enter your name.');
  if (typeof email !== 'string' || !isEmail(email) || email.length > 200) throw new Problem('Enter a valid email address.');
  if (typeof password !== 'string' || password.length < 8 || password.length > 1024) throw new Problem('Use a password of at least 8 characters.');
  if (signUps.locked(req.ip ?? '')) throw new Problem('Too many new accounts from here. Wait an hour, then try again.', 429);
  signUps.hit(req.ip ?? '');

  const address = email.trim().toLowerCase();
  if (await customers.findOne({ email: address })) throw new Problem('An account with that email already exists. Sign in instead.', 409);
  const doc = { email: address, name: name.trim(), password: await hashPassword(password), wishlist: [], createdAt: new Date() };
  const { insertedId } = await customers.insertOne(doc).catch((e) => {
    if (e?.code === 11000) throw new Problem('An account with that email already exists. Sign in instead.', 409);
    throw e;
  });
  await startSession(res, insertedId, wishlist);
  res.status(201).json(view(doc));
});

accounts.post('/session', async (req, res) => {
  const { email, password, wishlist } = req.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string' || !isEmail(email) || !password || password.length > 1024) throw new Problem(WRONG, 401);
  const address = email.trim().toLowerCase();
  const key = `${req.ip}|${address}`;
  if (signIns.locked(key)) throw new Problem('Too many tries. Wait 15 minutes, then try again.', 429);

  const customer = await customers.findOne({ email: address });
  const matches = await passwordMatches(password, customer?.password ?? unknownUser);
  if (!customer || !matches) {
    signIns.hit(key);
    throw new Problem(WRONG, 401);
  }
  signIns.clear(key);
  await startSession(res, customer._id, wishlist);
  res.json(view(customer));
});

accounts.get('/session', async (req, res) => {
  const customer = await currentCustomer(req);
  if (!customer) throw new Problem('Sign in to continue.', 401);
  res.json(view(customer));
});

accounts.delete('/session', async (req, res) => {
  const token = readCookie(req, COOKIE);
  if (token) await customerSessions.deleteOne({ _id: tokenId(token) });
  res.clearCookie(COOKIE, { path: '/api' });
  res.status(204).end();
});

accounts.get('/account/addresses', (req, res) => {
  const { address } = customerOf(req);
  res.json(address ? [address] : ([] as SavedAddress[]));
});

accounts.get('/account/wishlist', (req, res) => {
  res.json(customerOf(req).wishlist);
});

accounts.put('/account/wishlist', async (req, res) => {
  const { slug, saved } = req.body ?? {};
  if (!isSlug(slug) || typeof saved !== 'boolean') throw new Problem('Pick a coffee to save.');
  const { _id, wishlist } = customerOf(req);
  const next = saved ? [slug, ...wishlist.filter((s) => s !== slug)].slice(0, MAX_WISHLIST) : wishlist.filter((s) => s !== slug);
  await customers.updateOne({ _id }, { $set: { wishlist: next } });
  res.json(next);
});
