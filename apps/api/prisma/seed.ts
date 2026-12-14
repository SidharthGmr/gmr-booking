/* eslint-disable no-console */
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const SALT_ROUNDS = Number(process.env.BCRYPT_SALT_ROUNDS ?? 10);

async function upsertUser(input: {
  name: string;
  email: string;
  phone: string;
  password: string;
  role: 'CUSTOMER' | 'DRIVER' | 'AGENT' | 'ADMIN';
}) {
  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
  return prisma.user.upsert({
    where: { email: input.email },
    update: {},
    create: {
      name: input.name,
      email: input.email,
      phone: input.phone,
      role: input.role,
      passwordHash,
    },
  });
}

async function main() {
  console.log('🌱 Seeding SwiftCab database…');

  await upsertUser({
    name: 'Platform Admin',
    email: 'admin@swiftcab.dev',
    phone: '+919000000001',
    password: 'Admin@123',
    role: 'ADMIN',
  });

  await upsertUser({
    name: 'Aarav Sharma',
    email: 'customer@swiftcab.dev',
    phone: '+919000000002',
    password: 'Customer@123',
    role: 'CUSTOMER',
  });

  await upsertUser({
    name: 'Meera Travels',
    email: 'agent@swiftcab.dev',
    phone: '+919000000004',
    password: 'Agent@123',
    role: 'AGENT',
  });

  const driverUser = await upsertUser({
    name: 'Rohit Verma',
    email: 'driver@swiftcab.dev',
    phone: '+919000000003',
    password: 'Driver@123',
    role: 'DRIVER',
  });

  const driver = await prisma.driver.upsert({
    where: { userId: driverUser.id },
    update: {},
    create: {
      userId: driverUser.id,
      licenseNumber: 'DL-0420230012345',
      licenseExpiry: new Date('2030-12-31'),
      verificationStatus: 'VERIFIED',
      verifiedAt: new Date(),
    },
  });

  await prisma.driverAvailability.upsert({
    where: { driverId: driver.id },
    update: {},
    create: { driverId: driver.id, status: 'OFFLINE' },
  });

  await prisma.vehicle.upsert({
    where: { plateNumber: 'DL01AB1234' },
    update: {},
    create: {
      driverId: driver.id,
      make: 'Maruti Suzuki',
      model: 'Dzire',
      year: 2022,
      color: 'White',
      plateNumber: 'DL01AB1234',
      type: 'SEDAN',
      seats: 4,
      isActive: true,
    },
  });

  // Own fleet: 4 admin-owned cars, each with its usual driver.
  const fleet = [
    {
      driver: { name: 'Ramesh Kumar', phone: '+919100000001', licenseNumber: 'DL-FLEET-0001' },
      car: { make: 'Maruti Suzuki', model: 'Ertiga', color: 'White', plateNumber: 'DL3CFL0001', type: 'SUV', seats: 6 },
    },
    {
      driver: { name: 'Suresh Yadav', phone: '+919100000002', licenseNumber: 'DL-FLEET-0002' },
      car: { make: 'Hyundai', model: 'Aura', color: 'Silver', plateNumber: 'DL3CFL0002', type: 'SEDAN', seats: 4 },
    },
    {
      driver: { name: 'Vikram Singh', phone: '+919100000003', licenseNumber: 'DL-FLEET-0003' },
      car: { make: 'Toyota', model: 'Innova Crysta', color: 'Grey', plateNumber: 'DL3CFL0003', type: 'SUV', seats: 7 },
    },
    {
      driver: { name: 'Anil Sharma', phone: '+919100000004', licenseNumber: 'DL-FLEET-0004' },
      car: { make: 'Maruti Suzuki', model: 'Swift', color: 'Red', plateNumber: 'DL3CFL0004', type: 'MINI', seats: 4 },
    },
  ] as const;

  for (const { driver, car } of fleet) {
    const fleetDriver = await prisma.fleetDriver.upsert({
      where: { phone: driver.phone },
      update: {},
      create: { ...driver, licenseExpiry: new Date('2030-12-31') },
    });
    await prisma.fleetCar.upsert({
      where: { plateNumber: car.plateNumber },
      update: {},
      create: { ...car, year: 2023, defaultDriverId: fleetDriver.id },
    });
  }

  const activeFare = await prisma.fareRule.findFirst({ where: { isActive: true } });
  if (!activeFare) {
    await prisma.fareRule.create({
      data: {
        name: 'Standard City Fare',
        baseFare: 50,
        perKmRate: 14,
        minimumFare: 80,
        isActive: true,
      },
    });
  }

  console.log('✅ Seed complete. Demo accounts:');
  console.table([
    { role: 'ADMIN', email: 'admin@swiftcab.dev', password: 'Admin@123' },
    { role: 'CUSTOMER', email: 'customer@swiftcab.dev', password: 'Customer@123' },
    { role: 'DRIVER', email: 'driver@swiftcab.dev', password: 'Driver@123' },
    { role: 'AGENT', email: 'agent@swiftcab.dev', password: 'Agent@123' },
  ]);
}

main()
  .catch((error) => {
    console.error('❌ Seed failed', error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
