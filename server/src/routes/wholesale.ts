import { Router } from 'express';
import * as c from '../controllers/wholesale.ts';

export const wholesale = Router();

wholesale.post('/wholesale', c.send);
wholesale.get('/admin/wholesale', c.list);
