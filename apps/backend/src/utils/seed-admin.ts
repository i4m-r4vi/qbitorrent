import bcrypt from 'bcryptjs';
import { prisma } from '../services/prisma.service.js';
import { env } from '../config/env.js';

async function main() {
  const username = env.adminUsername;
  const plainPassword = process.argv[2] || process.env.ADMIN_PASSWORD || 'admin123456';

  const passwordHash = await bcrypt.hash(plainPassword, 12);

  const user = await prisma.user.upsert({
    where: { username },
    update: { passwordHash },
    create: { username, passwordHash },
  });

  await prisma.appSettings.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  });

  console.log(`[seed] Admin user "${user.username}" (id: ${user.id}) is ready.`);
}

main()
  .catch((err) => {
    console.error('[seed] Failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

