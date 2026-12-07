import type { Request, Response } from 'express';
import { getContact, getSettings, saveSettings } from '../services/settings.ts';
import { checkSettings } from '../validators/settings.ts';

export async function get(_req: Request, res: Response) {
  res.json(await getSettings());
}

export async function save(req: Request, res: Response) {
  res.json(await saveSettings(checkSettings(req.body?.settings)));
}

export async function contact(_req: Request, res: Response) {
  res.json(await getContact());
}
