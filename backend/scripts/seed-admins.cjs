require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function seed() {
  const password = await bcrypt.hash('MRP!uyz!kgv3ukf8vky', 12);
  const emails = ['admin@onelastai.co', 'admin@onelast.ai', 'admin@maula.ai'];

  for (const email of emails) {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      await prisma.user.update({
        where: { email },
        data: { role: 'admin', password, isActive: true },
      });
      console.log('UPDATED:', email, '-> role=admin');
    } else {
      await prisma.user.create({
        data: {
          email,
          name: 'Admin',
          password,
          role: 'admin',
          authMethod: 'password',
          isActive: true,
        },
      });
      console.log('CREATED:', email, '-> role=admin');
    }
  }

  const admins = await prisma.user.findMany({
    where: { email: { in: emails } },
    select: { email: true, role: true, isActive: true },
  });
  console.log('\nVerification:');
  admins.forEach((a) => console.log(' ', a.email, '| role:', a.role, '| active:', a.isActive));

  await prisma.$disconnect();
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
});
