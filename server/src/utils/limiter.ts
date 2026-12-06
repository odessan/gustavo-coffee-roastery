import { limits } from '../models/limit.ts';

export function limiter(name: string, max: number, window: number) {
  const id = (key: string) => `${name}|${key}`;
  return {
    async hit(key: string) {
      const now = new Date();
      const running = { $gt: ['$until', now] };
      await limits.updateOne(
        { _id: id(key) },
        [{ $set: { count: { $cond: [running, { $add: ['$count', 1] }, 1] }, until: { $cond: [running, '$until', new Date(now.getTime() + window)] } } }],
        { upsert: true },
      );
    },
    async locked(key: string) {
      const t = await limits.findOne({ _id: id(key), until: { $gt: new Date() } });
      return !!t && t.count >= max;
    },
    async clear(key: string) {
      await limits.deleteOne({ _id: id(key) });
    },
  };
}
