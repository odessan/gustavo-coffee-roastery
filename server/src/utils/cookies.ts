import { createHash, randomBytes } from 'node:crypto';
import type { Request, Response } from 'express';

export const ADMIN_COOKIE = 'gcr_admin';
export const CUSTOMER_COOKIE = 'gcr_customer';
export const GUEST_COOKIE = 'gcr_guest';

export const tokenId = (token: string) => createHash('sha256').update(token).digest('base64url');
export const newToken = () => randomBytes(32).toString('base64url');

export function readCookie(req: Request, name: string) {
  for (const part of req.headers.cookie?.split(';') ?? []) {
    const [key, value] = part.trim().split('=');
    if (key === name && value) return value;
  }
}

export function setCookie(res: Response, name: string, value: string, maxAge?: number) {
  res.cookie(name, value, {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/api',
    ...(maxAge && { maxAge }),
  });
}
