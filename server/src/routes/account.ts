import { Router } from 'express';
import * as c from '../controllers/account.ts';

export const account = Router();

account.post('/accounts', c.signUp);
account.post('/session', c.signIn);
account.get('/session', c.current);
account.delete('/session', c.signOut);
account.post('/password-reset', c.requestPasswordReset);
account.post('/password', c.newPassword);
account.get('/account/addresses', c.addresses);
account.get('/account/wishlist', c.wishlist);
account.put('/account/wishlist', c.saveWishlist);
account.post('/verify-email', c.verifyEmail);
account.post('/account/verify-email', c.resendVerification);
