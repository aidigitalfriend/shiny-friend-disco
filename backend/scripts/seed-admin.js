/**
 * One-time script: Create admin user or promote existing user to admin
 * Run on server: node scripts/seed-admin.js
 *
 * After running, DELETE this script for security.
 */

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const ADMIN_EMAIL = 'admin@onelastai.co';
const ADMIN_PASSWORD = 'xU7j4p8UKSkp0oS0';

async function seedAdmin() {
  try {
    const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 12);

    const existing = await prisma.user.findUnique({
      where: { email: ADMIN_EMAIL },
    });

    if (existing) {
      const user = await prisma.user.update({
        where: { email: ADMIN_EMAIL },
        data: {
          role: 'admin',
          password: hashedPassword,
          name: 'Admin',
          isActive: true,
        },
      });
      console.log(
        `✅ Updated existing user to admin: ${user.id} (${user.email})`
      );
    } else {
      const user = await prisma.user.create({
        data: {
          email: ADMIN_EMAIL,
          password: hashedPassword,
          name: 'Admin',
          role: 'admin',
          isActive: true,
        },
      });
      console.log(`✅ Created admin user: ${user.id} (${user.email})`);
    }

    console.log(`\n📧 Email:    ${ADMIN_EMAIL}`);
    console.log(`🔑 Password: ${ADMIN_PASSWORD}`);
    console.log(
      '\n⚠️  IMPORTANT: Delete this script after running! It contains plaintext credentials.'
    );
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

seedAdmin();
