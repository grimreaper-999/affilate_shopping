import * as service from '../services/product.service.js';
import { HttpError } from '../middleware/error.js';
import { toId } from '../services/validate.js';

export async function search(req, res) {
  const { q, category } = req.query;
  res.json(await service.search({ q, category }));
}
export async function getOne(req, res) {
  const product = await service.findWithOffers(toId(req.params.id));
  if (!product) throw new HttpError(404, 'Product not found');
  res.json(product);
}
