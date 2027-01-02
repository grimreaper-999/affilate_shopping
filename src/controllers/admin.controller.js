import { prisma } from '../config/db.js';
import { newRetailer, newProduct, newOffer, productUpdate, offerUpdate } from '../services/admin.input.js';
import { checkOffers } from '../services/linkCheck.js';
import { clickReport } from '../services/reports.js';
import { HttpError } from '../middleware/error.js';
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
  const data = offerUpdate(req.body);
  // A new link has not been checked yet
  if (data.affiliateUrl) Object.assign(data, { linkStatus: null, linkHttpStatus: null, linkCheckedAt: null });
  res.json(await prisma.offer.update({ where, data }));
}
export async function hiddenProducts(req, res) {
  res.json(await prisma.product.findMany({ where: { hidden: true }, orderBy: { id: 'desc' } }));
}
export async function checkLinks(req, res) {
  res.json(await checkOffers());
}
export async function brokenLinks(req, res) {
  res.json(await prisma.offer.findMany({
    where: { linkStatus: 'broken' },
    orderBy: { linkCheckedAt: 'desc' },
    select: {
      id: true, affiliateUrl: true, linkHttpStatus: true, linkCheckedAt: true,
      product: { select: { id: true, title: true } }, retailer: { select: { name: true } },
    },
  }));
}
export async function clicks(req, res) {
  const days = Number(req.query.days ?? 30);
  if (!Number.isInteger(days) || days < 1 || days > 365) throw new HttpError(400, 'Invalid days');
  res.json(await clickReport(days));
}
