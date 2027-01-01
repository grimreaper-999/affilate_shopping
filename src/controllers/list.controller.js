import { prisma } from '../config/db.js';

// Distinct non-empty values of a product column, A to Z
async function productValues(field) {
  const rows = await prisma.product.findMany({
    where: { hidden: false },
    distinct: [field],
    select: { [field]: true },
    orderBy: { [field]: 'asc' },
  });
  return rows.map((row) => row[field]).filter(Boolean);
}

export async function categories(req, res) {
  res.json(await productValues('category'));
}
export async function brands(req, res) {
  res.json(await productValues('brand'));
}
export async function retailers(req, res) {
  res.json(await prisma.retailer.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } }));
}
