export const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
export const isCount = (v: unknown) => v === undefined || (Number.isSafeInteger(v) && (v as number) >= 0);
export const isStrings = (v: unknown, allowed?: string[]) =>
  Array.isArray(v) && v.every(x => typeof x === 'string' && (!allowed || allowed.includes(x)));
export const isSlug = (v: unknown): v is string => typeof v === 'string' && /^[a-z0-9-]{1,120}$/.test(v);
export const phoneDigits = (s: string) => s.replace(/\D/g, '').replace(/^0/, '62');
