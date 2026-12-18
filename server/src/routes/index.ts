import { Router } from 'express';
import { requireAdmin, requireCustomer } from '../middlewares/auth.ts';
import { notFound } from '../middlewares/error.ts';
import { sameOrigin } from '../middlewares/same-origin.ts';
import { account } from './account.ts';
import { adminAuth } from './admin-auth.ts';
import { catalog } from './catalog.ts';
import { checkout } from './checkout.ts';
import { events } from './events.ts';
import { orders } from './orders.ts';
import { payments } from './payments.ts';
import { reviews } from './reviews.ts';
import { settings } from './settings.ts';
import { wholesale } from './wholesale.ts';

export const api = Router();

api.use(sameOrigin);
api.get('/health', (_req, res) => {
  res.json({ ok: true });
});
api.use(adminAuth);
api.use('/admin', requireAdmin);
api.use('/account', requireCustomer);
api.use(account, checkout, payments, catalog, orders, settings, wholesale, events, reviews);
api.use(notFound);
