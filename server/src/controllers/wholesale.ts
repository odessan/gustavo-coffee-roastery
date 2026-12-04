import type { Request, Response } from 'express';
import { listInquiries, sendInquiry } from '../services/wholesale.ts';

export async function send(req: Request, res: Response) {
  await sendInquiry(req.body, req.ip ?? '');
  res.status(204).end();
}

export async function list(_req: Request, res: Response) {
  res.json(await listInquiries());
}
