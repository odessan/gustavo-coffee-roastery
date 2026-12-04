import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback) as (password: string, salt: Buffer, length: number) => Promise<Buffer>;

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `scrypt:${salt.toString('base64')}:${(await scrypt(password, salt, 64)).toString('base64')}`;
}

export async function passwordMatches(password: string, stored: string) {
  const [, salt, hash] = stored.split(':');
  return timingSafeEqual(await scrypt(password, Buffer.from(salt, 'base64'), 64), Buffer.from(hash, 'base64'));
}

export const unknownUser = await hashPassword(randomBytes(16).toString('hex'));
