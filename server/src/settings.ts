import { Router } from 'express';
import { SETTINGS_FIX, defaultSettings, settingsErrors } from '@/api/admin';
import type { StoreSettings } from '@/types';
import { isCount, isObj, isStrings } from './catalog.ts';
import { lists } from './db.ts';
import { Problem } from './http.ts';

const TEXT = ['name', 'email', 'whatsapp', 'days', 'address', 'city', 'cutoff', 'notifyEmail'] as const;
const NOTICES = ['low', 'sold', 'paid', 'sheet'] as const;

function checkSettings(v: unknown): StoreSettings {
  const bad = new Problem('Check the settings and save again.');
  if (!isObj(v) || !TEXT.every(k => typeof v[k] === 'string')) throw bad;
  const s = v as unknown as StoreSettings;
  if (
    !['dot', 'comma'].includes(s.priceFormat) ||
    !['flat', 'live'].includes(s.rates) ||
    !isCount(s.freeOver) ||
    !isStrings(s.methods, ['qris', 'ewallet', 'va', 'card']) ||
    !isObj(s.notices) ||
    !NOTICES.every(k => typeof s.notices[k] === 'boolean') ||
    !Array.isArray(s.zones) ||
    !s.zones.every(z => isObj(z) && typeof z.id === 'string' && typeof z.name === 'string' && typeof z.days === 'string' && isCount(z.rate))
  )
    throw bad;
  if (Object.keys(settingsErrors(s)).length) throw new Problem(SETTINGS_FIX);

  const trim = (k: (typeof TEXT)[number]) => [k, s[k].trim()];
  return {
    ...(Object.fromEntries(TEXT.map(trim)) as Pick<StoreSettings, (typeof TEXT)[number]>),
    cutoff: s.cutoff,
    priceFormat: s.priceFormat,
    rates: s.rates,
    freeOver: s.freeOver,
    methods: s.methods,
    notices: Object.fromEntries(NOTICES.map(k => [k, s.notices[k]])) as StoreSettings['notices'],
    zones: s.zones.map(z => ({ id: z.id, name: z.name.trim(), rate: z.rate, days: z.days.trim() })),
  };
}

export const settings = Router();

settings.get('/admin/settings', async (_req, res) => {
  res.json({ ...defaultSettings, ...(await lists.findOne({ _id: 'settings' }))?.settings });
});

settings.put('/admin/settings', async (req, res) => {
  const next = checkSettings(req.body?.settings);
  await lists.replaceOne({ _id: 'settings' }, { settings: next }, { upsert: true });
  res.json(next);
});
