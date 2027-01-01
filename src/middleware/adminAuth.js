import { timingSafeEqual } from 'node:crypto';
import { env } from '../config/env.js';
import { HttpError } from './error.js';

export function adminAuth(req, res, next) {
  const given = Buffer.from(req.get('x-admin-key') || '');
  const expected = Buffer.from(env.adminApiKey || '');
  const ok = expected.length > 0 && given.length === expected.length && timingSafeEqual(given, expected);
  next(ok ? undefined : new HttpError(401, 'Unauthorized'));
}
