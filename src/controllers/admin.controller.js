import { prisma } from '../config/db.js';
import { newRetailer, newProduct, newOffer, productUpdate, offerUpdate } from '../services/admin.input.js';
import { toId } from '../services/validate.js';

export async function createRetailer(req, res) {
  res.status(201).json(await prisma.retailer.create({ data: newRetailer(req.body) }));
}
export async function createProduct(req, res) {
  res.status(201).json(await prisma.product.create({ data: newProduct(req.body) }));
}
export async function createOffer(req, res) {
  res.status(201).json(await prisma.offer.create({ data: newOffer(req.body) }));
}
export async function updateProduct(req, res) {
  const where = { id: toId(req.params.id) };
  res.json(await prisma.product.update({ where, data: productUpdate(req.body) }));
}
export async function updateOffer(req, res) {
  const where = { id: toId(req.params.id) };
  res.json(await prisma.offer.update({ where, data: offerUpdate(req.body) }));
}
export async function hiddenProducts(req, res) {
  res.json(await prisma.product.findMany({ where: { hidden: true }, orderBy: { id: 'desc' } }));
}
