import { roastSheet } from '@/lib/admin';
import { lists } from '../models/list.ts';
import { allOrders } from '../models/order.ts';
import { roastSheetNotice } from './email.ts';

const JAKARTA = 7 * 60 * 60 * 1000;

export function sheetDue(now: Date) {
  const local = new Date(now.getTime() + JAKARTA);
  const day = local.getUTCDay();
  const hour = local.getUTCHours();
  return day >= 1 && day <= 6 && hour >= 7 && hour < 12 ? local.toISOString().slice(0, 10) : undefined;
}

export async function claimSheetDay(date: string) {
  try {
    const r = await lists.updateOne({ _id: 'roast-sheet', sentOn: { $ne: date } }, { $set: { sentOn: date } }, { upsert: true });
    return r.modifiedCount + r.upsertedCount > 0;
  } catch (e) {
    if ((e as { code?: number }).code === 11000) return false;
    throw e;
  }
}

export async function sendRoastSheet(now = new Date()) {
  const date = sheetDue(now);
  if (!date || !(await claimSheetDay(date))) return;
  const orders = (await allOrders()).filter((o) => !o.sample);
  const day = new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  roastSheetNotice(roastSheet(orders), day);
}

export function startRoastSheetTimer() {
  const tick = () => void sendRoastSheet().catch((e) => console.error(e));
  tick();
  return setInterval(tick, 60_000).unref();
}
