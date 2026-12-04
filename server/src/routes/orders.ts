import { Router } from 'express';
import * as c from '../controllers/orders.ts';

export const orders = Router();

orders.get('/admin/orders', c.list);
orders.post('/admin/orders/:id/paid', c.markOrderPaid);
orders.post('/admin/orders/status', c.changeStatus);
