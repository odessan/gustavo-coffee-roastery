import type { RequestHandler } from 'express';
import { Problem } from '../utils/problem.ts';

export const sameOrigin: RequestHandler = (req, _res, next) => {
  const origin = req.get('origin');
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method) || origin === undefined) return next();
  let host: string | undefined;
  try {
    host = new URL(origin).host;
  } catch {}
  if (host !== req.get('host')) throw new Problem('This request came from another site and was blocked.', 403);
  next();
};
