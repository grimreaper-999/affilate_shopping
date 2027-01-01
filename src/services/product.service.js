import { prisma } from '../config/db.js';

export async function search({ q, category, brand, retailer, minPrice, maxPrice, page, limit }) {
  const where = { hidden: false };
  if (q) {
    where.OR = ['title', 'brand'].map((field) => ({ [field]: { contains: q, mode: 'insensitive' } }));
  }
  if (category) where.category = category;
  if (brand) where.brand = { equals: brand, mode: 'insensitive' };

  // One offer must match both the retailer and the price range
  const offer = {};
  if (retailer) offer.retailer = { name: { equals: retailer, mode: 'insensitive' } };
  if (minPrice !== undefined || maxPrice !== undefined) offer.price = { gte: minPrice, lte: maxPrice };
  if (Object.keys(offer).length) where.offers = { some: offer };

   const [items, total] = await prisma.$transaction([
    prisma.product.findMany({
      where, orderBy: { id: 'desc' }, skip: (page - 1) * limit, take: limit,
      // Cheapest matching offer, in stock first
      include: {
        offers: {
          where: offer, orderBy: [{ inStock: 'desc' }, { price: 'asc' }], take: 1,
          select: { price: true, currency: true, retailer: { select: { name: true } } },
        },
      },
    }),
    prisma.product.count({ where }),
  ]);
  const cards = items.map(({ offers: [best], ...p }) => ({
    ...p, lowestPrice: best?.price ?? null, currency: best?.currency ?? null, retailer: best?.retailer.name ?? null,
  }));
  return { items: cards, page, limit, total, totalPages: Math.ceil(total / limit) };
}

export async function findWithOffers(id) {
  const product = await prisma.product.findFirst({
    where: { id, hidden: false },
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
