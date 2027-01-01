import { prisma } from '../config/db.js';
import { HttpError } from '../middleware/error.js';
import { toId } from '../services/validate.js';

// The destination comes only from the database, never from the request
export async function redirect(req, res) {
  const id = toId(req.params.offerId);
  const offer = await prisma.offer.findFirst({ where: { id, product: { hidden: false } }, select: { affiliateUrl: true } });
  if (!offer) throw new HttpError(404, 'Offer not found');
  const campaign = typeof req.query.campaign === 'string' ? req.query.campaign.replaceAll('\0', '').slice(0, 100) : null;
  await prisma.click.create({ data: { offerId: id, campaign } });
  res.redirect(302, offer.affiliateUrl);
}
