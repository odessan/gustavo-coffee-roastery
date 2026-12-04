import type { Request, Response } from 'express';
import { ownOrder } from '../middlewares/auth.ts';
import * as payments from '../services/payments.ts';

export async function notification(req: Request, res: Response) {
  await payments.handleNotification(req.body);
  res.json({ ok: true });
}

export async function pay(req: Request, res: Response) {
  res.json(await payments.startPayment(await ownOrder(req), req.get('origin')));
}

export async function check(req: Request, res: Response) {
  res.json(await payments.refreshPayment(await ownOrder(req)));
}

export async function cancel(req: Request, res: Response) {
  res.json(await payments.cancelPayment(await ownOrder(req)));
}
