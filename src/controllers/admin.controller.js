import { prisma } from '../config/db.js';
import { HttpError } from '../middleware/error.js';
import { toId } from '../services/validate.js';

export async function createRetailer(req, res) {
  const { name, websiteUrl } = req.body ?? {};
  if (!name) throw new HttpError(400, 'name is required');
  res.status(201).json(await prisma.retailer.create({ data: { name, websiteUrl } }));
}
export async function createProduct(req, res) {
  const { title, brand, category, imageUrl } = req.body ?? {};
  if (!title || !category) throw new HttpError(400, 'title and category are required');
  res.status(201).json(await prisma.product.create({ data: { title, brand, category, imageUrl } }));
}
export async function createOffer(req, res) {
  const { productId, retailerId, price, affiliateUrl } = req.body ?? {};
  const amount = Number(price);
  if (!(amount > 0 && amount < 1e8) || !String(affiliateUrl).startsWith('https://'))
    throw new HttpError(400, 'A valid price and https affiliateUrl are required');
  const data = { productId: toId(productId), retailerId: toId(retailerId), price: amount, affiliateUrl };
  res.status(201).json(await prisma.offer.create({ data }));
}
