import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { Router, type Request, type RequestHandler, type Response } from 'express';
import { isEmail } from '@/api/admin';
import { admins, sessions } from './db.ts';
import { Problem } from './http.ts';

const scrypt = promisify(scryptCallback) as (password: string, salt: Buffer, length: number) => Promise<Buffer>;
const COOKIE = 'gcr_admin';
const SHORT = 12 * 3_600_000;
const LONG = 30 * 86_400_000;
const WRONG = "That email and password don't match. Try again, or reset your password.";
const MAX_TRIES = 5;
const LOCKOUT = 15 * 60_000;

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `scrypt:${salt.toString('base64')}:${(await scrypt(password, salt, 64)).toString('base64')}`;
}

export async function passwordMatches(password: string, stored: string) {
  const [, salt, hash] = stored.split(':');
  return timingSafeEqual(await scrypt(password, Buffer.from(salt, 'base64'), 64), Buffer.from(hash, 'base64'));
}

export const unknownUser = await hashPassword(randomBytes(16).toString('hex'));

export function limiter(max: number, window: number) {
  const tries = new Map<string, { count: number; until: number }>();
  return {
    hit(key: string) {
      const now = Date.now();
      const t = tries.get(key);
      tries.set(key, t && t.until > now ? { count: t.count + 1, until: t.until } : { count: 1, until: now + window });
      if (tries.size > 10_000) for (const [k, v] of tries) if (v.until <= now) tries.delete(k);
    },
    locked(key: string) {
      const t = tries.get(key);
      return !!t && t.until > Date.now() && t.count >= max;
    },
    clear(key: string) {
      tries.delete(key);
    },
  };
}

const signIns = limiter(MAX_TRIES, LOCKOUT);

export const tokenId = (token: string) => createHash('sha256').update(token).digest('base64url');
export const newToken = () => randomBytes(32).toString('base64url');

export function readCookie(req: Request, name: string) {
  for (const part of req.headers.cookie?.split(';') ?? []) {
    const [key, value] = part.trim().split('=');
    if (key === name && value) return value;
  }
}

export function setCookie(res: Response, name: string, value: string, maxAge?: number) {
  res.cookie(name, value, {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/api',
    ...(maxAge && { maxAge }),
  });
}

export async function currentSession(req: Request) {
  const token = readCookie(req, COOKIE);
  return token ? sessions.findOne({ _id: tokenId(token), expiresAt: { $gt: new Date() } }) : null;
}

export const sameOrigin: RequestHandler = (req, _res, next) => {
  const origin = req.get('origin');
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method) || origin === undefined) return next();
  let host: string | undefined;
  try {
    host = new URL(origin).host;
  } catch {}
  if (host !== req.get('host')) throw new Problem('This request came from another site and was blocked.', 403);
  next();
};

export const requireAdmin: RequestHandler = async (req, _res, next) => {
  if (!(await currentSession(req))) throw new Problem('Your session has ended. Sign in again.', 401);
  next();
};

export const auth = Router();

auth.post('/admin/session', async (req, res) => {
  const { email, password, keep } = req.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string' || !isEmail(email) || !password || password.length > 1024) throw new Problem(WRONG, 401);
  const address = email.trim().toLowerCase();
  const key = `${req.ip}|${address}`;
  if (signIns.locked(key)) throw new Problem('Too many tries. Wait 15 minutes, then try again.', 429);

  const admin = await admins.findOne({ email: address });
  const matches = await passwordMatches(password, admin?.password ?? unknownUser);
  if (!admin || !matches) {
    signIns.hit(key);
    throw new Problem(WRONG, 401);
  }
  signIns.clear(key);

  const token = newToken();
  const ttl = keep === true ? LONG : SHORT;
  await sessions.insertOne({ _id: tokenId(token), email: admin.email, expiresAt: new Date(Date.now() + ttl) });
  setCookie(res, COOKIE, token, keep === true ? ttl : undefined);
  res.json({ email: admin.email });
});

auth.get('/admin/session', async (req, res) => {
  const session = await currentSession(req);
  if (!session) throw new Problem('Sign in to continue.', 401);
  res.json({ email: session.email });
});

auth.delete('/admin/session', async (req, res) => {
  const token = readCookie(req, COOKIE);
  if (token) await sessions.deleteOne({ _id: tokenId(token) });
  res.clearCookie(COOKIE, { path: '/api' });
  res.status(204).end();
});
