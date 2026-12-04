import { Router } from 'express';
import * as c from '../controllers/payments.ts';

export const payments = Router();

payments.post('/payments/midtrans/notification', c.notification);
payments.post('/orders/:id/pay', c.pay);
payments.post('/orders/:id/check', c.check);
payments.post('/orders/:id/cancel', c.cancel);
