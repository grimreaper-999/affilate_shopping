import { HttpError } from '../middleware/error.js';

export function toId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) throw new HttpError(400, 'Invalid id');
  return id;
}
