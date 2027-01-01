import { query } from '../config/db.js';
import { HttpError } from '../middleware/error.js';
import { toId } from '../services/validate.js';

export async function createProduct(req, res) {
  const { title, brand, category, imageUrl } = req.body ?? {};
  if (!title || !category) throw new HttpError(400, 'title and category are required');
  const [row] = await query(
    'INSERT INTO products (title, brand, category, image_url) VALUES ($1,$2,$3,$4) RETURNING *',
    [title, brand, category, imageUrl],
  );
  res.status(201).json(row);
}
export async function createOffer(req, res) {
  const { productId, retailer, price, affiliateUrl } = req.body ?? {};
  if (!retailer || !(Number(price) > 0) || !String(affiliateUrl).startsWith('https://'))
    throw new HttpError(400, 'retailer, positive price and https affiliateUrl are required');
  const [row] = await query(
    'INSERT INTO offers (product_id, retailer, price, affiliate_url) VALUES ($1,$2,$3,$4) RETURNING *',
    [toId(productId), retailer, price, affiliateUrl],
  );
  res.status(201).json(row);
}
