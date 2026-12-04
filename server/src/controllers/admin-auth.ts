import type { Request, Response } from 'express';
import { currentAdmin } from '../middlewares/auth.ts';
import * as adminAuth from '../services/admin-auth.ts';
import { EXPIRED, requestReset, setPassword } from '../services/password-reset.ts';
import { ADMIN_COOKIE, readCookie, setCookie } from '../utils/cookies.ts';
import { Problem } from '../utils/problem.ts';
import { checkNewPassword, checkResetRequest, checkSignIn } from '../validators/account.ts';

export async function signIn(req: Request, res: Response) {
  const { email, password } = checkSignIn(req.body, adminAuth.ADMIN_WRONG);
  const keep = req.body?.keep === true;
  const session = await adminAuth.signIn(email, password, keep, req.ip);
  setCookie(res, ADMIN_COOKIE, session.token, keep ? session.ttl : undefined);
  res.json({ email: session.email });
}

export async function current(req: Request, res: Response) {
  const session = await currentAdmin(req);
  if (!session) throw new Problem('Sign in to continue.', 401);
  res.json({ email: session.email });
}

export async function signOut(req: Request, res: Response) {
  await adminAuth.signOut(readCookie(req, ADMIN_COOKIE));
  res.clearCookie(ADMIN_COOKIE, { path: '/api' });
  res.status(204).end();
}

export async function requestPasswordReset(req: Request, res: Response) {
  await requestReset('admin', checkResetRequest(req.body), req.ip ?? '');
  res.status(204).end();
}

export async function newPassword(req: Request, res: Response) {
  const { token, password } = checkNewPassword(req.body, 12, EXPIRED);
  await setPassword('admin', token, password);
  res.clearCookie(ADMIN_COOKIE, { path: '/api' });
  res.status(204).end();
}
