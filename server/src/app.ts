import express from 'express';
import { onError } from './middlewares/error.ts';
import { api } from './routes/index.ts';

export const app = express();
app.disable('x-powered-by');
const proxy = process.env.TRUST_PROXY;
if (proxy) app.set('trust proxy', /^\d+$/.test(proxy) ? Number(proxy) : proxy);
app.use((_req, res, next) => {
  res.set({
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Cache-Control': 'no-store',
  });
  if (process.env.NODE_ENV === 'production') res.set('Strict-Transport-Security', 'max-age=31536000');
  next();
});
app.use(express.json({ limit: '2mb' }));
app.use('/api', api);
app.use(onError);
