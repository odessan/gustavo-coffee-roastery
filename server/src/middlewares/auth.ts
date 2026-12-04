import type { Request, RequestHandler } from 'express';
import { customerFor, type SignedInCustomer } from '../services/account.ts';
import { sessionFor } from '../services/admin-auth.ts';
import { ownedOrder } from '../services/checkout.ts';
import { ADMIN_COOKIE, CUSTOMER_COOKIE, GUEST_COOKIE, readCookie } from '../utils/cookies.ts';
import { Problem } from '../utils/problem.ts';

export const currentAdmin = (req: Request) => sessionFor(readCookie(req, ADMIN_COOKIE));
export const currentCustomer = (req: Request) => customerFor(readCookie(req, CUSTOMER_COOKIE));
export const ownOrder = (req: Request) =>
  ownedOrder(String(req.params.id), readCookie(req, CUSTOMER_COOKIE), readCookie(req, GUEST_COOKIE), req.query.key);

const signedIn = new WeakMap<Request, SignedInCustomer>();
export const customerOf = (req: Request) => signedIn.get(req)!;

export const requireAdmin: RequestHandler = async (req, _res, next) => {
  if (!(await currentAdmin(req))) throw new Problem('Your session has ended. Sign in again.', 401);
  next();
};

export const requireCustomer: RequestHandler = async (req, _res, next) => {
  const customer = await currentCustomer(req);
  if (!customer) throw new Problem('Sign in to continue.', 401);
  signedIn.set(req, customer);
  next();
};
