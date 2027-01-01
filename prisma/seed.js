// Sample data for development. Safe to run more than once.
import { prisma } from '../src/config/db.js';

const retailers = ['Demo Store A', 'Demo Store B'];
const products = [
  ['Black Oversized T-Shirt', 'DemoWear', 'men', [499, 549]],
  ['Blue Straight Jeans', 'DemoDenim', 'men', [1299, 1199]],
  ['White Sneakers', 'DemoSteps', 'footwear', [1999, 2099]],
  ['Floral Summer Dress', 'DemoBloom', 'women', [1499, 1399]],
  ['Canvas Tote Bag', 'DemoCarry', 'accessories', [399, 449]],
];

const shops = [];
for (const name of retailers) {
  shops.push(await prisma.retailer.upsert({ where: { name }, update: {}, create: { name } }));
}

for (const [title, brand, category, prices] of products) {
  const product =
    (await prisma.product.findFirst({ where: { title, brand } })) ??
    (await prisma.product.create({ data: { title, brand, category } }));
  for (const [i, shop] of shops.entries()) {
    await prisma.offer.upsert({
      where: { productId_retailerId: { productId: product.id, retailerId: shop.id } },
      update: {},
      create: {
        productId: product.id,
        retailerId: shop.id,
        price: prices[i],
        affiliateUrl: `https://example.com/demo/${product.id}/${shop.id}`,
      },
    });
  }
}

console.log(`Seeded ${products.length} products from ${shops.length} demo retailers`);
await prisma.$disconnect();
