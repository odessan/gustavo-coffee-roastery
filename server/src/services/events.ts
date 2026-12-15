import { randomUUID } from 'node:crypto';
import { Binary } from 'mongodb';
import { slugify } from '@/lib/admin-products';
import type { AdminEvent, ShopEvent } from '@/types';
import { eventPhotos, events } from '../models/event.ts';
import { Problem } from '../utils/problem.ts';

const UNSAVED_MS = 24 * 3_600_000;

const photoIds = (e: Pick<AdminEvent, 'cover' | 'photos'>) => [...new Set([e.cover, ...e.photos].flatMap(p => p?.id ?? []))];

async function keepPhotos(e: Pick<AdminEvent, 'cover' | 'photos'>) {
  const ids = photoIds(e);
  const { matchedCount } = await eventPhotos.updateMany({ _id: { $in: ids } }, { $unset: { expiresAt: '' } });
  if (matchedCount !== ids.length) throw new Problem('A photo is no longer on the server. Remove it and add it again.');
}

export const adminEvents = () => events.find({}, { projection: { _id: 0 } }).sort({ startsOn: -1 }).toArray();

export const shopEvents = () =>
  events.find({ status: 'live' }, { projection: { _id: 0, status: 0 } }).sort({ startsOn: 1 }).toArray() as Promise<ShopEvent[]>;

export async function createEvent(e: Omit<AdminEvent, 'slug'>): Promise<AdminEvent> {
  await keepPhotos(e);
  const base = slugify(e.title).slice(0, 80).replace(/-$/, '') || 'event';
  for (let n = base === 'new' ? 2 : 1; ; n++) {
    const event = { ...e, slug: n === 1 ? base : `${base}-${n}` };
    try {
      await events.insertOne({ ...event });
      return event;
    } catch (err) {
      if ((err as { code?: number }).code !== 11000) throw err;
    }
  }
}

export async function updateEvent(slug: string, e: Omit<AdminEvent, 'slug'>): Promise<AdminEvent> {
  await keepPhotos(e);
  const event = { ...e, slug };
  const old = await events.findOneAndReplace({ slug }, event);
  if (!old) throw new Problem('That event no longer exists. Reload the page.', 404);
  const kept = photoIds(e);
  await eventPhotos.deleteMany({ _id: { $in: photoIds(old).filter(id => !kept.includes(id)) } });
  return event;
}

export async function deleteEvent(slug: string) {
  const old = await events.findOneAndDelete({ slug });
  if (old) await eventPhotos.deleteMany({ _id: { $in: photoIds(old) } });
}

export async function addPhoto(data: Buffer) {
  const id = randomUUID();
  await eventPhotos.insertOne({ _id: id, data: new Binary(data), expiresAt: new Date(Date.now() + UNSAVED_MS) });
  return { id };
}

export async function photoData(id: string) {
  const found = await eventPhotos.findOne({ _id: id });
  if (!found) throw new Problem('Not found.', 404);
  return Buffer.from(found.data.value());
}
