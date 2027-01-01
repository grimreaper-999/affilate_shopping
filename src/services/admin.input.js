import { HttpError } from '../middleware/error.js';
import { toId } from './validate.js';

const fail = (field) => { throw new HttpError(400, `Invalid ${field}`); };

export const text = (value, field, max = 200) =>
  // The database cannot store the \0 character
  typeof value === 'string' && value.trim() && value.trim().length <= max && !value.includes('\0')
    ? value.trim()
    : fail(field);
const httpsUrl = (value, field) =>
  typeof value === 'string' && value.length <= 2000 && !value.includes('\0') && URL.canParse(value) && new URL(value).protocol === 'https:' ? value : fail(field);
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
  price: (value, field) => (typeof value === 'number' && value >= 0.01 && value < 1e8 ? value : fail(field)),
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

// Checks a new record: required fields must be present, optional ones are checked when sent
function build(fields, required, body) {
  const data = {};
  for (const [name, check] of Object.entries(fields)) {
    if (body?.[name] !== undefined) data[name] = check(body[name], name);
    else if (required.includes(name)) fail(name);
  }
  return data;
}
const retailerFields = { name: (value, field) => text(value, field, 100), websiteUrl: optional(httpsUrl) };

export const newRetailer = (body) => build(retailerFields, ['name'], body);
export const newProduct = (body) => build(productFields, ['title', 'category'], body);
export const newOffer = (body) => ({
  ...build(offerFields, ['price', 'affiliateUrl'], body),
  productId: toId(body?.productId),
  retailerId: toId(body?.retailerId),
});
