import { prisma } from '../config/db.js';
import { HttpError } from '../middleware/error.js';
import { text } from '../services/admin.input.js';
import { toId } from '../services/validate.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const withItems = { items: { orderBy: { position: 'asc' }, where: { product: { hidden: false } }, include: { product: true } } };

// Turns the request's productIds into outfit items, in the order given
async function buildItems(productIds) {
  if (!Array.isArray(productIds)) throw new HttpError(400, 'productIds must be a list');
  const ids = [...new Set(productIds.map(toId))];
  if (!ids.length || ids.length > 10) throw new HttpError(400, 'Choose 1-10 products');

  const available = await prisma.product.count({ where: { id: { in: ids }, hidden: false } });
  if (available !== ids.length) throw new HttpError(400, 'Some products are not available');
  return ids.map((productId, position) => ({ productId, position }));
}

export async function create(req, res) {
  const { name, productIds } = req.body ?? {};
  const outfit = await prisma.outfit.create({
    data: { userId: req.user.id, name: text(name, 'name', 100), items: { create: await buildItems(productIds) } },
    include: withItems,
  });
  res.status(201).json(outfit);
}

// The signed-in user's outfits, newest first
export async function list(req, res) {
  res.json(await prisma.outfit.findMany({ where: { userId: req.user.id }, orderBy: { createdAt: 'desc' }, include: withItems }));
}

// Sending productIds replaces the whole list, which covers replace, remove and reorder
export async function update(req, res) {
  if (!UUID.test(req.params.id)) throw new HttpError(400, 'Invalid outfit id');
  const { name, productIds } = req.body ?? {};
  const data = {};
  if (name !== undefined) data.name = text(name, 'name', 100);
  if (productIds !== undefined) data.items = { deleteMany: {}, create: await buildItems(productIds) };
  if (!Object.keys(data).length) throw new HttpError(400, 'Nothing to update');

  // Someone else's outfit is reported as not found
  const where = { id: req.params.id, userId: req.user.id };
  res.json(await prisma.outfit.update({ where, data, include: withItems }));
}

export async function getOne(req, res) {
  if (!UUID.test(req.params.id)) throw new HttpError(400, 'Invalid outfit id');
  const outfit = await prisma.outfit.findUnique({ where: { id: req.params.id, userId: req.user.id }, include: withItems });
  if (!outfit) throw new HttpError(404, 'Outfit not found');
  res.json(outfit);
}
