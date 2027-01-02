import { prisma } from '../config/db.js';

// Adds up counts that share a key, largest first
function total(rows, key) {
  const sums = new Map();
  for (const row of rows) sums.set(key(row), (sums.get(key(row)) || 0) + row.clicks);
  return [...sums].map(([name, clicks]) => ({ name, clicks })).sort((a, b) => b.clicks - a.clicks);
}

export async function clickReport(days) {
  const where = { clickedAt: { gte: new Date(Date.now() - days * 86_400_000) } };
  const [byOffer, byCampaign] = await Promise.all([
    prisma.click.groupBy({ by: ['offerId'], where, _count: { _all: true } }),
    prisma.click.groupBy({ by: ['campaign'], where, _count: { _all: true } }),
  ]);
  const offers = await prisma.offer.findMany({
    where: { id: { in: byOffer.map((r) => r.offerId) } },
    select: { id: true, productId: true, product: { select: { title: true } }, retailer: { select: { name: true } } },
  });
  const found = new Map(offers.map((o) => [o.id, o]));
  const rows = byOffer.filter((r) => found.has(r.offerId)).map((r) => ({ ...found.get(r.offerId), clicks: r._count._all }));
  const products = new Map(rows.map((r) => [r.productId, r.product.title]));

  return {
    days,
    total: rows.reduce((sum, r) => sum + r.clicks, 0),
    byRetailer: total(rows, (r) => r.retailer.name),
    byProduct: total(rows, (r) => r.productId).slice(0, 50).map((r) => ({ productId: r.name, name: products.get(r.name), clicks: r.clicks })),
    byCampaign: total(byCampaign.map((r) => ({ campaign: r.campaign, clicks: r._count._all })), (r) => r.campaign || '(none)'),
  };
}
