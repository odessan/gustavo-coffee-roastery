import { defaultSettings } from '@/api/admin';
import type { StoreSettings } from '@/types';
import { lists } from '../models/list.ts';

export async function getSettings() {
  return { ...defaultSettings, ...(await lists.findOne({ _id: 'settings' }))?.settings };
}

export async function saveSettings(next: StoreSettings) {
  await lists.replaceOne({ _id: 'settings' }, { settings: next }, { upsert: true });
  return next;
}
