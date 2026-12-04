import { Router } from 'express';
import * as c from '../controllers/settings.ts';

export const settings = Router();

settings.get('/admin/settings', c.get);
settings.put('/admin/settings', c.save);
