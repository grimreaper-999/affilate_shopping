import { generateTryOn } from '../services/tryon.service.js';
import { HttpError } from '../middleware/error.js';
import { toId } from '../services/validate.js';

export async function create(req, res) {
  const { productId, consent } = req.body ?? {};
  if (!req.file) throw new HttpError(400, 'photo is required');
  if (consent !== 'true') throw new HttpError(400, 'User consent is required');
  res.json(await generateTryOn({ photo: req.file.buffer, productId: toId(productId) }));
}
