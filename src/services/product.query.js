import { HttpError } from '../middleware/error.js';

// Reads one query parameter; repeated parameters (?q=a&q=b) are rejected
function text(query, name) {
  const value = query[name];
  if (value === undefined || value === '') return undefined;
  if (typeof value !== 'string' || value.length > 100 || value.includes('\0')) throw new HttpError(400, `Invalid ${name}`);
  return value;
}

function number(query, name, { min, max, integer = false, fallback }) {
  const raw = text(query, name);
  if (raw === undefined) return fallback;
  const value = Number(raw);
  if (!(value >= min && value <= max) || (integer && !Number.isInteger(value)))
    throw new HttpError(400, `Invalid ${name}`);
  return value;
}

// % and _ are wildcards in the database, so match them literally
const literal = (value) => value?.replace(/[\\%_]/g, '\\$&');

export function parseSearch(query) {
  const price = { min: 0, max: 1e8 };
  const filters = {
    q: literal(text(query, 'q')),
    category: text(query, 'category'),
    brand: literal(text(query, 'brand')),
    retailer: literal(text(query, 'retailer')),
    minPrice: number(query, 'minPrice', price),
    maxPrice: number(query, 'maxPrice', price),
    page: number(query, 'page', { min: 1, max: 10000, integer: true, fallback: 1 }),
    limit: number(query, 'limit', { min: 1, max: 50, integer: true, fallback: 20 }),
  };
  if (filters.minPrice > filters.maxPrice) throw new HttpError(400, 'minPrice is above maxPrice');
  return filters;
}
