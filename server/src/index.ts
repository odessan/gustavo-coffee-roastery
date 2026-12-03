import express from 'express';
import { auth, requireAdmin, sameOrigin } from './auth.ts';
import { catalog } from './catalog.ts';
import { checkout } from './checkout.ts';
import { accounts, requireCustomer } from './customers.ts';
import { ensureIndexes } from './db.ts';
import { adminOrders } from './orders.ts';
import { payments } from './payments.ts';
import { settings } from './settings.ts';
import { wholesale } from './wholesale.ts';
import { onError } from './http.ts';

const port = Number(process.env.PORT ?? 3001);
await ensureIndexes();

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '2mb' }));
app.use('/api', sameOrigin);
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});
app.use('/api', auth);
app.use('/api/admin', requireAdmin);
app.use('/api/account', requireCustomer);
app.use('/api', accounts);
app.use('/api', checkout);
app.use('/api', payments);
app.use('/api', catalog);
app.use('/api', adminOrders);
app.use('/api', settings);
app.use('/api', wholesale);
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Not found.' });
});
app.use(onError);
app.listen(port, '127.0.0.1', () => console.log(`API on http://127.0.0.1:${port}/api`));
