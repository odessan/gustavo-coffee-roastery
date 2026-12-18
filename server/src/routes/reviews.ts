import { Router } from 'express';
import * as c from '../controllers/reviews.ts';

export const reviews = Router();

reviews.get('/reviews/:slug', c.forCoffee);
reviews.get('/account/reviews', c.mine);
reviews.post('/account/reviews', c.send);
reviews.get('/admin/reviews', c.list);
reviews.put('/admin/reviews/:id', c.setStatus);
