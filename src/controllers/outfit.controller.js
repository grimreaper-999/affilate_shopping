import { prisma } from '../config/db.js';
import { HttpError } from '../middleware/error.js';
import { text } from '../services/admin.input.js';
import { toId } from '../services/validate.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const withItems = { items: { orderBy: { position: 'asc' }, where: { product: { hidden: false } }, include: { product: true } } };

export async function create(req, res) {
  const { name, productIds } = req.body ?? {};
  const outfitName = text(name, 'name', 100);
  if (!Array.isArray(productIds)) throw new HttpError(400, 'productIds must be a list');
  const ids = [...new Set(productIds.map(toId))];
  if (!ids.length || ids.length > 10) throw new HttpError(400, 'Choose 1-10 products');

  const available = await prisma.product.count({ where: { id: { in: ids }, hidden: false } });
  if (available !== ids.length) throw new HttpError(400, 'Some products are not available');

  const outfit = await prisma.outfit.create({
    data: {
      name: outfitName,
      items: { create: ids.map((productId, position) => ({ productId, position })) },
    },
    include: withItems,
  });
  res.status(201).json(outfit);
}

export async function getOne(req, res) {
  if (!UUID.test(req.params.id)) throw new HttpError(400, 'Invalid outfit id');
  const outfit = await prisma.outfit.findUnique({ where: { id: req.params.id }, include: withItems });
  if (!outfit) throw new HttpError(404, 'Outfit not found');
  res.json(outfit);
}
