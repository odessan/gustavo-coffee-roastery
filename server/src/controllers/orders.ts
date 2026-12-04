import type { Request, Response } from 'express';
import { currentAdmin } from '../middlewares/auth.ts';
import * as orders from '../services/orders.ts';
import { checkStatusChanges } from '../validators/order.ts';

export async function list(_req: Request, res: Response) {
  res.json(await orders.listOrders());
}

export async function markOrderPaid(req: Request, res: Response) {
  const session = await currentAdmin(req);
  res.json(await orders.markPaidByAdmin(String(req.params.id), session!.email));
}

export async function changeStatus(req: Request, res: Response) {
  res.json(await orders.changeStatus(checkStatusChanges(req.body?.changes)));
}
