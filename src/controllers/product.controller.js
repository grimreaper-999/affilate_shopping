import { parseSearch } from '../services/product.query.js';
import * as service from '../services/product.service.js';
import { HttpError } from '../middleware/error.js';
import { toId } from '../services/validate.js';

export async function search(req, res) {
  res.json(await service.search(parseSearch(req.query)));
}
export async function getOne(req, res) {
  const product = await service.findWithOffers(toId(req.params.id));
  if (!product) throw new HttpError(404, 'Product not found');
  res.json(product);
}
