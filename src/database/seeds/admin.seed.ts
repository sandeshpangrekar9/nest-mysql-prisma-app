import 'dotenv/config';

import bcrypt from 'bcrypt';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';

import { PrismaClient } from '../../generated/prisma/client.js';

const adapter = new PrismaMariaDb({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USERNAME || '',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_DATABASE || '',
  connectionLimit: 10,
});

const prisma = new PrismaClient({ adapter });

async function seedAdmin(): Promise<void> {
  try {
    await prisma.$connect();

    console.log('Database connection established.');

    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;
    const adminMobileNumber = process.env.ADMIN_MOBILE_NUMBER;

    if (!adminEmail || !adminPassword) {
      throw new Error(
        'ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env',
      );
    }

    // Create System Admin role if it does not exist.
    let adminRole = await prisma.role.findUnique({
      where: {
        name: 'System Admin',
      },
    });

    if (!adminRole) {
      adminRole = await prisma.role.create({
        data: {
          name: 'System Admin',
          permissions: ['*'],
          isSystem: true,
        },
      });
    }

    // Ensure the System Admin role has system privileges.
    if (!adminRole.isSystem) {
      adminRole = await prisma.role.update({
        where: {
          id: adminRole.id,
        },
        data: {
          isSystem: true,
          permissions: ['*'],
        },
      });
    }

    // Check whether the admin user already exists.
    const existingAdmin = await prisma.user.findUnique({
      where: {
        email: adminEmail,
      },
    });

    if (existingAdmin) {
      console.log(`Admin already exists: ${adminEmail}`);
      return;
    }

    // Hash admin password.
    const hashedPassword = await bcrypt.hash(
      adminPassword,
      Number(process.env.BCRYPT_ROUNDS || 12),
    );

    // Create admin user.
    await prisma.user.create({
      data: {
        name: 'System Admin',
        email: adminEmail,
        password: hashedPassword,
        mobileNumber: adminMobileNumber || null,
        status: 'active',
        roleId: adminRole.id,
      },
    });

    console.log(`Admin created successfully: ${adminEmail}`);
  } finally {
    await prisma.$disconnect();
  }
}

seedAdmin().catch((error: unknown) => {
  console.error('Admin seed failed:', error);
  process.exitCode = 1;
});