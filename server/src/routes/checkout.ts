import { Router } from 'express';
import * as c from '../controllers/checkout.ts';

export const checkout = Router();

checkout.post('/orders', c.placeOrder);
checkout.get('/orders/:id', c.getOrder);
checkout.post('/orders/track', c.trackOrder);
checkout.get('/account/orders', c.accountOrders);
