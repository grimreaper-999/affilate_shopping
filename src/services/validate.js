import { HttpError } from '../middleware/error.js';

export function toId(value) {
  // Rejects true, [5] and similar, which Number() would turn into a number
  const id = typeof value === 'number' || typeof value === 'string' ? Number(value) : NaN;
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) throw new HttpError(400, 'Invalid id');
  return id;
}
