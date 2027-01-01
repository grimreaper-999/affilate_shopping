import { prisma } from '../config/db.js';
import { firebase } from '../services/firebase.js';
import { HttpError } from './error.js';

// Reads "Authorization: Bearer <Firebase ID token>" and sets req.user
export async function requireUser(req, res, next) {
  const [, token] = /^Bearer (\S+)$/i.exec(req.get('authorization') || '') ?? [];
  if (!token) throw new HttpError(401, 'Sign in required');

  let claims;
  try {
    claims = await firebase.verify(token);
  } catch (err) {
    // A bad or expired token is the caller's problem; anything else is ours
    if (err.code?.startsWith('auth/') && err.code !== 'auth/internal-error') throw new HttpError(401, 'Sign in required');
    throw err;
  }

  const where = { firebaseUid: claims.uid };
  // Phone and anonymous sign-ins have no email
  const data = { ...where, email: claims.email ?? null, name: claims.name ?? null };
  req.user = (await prisma.user.findUnique({ where })) ?? (await prisma.user.upsert({ where, update: {}, create: data }));
  next();
}
