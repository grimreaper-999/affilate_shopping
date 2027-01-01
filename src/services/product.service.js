import { prisma } from '../config/db.js';

export function search({ q, category }) {
  const where = {};
  if (typeof q === 'string' && q) {
    where.OR = ['title', 'brand'].map((field) => ({ [field]: { contains: q, mode: 'insensitive' } }));
  }
  if (typeof category === 'string' && category) where.category = category;
  return prisma.product.findMany({ where, orderBy: { id: 'desc' }, take: 20 });
}

export async function findWithOffers(id) {
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      // No affiliateUrl here, so buy buttons go through /api/out/:offerId
      offers: {
        orderBy: { price: 'asc' },
        select: {
          id: true, price: true, currency: true, inStock: true, updatedAt: true,
          retailer: { select: { name: true } },
        },
      },
    },
  });
  if (!product) return null;
  return { ...product, offers: product.offers.map((o) => ({ ...o, retailer: o.retailer.name })) };
}
