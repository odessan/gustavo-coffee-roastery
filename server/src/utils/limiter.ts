export function limiter(max: number, window: number) {
  const tries = new Map<string, { count: number; until: number }>();
  return {
    hit(key: string) {
      const now = Date.now();
      const t = tries.get(key);
      tries.set(key, t && t.until > now ? { count: t.count + 1, until: t.until } : { count: 1, until: now + window });
      if (tries.size > 10_000) for (const [k, v] of tries) if (v.until <= now) tries.delete(k);
    },
    locked(key: string) {
      const t = tries.get(key);
      return !!t && t.until > Date.now() && t.count >= max;
    },
    clear(key: string) {
      tries.delete(key);
    },
  };
}
