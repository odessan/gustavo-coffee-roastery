import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { Router, type Request, type RequestHandler } from 'express';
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

async function passwordMatches(password: string, stored: string) {
  const [, salt, hash] = stored.split(':');
  return timingSafeEqual(await scrypt(password, Buffer.from(salt, 'base64'), 64), Buffer.from(hash, 'base64'));
}

const unknownUser = await hashPassword(randomBytes(16).toString('hex'));
const tries = new Map<string, { count: number; until: number }>();

function failed(key: string) {
  const now = Date.now();
  const t = tries.get(key);
  tries.set(key, t && t.until > now ? { count: t.count + 1, until: t.until } : { count: 1, until: now + LOCKOUT });
  if (tries.size > 10_000) for (const [k, v] of tries) if (v.until <= now) tries.delete(k);
}

const lockedOut = (key: string) => {
  const t = tries.get(key);
  return !!t && t.until > Date.now() && t.count >= MAX_TRIES;
};

const tokenId = (token: string) => createHash('sha256').update(token).digest('base64url');

function cookieToken(req: Request) {
  for (const part of req.headers.cookie?.split(';') ?? []) {
    const [name, value] = part.trim().split('=');
    if (name === COOKIE && value) return value;
  }
}

async function currentSession(req: Request) {
  const token = cookieToken(req);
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
  if (lockedOut(key)) throw new Problem('Too many tries. Wait 15 minutes, then try again.', 429);

  const admin = await admins.findOne({ email: address });
  const matches = await passwordMatches(password, admin?.password ?? unknownUser);
  if (!admin || !matches) {
    failed(key);
    throw new Problem(WRONG, 401);
  }
  tries.delete(key);

  const token = randomBytes(32).toString('base64url');
  const ttl = keep === true ? LONG : SHORT;
  await sessions.insertOne({ _id: tokenId(token), email: admin.email, expiresAt: new Date(Date.now() + ttl) });
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/api',
    ...(keep === true && { maxAge: ttl }),
  });
  res.json({ email: admin.email });
});

auth.get('/admin/session', async (req, res) => {
  const session = await currentSession(req);
  if (!session) throw new Problem('Sign in to continue.', 401);
  res.json({ email: session.email });
});

auth.delete('/admin/session', async (req, res) => {
  const token = cookieToken(req);
  if (token) await sessions.deleteOne({ _id: tokenId(token) });
  res.clearCookie(COOKIE, { path: '/api' });
  res.status(204).end();
});
