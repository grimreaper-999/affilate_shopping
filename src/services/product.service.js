import { query } from '../config/db.js';

export const search = ({ q, category }) =>
  query(
    `SELECT * FROM products
     WHERE ($1::text IS NULL OR title ILIKE '%' || $1 || '%' OR brand ILIKE '%' || $1 || '%')
       AND ($2::text IS NULL OR category = $2)
     ORDER BY id DESC LIMIT 20`,
    [q || null, category || null],
  );

export async function findWithOffers(id) {
  const [product] = await query('SELECT * FROM products WHERE id = $1', [id]);
  if (!product) return null;
  // Send offer id, not the raw URL, so buy buttons go through /api/out/:offerId
  const offers = await query(
    'SELECT id, retailer, price, in_stock, updated_at FROM offers WHERE product_id = $1 ORDER BY price',
    [id],
  );
  return { ...product, offers };
}
