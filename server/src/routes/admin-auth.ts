import { Router } from 'express';
import * as c from '../controllers/admin-auth.ts';

export const adminAuth = Router();

adminAuth.post('/admin/session', c.signIn);
adminAuth.get('/admin/session', c.current);
adminAuth.delete('/admin/session', c.signOut);
