import { HttpError } from '../middleware/error.js';

const fail = (field) => { throw new HttpError(400, `Invalid ${field}`); };

const text = (value, field, max = 200) =>
  typeof value === 'string' && value.trim() && value.trim().length <= max ? value.trim() : fail(field);
const httpsUrl = (value, field) =>
  typeof value === 'string' && URL.canParse(value) && new URL(value).protocol === 'https:' ? value : fail(field);
const flag = (value, field) => (typeof value === 'boolean' ? value : fail(field));
const optional = (check) => (value, field) => (value === null ? null : check(value, field));

const productFields = {
  title: text,
  brand: optional(text),
  category: (value, field) => text(value, field).toLowerCase(),
  imageUrl: optional(httpsUrl),
  hidden: flag,
};
const offerFields = {
  price: (value, field) => (typeof value === 'number' && value > 0 && value < 1e8 ? value : fail(field)),
  inStock: flag,
  affiliateUrl: httpsUrl,
};

// Keeps only known fields that were sent, and checks each one
function pick(fields, body) {
  const data = {};
  for (const [name, check] of Object.entries(fields)) {
    if (body?.[name] !== undefined) data[name] = check(body[name], name);
  }
  if (!Object.keys(data).length) throw new HttpError(400, 'Nothing to update');
  return data;
}
export const productUpdate = (body) => pick(productFields, body);
export const offerUpdate = (body) => pick(offerFields, body);
