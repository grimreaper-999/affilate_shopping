import { query } from '../config/db.js';
import { HttpError } from '../middleware/error.js';
import { toId } from '../services/validate.js';

// The destination comes only from the database, never from the request
export async function redirect(req, res) {
  const id = toId(req.params.offerId);
  const [offer] = await query('SELECT affiliate_url FROM offers WHERE id = $1', [id]);
  if (!offer) throw new HttpError(404, 'Offer not found');
  await query('INSERT INTO clicks (offer_id, campaign) VALUES ($1, $2)', [id, req.query.campaign ?? null]);
  res.redirect(302, offer.affiliate_url);
}
