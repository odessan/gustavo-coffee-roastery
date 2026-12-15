import type { Request, Response } from 'express';
import * as events from '../services/events.ts';
import { checkEvent, checkPhoto } from '../validators/event.ts';

export async function shopEvents(_req: Request, res: Response) {
  res.json(await events.shopEvents());
}

export async function photo(req: Request, res: Response) {
  const data = await events.photoData(String(req.params.id));
  res.set('Cache-Control', 'public, max-age=31536000, immutable').type('image/jpeg').send(data);
}

export async function adminEvents(_req: Request, res: Response) {
  res.json(await events.adminEvents());
}

export async function createEvent(req: Request, res: Response) {
  res.status(201).json(await events.createEvent(checkEvent(req.body?.event)));
}

export async function updateEvent(req: Request, res: Response) {
  res.json(await events.updateEvent(String(req.params.slug), checkEvent(req.body?.event)));
}

export async function deleteEvent(req: Request, res: Response) {
  await events.deleteEvent(String(req.params.slug));
  res.json({ ok: true });
}

export async function addPhoto(req: Request, res: Response) {
  res.status(201).json(await events.addPhoto(checkPhoto(req.body?.image)));
}
