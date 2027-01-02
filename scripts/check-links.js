// Usage: npm run check-links
import { prisma } from '../src/config/db.js';
import { checkOffers } from '../src/services/linkCheck.js';

console.log(await checkOffers(500));
await prisma.$disconnect();
