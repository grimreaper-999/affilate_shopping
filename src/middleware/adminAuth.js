import { requireUser } from './auth.js';
import { HttpError } from './error.js';

// The role is read from the database on each request, so removing it takes effect at once
function requireAdmin(req, res, next) {
  next(req.user.role === 'ADMIN' ? undefined : new HttpError(403, 'Admins only'));
}
export const adminAuth = [requireUser, requireAdmin];
