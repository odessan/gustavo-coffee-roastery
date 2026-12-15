import { eventErrors, MAX_PHOTOS } from '@/lib/events';
import type { AdminEvent, EventPhoto } from '@/types';
import { isObj } from '../utils/checks.ts';
import { Problem } from '../utils/problem.ts';

const MAX_BYTES = 1_450_000;

const bad = () => new Problem('This event couldn’t be read. Reload the page and try again.');

function text(v: unknown) {
  if (v === undefined) return '';
  if (typeof v !== 'string') throw bad();
  return v.trim();
}

function photo(v: unknown): EventPhoto {
  if (!isObj(v) || typeof v.id !== 'string') throw bad();
  return { id: v.id, alt: text(v.alt) || undefined };
}

export function checkEvent(v: unknown): Omit<AdminEvent, 'slug'> {
  if (!isObj(v) || (v.status !== 'live' && v.status !== 'draft') || !Array.isArray(v.photos)) throw bad();
  if (v.photos.length > MAX_PHOTOS) throw new Problem(`An event can have up to ${MAX_PHOTOS} photos besides the cover.`);
  const event = {
    title: text(v.title),
    startsOn: text(v.startsOn),
    endsOn: text(v.endsOn) || undefined,
    time: text(v.time) || undefined,
    place: text(v.place),
    mapUrl: text(v.mapUrl) || undefined,
    summary: text(v.summary),
    body: text(v.body) || undefined,
    cover: v.cover === undefined ? undefined : photo(v.cover),
    photos: v.photos.map(photo),
    status: v.status as AdminEvent['status'],
  };
  const [error] = Object.values(eventErrors({ ...event, slug: '' }, event.status === 'live'));
  if (error) throw new Problem(error);
  return event;
}

export function checkPhoto(v: unknown) {
  const base64 = typeof v === 'string' && /^data:image\/jpeg;base64,([A-Za-z0-9+/]+=*)$/.exec(v)?.[1];
  const data = Buffer.from(base64 || '', 'base64');
  if (data.length < 4 || data.readUIntBE(0, 3) !== 0xffd8ff) throw new Problem('That file isn’t a photo we can use. Try a JPG.');
  if (data.length > MAX_BYTES) throw new Problem('That photo is too large. Try a smaller one.');
  return data;
}
