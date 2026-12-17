/**
 * Demo logins for a development or evaluation database.
 *
 * Deliberately a separate script from `seed.js`, and deliberately refuses to run in
 * production: `seed.js` creates the one account an empty install cannot work without, and
 * that is a different thing from creating accounts whose passwords are written down in a
 * repository. Demo logins on a live system are exactly the back door nobody remembers to
 * close, so this one cannot be opened by accident:
 *
 *   NODE_ENV must not be production, and SEED_DEMO must be set to "true".
 *
 *   SEED_DEMO=true node prisma/seed-demo.js
 *
 * Re-running is safe: the accounts are updated in place.
 */
require('dotenv').config();
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

/** One password for every demo account; it is in the console output and in this file. */
const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || 'Demo!2026';

const ACCOUNTS = [
  { email: 'demo.rider@example.com', name: 'Demo Rider', phone: '9000000001', role: 'CUSTOMER' },
  { email: 'demo.driver@example.com', name: 'Demo Driver', phone: '9000000002', role: 'DRIVER' },
  { email: 'demo.admin@example.com', name: 'Demo Admin', phone: '9000000003', role: 'ADMIN' },
];

const userNameFor = (email) => email.split('@')[0].replace(/[^a-z0-9]/gi, '').toLowerCase();

async function upsertAccount(account, passwordHash) {
  const existing = await prisma.users.findUnique({ where: { email: account.email } });

  if (existing) {
    await prisma.users.update({
      where: { email: account.email },
      data: { password: passwordHash, role: account.role, isActive: true, isEmailVerified: true, status: 'Published' },
    });
    return existing.userId;
  }

  const created = await prisma.users.create({
    data: {
      userId: crypto.randomUUID(),
      name: account.name,
      email: account.email,
      phoneNumber: account.phone,
      password: passwordHash,
      role: account.role,
      isActive: true,
      isEmailVerified: true,
      status: 'Published',
      UserProfile: { create: { name: account.name, userName: userNameFor(account.email) } },
    },
  });
  return created.userId;
}

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to create demo accounts in production.');
  }
  if (process.env.SEED_DEMO !== 'true') {
    throw new Error('Set SEED_DEMO=true to confirm you want demo accounts on this database.');
  }

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  for (const account of ACCOUNTS) {
    const userId = await upsertAccount(account, passwordHash);

    if (account.role === 'DRIVER') {
      // A driver login without a Driver row cannot open the portal at all, and an
      // unverified one cannot go online - so the demo driver is approved outright.
      const driverData = {
        name: account.name,
        phone: account.phone,
        email: account.email,
        licenseNumber: 'DEMO-DL-0001',
        licenseExpiry: new Date(Date.now() + 365 * 86_400_000),
        status: 'ACTIVE',
        userId,
        verificationStatus: 'APPROVED',
        verifiedAt: new Date(),
      };
      const driver = await prisma.driver.upsert({ where: { phone: account.phone }, update: driverData, create: driverData });

      await prisma.driverAvailability.upsert({
        where: { driverId: driver.id },
        update: {},
        create: { driverId: driver.id, isOnline: false, isAvailable: true },
      });
    }

    console.log(`${account.role.padEnd(9)} ${account.email}`);
  }

  console.log('');
  console.log('  password for all three: ' + DEMO_PASSWORD);
  console.log('');
  console.log('These are demo accounts. Do not create them on a database real customers use.');
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
