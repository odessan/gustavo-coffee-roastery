import type { Request, Response } from 'express';
import { currentCustomer, customerOf, ownOrder } from '../middlewares/auth.ts';
import * as checkout from '../services/checkout.ts';
import { GUEST_COOKIE, newToken, readCookie, setCookie } from '../utils/cookies.ts';
import { checkOrderForm, checkTrackQuery } from '../validators/order.ts';

export async function placeOrder(req: Request, res: Response) {
  const form = checkOrderForm(req.body);
  const customer = await currentCustomer(req);
  const existing = customer ? undefined : readCookie(req, GUEST_COOKIE);
  const guest = existing ?? newToken();
  const placed = await checkout.placeOrder(form, customer ? { account: customer._id } : { guest });
  if (!customer && !existing) setCookie(res, GUEST_COOKIE, guest, 90 * 86_400_000);
  res.status(201).json(placed);
}

export async function getOrder(req: Request, res: Response) {
  res.json(checkout.toPlaced(await ownOrder(req)));
}

export async function trackOrder(req: Request, res: Response) {
  const { id, who } = checkTrackQuery(req.body);
  res.json(await checkout.trackOrder(id, who, req.ip));
}

export async function accountOrders(req: Request, res: Response) {
  res.json(await checkout.ordersFor(customerOf(req)._id));
}
