import type { RequestHandler } from 'express';
import { Problem } from '../utils/problem.ts';

const site = process.env.SITE_URL ? new URL(process.env.SITE_URL).origin : undefined;
const admin = process.env.ADMIN_URL ? new URL(process.env.ADMIN_URL).origin : undefined;

export const sameOrigin: RequestHandler = (req, _res, next) => {
  const origin = req.get('origin');
  if (process.env.NODE_ENV === 'production' && origin !== undefined && origin !== admin && /^\/admin(\/|$)/i.test(req.path))
    throw new Problem('The admin API only answers the admin site.', 403);
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method) || origin === undefined || origin === site || origin === admin) return next();
  let host: string | undefined;
  try {
    host = new URL(origin).host;
  } catch {}
  if (host !== req.get('host')) throw new Problem('This request came from another site and was blocked.', 403);
  next();
};
