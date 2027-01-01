// Usage: npm run set-admin -- <Firebase user UID> [--remove]
// The UID is used, not the email, because an unverified email can belong to anyone.
import { prisma } from '../src/config/db.js';

const args = process.argv.slice(2);
const remove = args.includes('--remove');
const uids = args.filter((a) => a !== '--remove');

if (uids.length !== 1 || uids[0].startsWith('-') || uids[0].includes('@')) {
  console.error('Usage: npm run set-admin -- <Firebase user UID> [--remove]');
  process.exitCode = 1;
} else {
  const firebaseUid = uids[0];
  const role = remove ? 'USER' : 'ADMIN';
  await prisma.user.upsert({ where: { firebaseUid }, update: { role }, create: { firebaseUid, role } });
  console.log(`${firebaseUid} is now ${role}`);
}
await prisma.$disconnect();
