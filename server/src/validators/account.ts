import { isEmail } from '@/api/admin';
import { isObj, isSlug } from '../utils/checks.ts';
import { Problem } from '../utils/problem.ts';

const fields = (body: unknown): Record<string, unknown> => (isObj(body) ? body : {});

export function checkSignIn(body: unknown, wrong: string) {
  const { email, password } = fields(body);
  if (typeof email !== 'string' || typeof password !== 'string' || !isEmail(email) || !password || password.length > 1024) throw new Problem(wrong, 401);
  return { email: email.trim().toLowerCase(), password };
}

export function checkSignUp(body: unknown) {
  const { name, email, password } = fields(body);
  if (typeof name !== 'string' || !name.trim() || name.length > 100) throw new Problem('Enter your name.');
  if (typeof email !== 'string' || !isEmail(email) || email.length > 200) throw new Problem('Enter a valid email address.');
  if (typeof password !== 'string' || password.length < 8 || password.length > 1024) throw new Problem('Use a password of at least 8 characters.');
  return { name: name.trim(), email: email.trim().toLowerCase(), password };
}

export function checkWishlistChange(body: unknown) {
  const { slug, saved } = fields(body);
  if (!isSlug(slug) || typeof saved !== 'boolean') throw new Problem('Pick a coffee to save.');
  return { slug, saved };
}
