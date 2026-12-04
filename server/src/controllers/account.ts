import type { Request, Response } from 'express';
import type { SavedAddress } from '@/types';
import { currentCustomer, customerOf } from '../middlewares/auth.ts';
import * as account from '../services/account.ts';
import { EXPIRED, requestReset, setPassword } from '../services/password-reset.ts';
import { CUSTOMER_COOKIE, readCookie, setCookie } from '../utils/cookies.ts';
import { Problem } from '../utils/problem.ts';
import { resendConfirmation, verify, VERIFY_EXPIRED } from '../services/verify-email.ts';
import { checkNewPassword, checkResetRequest, checkSignIn, checkSignUp, checkToken, checkWishlistChange } from '../validators/account.ts';

export async function signUp(req: Request, res: Response) {
  const input = checkSignUp(req.body);
  const { token, customer } = await account.signUp(input, req.body?.wishlist, req.ip ?? '');
  setCookie(res, CUSTOMER_COOKIE, token, account.SESSION_TTL);
  res.status(201).json(customer);
}

export async function signIn(req: Request, res: Response) {
  const { email, password } = checkSignIn(req.body, account.CUSTOMER_WRONG);
  const { token, customer } = await account.signIn(email, password, req.body?.wishlist, req.ip);
  setCookie(res, CUSTOMER_COOKIE, token, account.SESSION_TTL);
  res.json(customer);
}

export async function current(req: Request, res: Response) {
  const customer = await currentCustomer(req);
  if (!customer) throw new Problem('Sign in to continue.', 401);
  res.json(account.customerView(customer));
}

export async function signOut(req: Request, res: Response) {
  await account.signOut(readCookie(req, CUSTOMER_COOKIE));
  res.clearCookie(CUSTOMER_COOKIE, { path: '/api' });
  res.status(204).end();
}

export function addresses(req: Request, res: Response) {
  const { address } = customerOf(req);
  res.json(address ? [address] : ([] as SavedAddress[]));
}

export function wishlist(req: Request, res: Response) {
  res.json(customerOf(req).wishlist);
}

export async function saveWishlist(req: Request, res: Response) {
  const { slug, saved } = checkWishlistChange(req.body);
  res.json(await account.saveWishlist(customerOf(req), slug, saved));
}

export async function requestPasswordReset(req: Request, res: Response) {
  await requestReset('customer', checkResetRequest(req.body), req.ip ?? '');
  res.status(204).end();
}

export async function newPassword(req: Request, res: Response) {
  const { token, password } = checkNewPassword(req.body, 8, EXPIRED);
  await setPassword('customer', token, password);
  res.clearCookie(CUSTOMER_COOKIE, { path: '/api' });
  res.status(204).end();
}

export async function verifyEmail(req: Request, res: Response) {
  await verify(checkToken(req.body, VERIFY_EXPIRED));
  res.status(204).end();
}

export async function resendVerification(req: Request, res: Response) {
  await resendConfirmation(customerOf(req));
  res.status(204).end();
}
