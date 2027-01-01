import { query } from '../config/db.js';
import { HttpError } from '../middleware/error.js';
import { toId } from '../services/validate.js';

export async function create(req, res) {
  const { name, productIds } = req.body ?? {};
  if (!name || !Array.isArray(productIds) || !productIds.length || productIds.length > 10)
    throw new HttpError(400, 'name and 1-10 productIds are required');
  const [outfit] = await query(
    'INSERT INTO outfits (name, product_ids) VALUES ($1, $2) RETURNING *',
    [name, productIds.map(toId)],
  );
  res.status(201).json(outfit);
}
export async function getOne(req, res) {
  if (!/^[0-9a-f-]{36}$/i.test(req.params.id)) throw new HttpError(400, 'Invalid outfit id');
  const [outfit] = await query('SELECT * FROM outfits WHERE id = $1', [req.params.id]);
  if (!outfit) throw new HttpError(404, 'Outfit not found');
  res.json(outfit);
}
