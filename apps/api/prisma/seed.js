/**
 * Creates the first back-office account, and the starter cab classes.
 *
 * A fresh database has no users, and every /admin screen is behind `authenticateToken`, so
 * without this there is no way in. Run it once after `prisma migrate deploy`:
 *
 *   node prisma/seed.js
 *
 * The password is read from SEED_ADMIN_PASSWORD when set, and otherwise generated randomly
 * and printed once - so a weak default can never end up in a real database. Re-running is
 * safe: an existing account is updated in place rather than duplicated.
 */
require('dotenv').config();
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const EMAIL = process.env.SEED_ADMIN_EMAIL || 'admin@example.com';
const PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'Cms!' + crypto.randomBytes(9).toString('base64url');
const NAME = process.env.SEED_ADMIN_NAME || 'Site Admin';

async function main() {
  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  const existing = await prisma.users.findUnique({ where: { email: EMAIL } });

  if (existing) {
    // isActive/isEmailVerified matter: login refuses an unverified or deactivated account.
    await prisma.users.update({
      where: { email: EMAIL },
      data: { password: passwordHash, role: 'SUPER_ADMIN', isActive: true, isEmailVerified: true, status: 'Published' },
    });
    console.log(`Updated existing account ${EMAIL} (role SUPER_ADMIN, password reset).`);
  } else {
    await prisma.users.create({
      data: {
        userId: crypto.randomUUID(),
        name: NAME,
        email: EMAIL,
        password: passwordHash,
        role: 'SUPER_ADMIN',
        isActive: true,
        isEmailVerified: true,
        status: 'Published',
        UserProfile: {
          create: { name: NAME, userName: EMAIL.split('@')[0].replace(/[^a-z0-9]/gi, '').toLowerCase() || 'admin' },
        },
      },
    });
    console.log(`Created ${EMAIL} as SUPER_ADMIN.`);
  }

  const admin = await prisma.users.findUnique({ where: { email: EMAIL }, select: { userId: true } });
  await seedFleet(admin?.userId ?? null);

  console.log('');
  console.log('  email:    ' + EMAIL);
  console.log('  password: ' + PASSWORD);
  console.log('');
  console.log('Change this password after the first sign-in.');
}

/* ------------------------------------------------------------------ demo fleet & bookings */

/** Midnight today, so every seeded pickup lands relative to the day the seed is run. */
const dayStart = () => {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
};

/** `days` from today at `hour`:`minute`, local time. */
const at = (days, hour, minute = 0) => {
  const date = dayStart();
  date.setDate(date.getDate() + days);
  date.setHours(hour, minute, 0, 0);
  return date;
};

const CAB_CLASSES = [
  {
    slug: 'hatchback',
    name: 'Hatchback',
    description: 'Four seats, one large bag. The city runabout.',
    passengerCapacity: 4,
    luggageCapacity: 1,
    baseFare: 120,
    baseKm: 3,
    perKmRate: 13,
    perMinuteRate: 1.5,
    minimumFare: 150,
    waitingChargePerHour: 90,
    nightSurchargePercent: 15,
    cancellationFee: 50,
    displayOrder: 1,
  },
  {
    slug: 'sedan-ac',
    name: 'Sedan AC',
    description: 'Four seats with boot space — the default for an airport run.',
    passengerCapacity: 4,
    luggageCapacity: 2,
    baseFare: 160,
    baseKm: 3,
    perKmRate: 16,
    perMinuteRate: 2,
    minimumFare: 200,
    waitingChargePerHour: 120,
    nightSurchargePercent: 15,
    cancellationFee: 75,
    displayOrder: 2,
  },
  {
    slug: 'suv',
    name: 'SUV',
    description: 'Six or seven seats and room for luggage. Outstation favourite.',
    passengerCapacity: 7,
    luggageCapacity: 4,
    baseFare: 240,
    baseKm: 4,
    perKmRate: 21,
    perMinuteRate: 2.5,
    minimumFare: 320,
    waitingChargePerHour: 150,
    nightSurchargePercent: 20,
    cancellationFee: 120,
    displayOrder: 3,
  },
  {
    slug: 'tempo-traveller',
    name: 'Tempo Traveller',
    description: 'Twelve seats for a group transfer or a wedding party.',
    passengerCapacity: 12,
    luggageCapacity: 10,
    baseFare: 650,
    baseKm: 5,
    perKmRate: 32,
    perMinuteRate: 4,
    minimumFare: 900,
    waitingChargePerHour: 250,
    nightSurchargePercent: 20,
    cancellationFee: 300,
    displayOrder: 4,
  },
];

const DRIVERS = [
  { name: 'Ramesh Kumar', phone: '9811000101', licenseNumber: 'DL0120110012345', city: 'New Delhi', state: 'Delhi', rating: 4.7, totalTrips: 412, licenseExpiryDays: 540 },
  { name: 'Imran Shaikh', phone: '9811000102', licenseNumber: 'MH0220120023456', city: 'Mumbai', state: 'Maharashtra', rating: 4.5, totalTrips: 268, licenseExpiryDays: 120 },
  { name: 'Sunil Yadav', phone: '9811000103', licenseNumber: 'UP1420140034567', city: 'Noida', state: 'Uttar Pradesh', rating: 4.8, totalTrips: 533, licenseExpiryDays: 21, status: 'AVAILABLE' },
  { name: 'Arjun Nair', phone: '9811000104', licenseNumber: 'KL0720150045678', city: 'Kochi', state: 'Kerala', rating: 4.3, totalTrips: 147, licenseExpiryDays: 900 },
  { name: 'Baldev Singh', phone: '9811000105', licenseNumber: 'PB0320130056789', city: 'Chandigarh', state: 'Punjab', rating: 4.6, totalTrips: 321, licenseExpiryDays: 365, status: 'ON_LEAVE' },
  { name: 'Prakash Rao', phone: '9811000106', licenseNumber: 'TS0920160067890', city: 'Hyderabad', state: 'Telangana', rating: 4.2, totalTrips: 96, licenseExpiryDays: 700, status: 'OFF_DUTY' },
];

const VEHICLES = [
  { registrationNumber: 'DL3CAB1234', classSlug: 'sedan-ac', driverPhone: '9811000101', make: 'Maruti Suzuki', model: 'Dzire', manufactureYear: 2022, color: 'White', seatingCapacity: 4, fuelType: 'CNG', odometerKm: 84210 },
  { registrationNumber: 'MH12XY5678', classSlug: 'suv', driverPhone: '9811000102', make: 'Toyota', model: 'Innova Crysta', manufactureYear: 2021, color: 'Silver', seatingCapacity: 7, fuelType: 'DIESEL', odometerKm: 132400 },
  { registrationNumber: 'UP16AB9012', classSlug: 'hatchback', driverPhone: '9811000103', make: 'Hyundai', model: 'i10 Nios', manufactureYear: 2023, color: 'Grey', seatingCapacity: 4, fuelType: 'PETROL', odometerKm: 31560 },
  { registrationNumber: 'KL07CD3456', classSlug: 'sedan-ac', driverPhone: '9811000104', make: 'Honda', model: 'City', manufactureYear: 2020, color: 'Black', seatingCapacity: 4, fuelType: 'PETROL', odometerKm: 97830 },
  { registrationNumber: 'PB03EF7890', classSlug: 'tempo-traveller', driverPhone: '9811000105', make: 'Force', model: 'Traveller 3350', manufactureYear: 2019, color: 'White', seatingCapacity: 12, fuelType: 'DIESEL', odometerKm: 218900 },
  { registrationNumber: 'TS09GH2345', classSlug: 'suv', driverPhone: null, make: 'Mahindra', model: 'XUV700', manufactureYear: 2023, color: 'Blue', seatingCapacity: 7, fuelType: 'DIESEL', odometerKm: 24100, status: 'MAINTENANCE' },
];

/**
 * Eight bookings spread across the lifecycle and the calendar — two finished, one running,
 * one cancelled, and the rest ahead of today — so every list filter, the summary strip and
 * the status badges all have something real to show on a first run.
 */
const BOOKINGS = [
  {
    suffix: '0001',
    tripType: 'AIRPORT_DROP',
    status: 'COMPLETED',
    customerName: 'Anita Desai',
    customerPhone: '9820012001',
    customerEmail: 'anita.desai@example.com',
    pickupAddress: 'B-42, Greater Kailash II, New Delhi',
    pickupLandmark: 'Next to the M block market',
    dropAddress: 'Terminal 3, Indira Gandhi International Airport, New Delhi',
    pickupAt: at(-4, 4, 30),
    classSlug: 'sedan-ac',
    driverPhone: '9811000101',
    registrationNumber: 'DL3CAB1234',
    estimatedDistanceKm: 21.4,
    estimatedDurationMinutes: 38,
    actualDistanceKm: 22.1,
    passengerCount: 2,
    luggageCount: 3,
    flightNumber: 'AI 806',
    fare: { baseFare: 160, distanceFare: 294, nightSurcharge: 68, tollCharge: 90, taxAmount: 30 },
    advancePaid: 642,
    paymentMode: 'UPI',
    passengers: [
      { fullName: 'Anita Desai', phone: '9820012001', adultCount: 1, childCount: 0, infantCount: 0, seatsRequired: 1, isPrimary: true },
      { fullName: 'Rahul Desai', adultCount: 1, childCount: 0, infantCount: 0, seatsRequired: 1, isPrimary: false },
    ],
  },
  {
    suffix: '0002',
    tripType: 'OUTSTATION',
    status: 'COMPLETED',
    customerName: 'Vikram Mehta',
    customerPhone: '9820012002',
    pickupAddress: 'Hiranandani Gardens, Powai, Mumbai',
    dropAddress: 'Lonavala Railway Station, Lonavala',
    pickupAt: at(-2, 7, 0),
    classSlug: 'suv',
    driverPhone: '9811000102',
    registrationNumber: 'MH12XY5678',
    estimatedDistanceKm: 86,
    estimatedDurationMinutes: 135,
    actualDistanceKm: 89.3,
    passengerCount: 5,
    luggageCount: 4,
    fare: { baseFare: 240, distanceFare: 1722, tollCharge: 220, taxAmount: 109 },
    advancePaid: 1000,
    paymentMode: 'CARD',
  },
  {
    suffix: '0003',
    tripType: 'ONE_WAY',
    status: 'ON_TRIP',
    customerName: 'Fatima Qureshi',
    customerPhone: '9820012003',
    pickupAddress: 'Sector 62, Noida',
    pickupLandmark: 'Opposite the Fortis hospital gate',
    dropAddress: 'Connaught Place, New Delhi',
    pickupAt: at(0, 9, 15),
    classSlug: 'hatchback',
    driverPhone: '9811000103',
    registrationNumber: 'UP16AB9012',
    estimatedDistanceKm: 24.8,
    estimatedDurationMinutes: 55,
    passengerCount: 1,
    fare: { baseFare: 120, distanceFare: 283, taxAmount: 20 },
    advancePaid: 0,
    paymentMode: 'CASH',
  },
  {
    suffix: '0004',
    tripType: 'AIRPORT_PICKUP',
    status: 'ASSIGNED',
    customerName: 'Rohit Shetty',
    customerPhone: '9820012004',
    customerEmail: 'rohit.shetty@example.com',
    pickupAddress: 'Cochin International Airport, Nedumbassery',
    dropAddress: 'Marine Drive, Ernakulam, Kochi',
    pickupAt: at(0, 21, 45),
    classSlug: 'sedan-ac',
    driverPhone: '9811000104',
    registrationNumber: 'KL07CD3456',
    estimatedDistanceKm: 31.2,
    estimatedDurationMinutes: 52,
    passengerCount: 3,
    luggageCount: 4,
    flightNumber: '6E 2134',
    fare: { baseFare: 160, distanceFare: 451, nightSurcharge: 92, tollCharge: 60, taxAmount: 38 },
    advancePaid: 400,
    paymentMode: 'UPI',
    specialInstructions: 'Flight lands 21:20 — wait at the arrivals pillar 4 with a name board.',
  },
  {
    suffix: '0005',
    tripType: 'ROUND_TRIP',
    status: 'CONFIRMED',
    customerName: 'Sheela Krishnan',
    customerPhone: '9820012005',
    pickupAddress: 'Jubilee Hills Road No. 36, Hyderabad',
    dropAddress: 'Ramoji Film City, Hyderabad',
    pickupAt: at(2, 6, 30),
    returnAt: at(2, 19, 0),
    classSlug: 'suv',
    estimatedDistanceKm: 38.6,
    estimatedDurationMinutes: 70,
    passengerCount: 6,
    luggageCount: 2,
    fare: { baseFare: 240, distanceFare: 727, tollCharge: 80, taxAmount: 52 },
    advancePaid: 500,
    paymentMode: 'UPI',
    internalNotes: 'Regular corporate account — invoice monthly.',
    passengers: [
      { fullName: 'Sheela Krishnan', phone: '9820012005', adultCount: 2, childCount: 0, infantCount: 0, seatsRequired: 2, isPrimary: true },
      { fullName: 'Krishnan family', adultCount: 2, childCount: 2, infantCount: 0, seatsRequired: 4, notes: 'Two children, booster seat for the younger one', isPrimary: false },
    ],
  },
  {
    suffix: '0006',
    tripType: 'HOURLY',
    status: 'PENDING',
    customerName: 'Gagandeep Sethi',
    customerPhone: '9820012006',
    pickupAddress: 'Sector 17 Plaza, Chandigarh',
    pickupAt: at(3, 10, 0),
    durationHours: 6,
    classSlug: 'tempo-traveller',
    passengerCount: 11,
    luggageCount: 6,
    fare: { baseFare: 650, distanceFare: 0, waitingCharge: 1500, taxAmount: 108 },
    advancePaid: 0,
    paymentMode: 'CASH',
    specialInstructions: 'Wedding party — keep the cab with them all morning.',
    passengers: [
      { fullName: 'Gagandeep Sethi', phone: '9820012006', adultCount: 4, childCount: 1, infantCount: 0, seatsRequired: 5, isPrimary: true },
      { fullName: 'Sethi relatives', adultCount: 5, childCount: 1, infantCount: 0, seatsRequired: 6, isPrimary: false },
    ],
  },
  {
    suffix: '0007',
    tripType: 'ONE_WAY',
    status: 'PENDING',
    customerName: 'Meera Joshi',
    customerPhone: '9820012007',
    pickupAddress: 'Andheri East, Mumbai',
    dropAddress: 'Bandra Kurla Complex, Mumbai',
    pickupAt: at(4, 8, 30),
    classSlug: 'hatchback',
    estimatedDistanceKm: 11.9,
    estimatedDurationMinutes: 40,
    passengerCount: 2,
    fare: { baseFare: 120, distanceFare: 116, taxAmount: 12 },
    advancePaid: 0,
    paymentMode: 'CASH',
  },
  {
    suffix: '0008',
    tripType: 'OUTSTATION',
    status: 'CANCELLED',
    customerName: 'Daniel Fernandes',
    customerPhone: '9820012008',
    pickupAddress: 'Panjim Bus Stand, Panaji, Goa',
    dropAddress: 'Gokarna Beach Road, Gokarna',
    pickupAt: at(1, 5, 30),
    classSlug: 'suv',
    estimatedDistanceKm: 142,
    estimatedDurationMinutes: 210,
    passengerCount: 4,
    luggageCount: 4,
    fare: { baseFare: 240, distanceFare: 2898, tollCharge: 260, taxAmount: 170 },
    advancePaid: 0,
    paymentMode: 'CASH',
    cancellationReason: 'Customer postponed the trip; will rebook for next month.',
  },
];

/** Charges minus discount; the stored total and balance are always derived, never typed. */
const totalOf = (fare, discountAmount = 0) =>
  Math.max(
    0,
    (fare.baseFare ?? 0) +
      (fare.distanceFare ?? 0) +
      (fare.waitingCharge ?? 0) +
      (fare.nightSurcharge ?? 0) +
      (fare.tollCharge ?? 0) +
      (fare.parkingCharge ?? 0) +
      (fare.extraCharge ?? 0) +
      (fare.taxAmount ?? 0) -
      discountAmount
  );

const paymentStatusFor = (total, advance) => (advance <= 0 ? 'UNPAID' : advance >= total ? 'PAID' : 'PARTIALLY_PAID');

/**
 * The trail a booking in a given state must have walked. Written out rather than generated
 * so the seeded history matches BOOKING_STATUS_TRANSITIONS exactly — a demo row that shows
 * an illegal move would be worse than no history at all.
 */
const historyFor = (status) => {
  const created = [{ from: null, to: 'PENDING', note: 'Taken over the phone' }];
  const confirmed = [...created, { from: 'PENDING', to: 'CONFIRMED', note: 'Customer confirmed' }];
  const assigned = [...confirmed, { from: 'CONFIRMED', to: 'ASSIGNED', note: 'Driver and cab allotted' }];
  const onTrip = [...assigned, { from: 'ASSIGNED', to: 'ON_TRIP', note: 'Picked up' }];

  switch (status) {
    case 'PENDING':
      return created;
    case 'CONFIRMED':
      return confirmed;
    case 'ASSIGNED':
      return assigned;
    case 'ON_TRIP':
      return onTrip;
    case 'COMPLETED':
      return [...onTrip, { from: 'ON_TRIP', to: 'COMPLETED', note: 'Dropped off' }];
    case 'CANCELLED':
      return [...confirmed, { from: 'CONFIRMED', to: 'CANCELLED', note: 'Called off by the customer' }];
    default:
      return created;
  }
};

/**
 * Idempotent: every row is keyed on something unique (slug, phone, registration, booking
 * number), so re-running the seed updates in place rather than piling up duplicates.
 */
async function seedFleet(adminUserId) {
  const classesBySlug = new Map();
  for (const item of CAB_CLASSES) {
    const row = await prisma.vehicleType.upsert({
      where: { slug: item.slug },
      update: { ...item, createdById: adminUserId },
      create: { ...item, createdById: adminUserId },
    });
    classesBySlug.set(item.slug, row.id);
  }

  const driversByPhone = new Map();
  for (const item of DRIVERS) {
    const { licenseExpiryDays, ...rest } = item;
    const data = {
      ...rest,
      status: item.status ?? 'AVAILABLE',
      licenseExpiry: at(licenseExpiryDays, 0),
      joinedAt: at(-(600 + item.totalTrips), 0),
      createdById: adminUserId,
    };
    const row = await prisma.driver.upsert({ where: { phone: item.phone }, update: data, create: data });
    driversByPhone.set(item.phone, row.id);
  }

  const vehiclesByReg = new Map();
  for (const item of VEHICLES) {
    const { classSlug, driverPhone, ...rest } = item;
    const data = {
      ...rest,
      status: item.status ?? 'ACTIVE',
      vehicleTypeId: classesBySlug.get(classSlug),
      driverId: driverPhone ? driversByPhone.get(driverPhone) : null,
      // Staggered so the "papers expiring" filter has both a warning and a clean case.
      insuranceExpiry: at(45 + vehiclesByReg.size * 70, 0),
      fitnessExpiry: at(200 + vehiclesByReg.size * 40, 0),
      permitExpiry: at(150 + vehiclesByReg.size * 60, 0),
      pucExpiry: at(25 + vehiclesByReg.size * 30, 0),
      createdById: adminUserId,
    };
    const row = await prisma.vehicle.upsert({ where: { registrationNumber: item.registrationNumber }, update: data, create: data });
    vehiclesByReg.set(item.registrationNumber, row.id);
  }

  for (const item of BOOKINGS) {
    const { suffix, classSlug, driverPhone, registrationNumber, fare, cancellationReason, ...rest } = item;
    // A fixed date part keeps the number stable across re-runs, which is what makes the
    // upsert idempotent; the running system generates these from the pickup day instead.
    const bookingNumber = `GADDI-SEED-${suffix}`;

    const discountAmount = 0;
    const totalFare = totalOf(fare, discountAmount);
    const advancePaid = Math.min(item.advancePaid ?? 0, totalFare);
    const balanceDue = totalFare - advancePaid;

    const assigned = !!driverPhone;
    const data = {
      ...rest,
      bookingNumber,
      source: 'ADMIN',
      vehicleTypeId: classesBySlug.get(classSlug),
      driverId: driverPhone ? driversByPhone.get(driverPhone) : null,
      vehicleId: registrationNumber ? vehiclesByReg.get(registrationNumber) : null,
      baseFare: fare.baseFare ?? 0,
      distanceFare: fare.distanceFare ?? 0,
      waitingCharge: fare.waitingCharge ?? 0,
      nightSurcharge: fare.nightSurcharge ?? 0,
      tollCharge: fare.tollCharge ?? 0,
      parkingCharge: fare.parkingCharge ?? 0,
      extraCharge: fare.extraCharge ?? 0,
      taxAmount: fare.taxAmount ?? 0,
      discountAmount,
      totalFare,
      advancePaid,
      balanceDue,
      paymentStatus: paymentStatusFor(totalFare, advancePaid),
      // The lifecycle stamps have to agree with the status, or the dispatch panel shows a
      // completed trip that was never started.
      assignedAt: assigned ? new Date(item.pickupAt.getTime() - 3 * 3600_000) : null,
      startedAt: ['ON_TRIP', 'COMPLETED'].includes(item.status) ? item.pickupAt : null,
      completedAt: item.status === 'COMPLETED' ? new Date(item.pickupAt.getTime() + 60 * 60_000) : null,
      cancelledAt: item.status === 'CANCELLED' ? new Date(item.pickupAt.getTime() - 20 * 3600_000) : null,
      cancellationReason: item.status === 'CANCELLED' ? cancellationReason : null,
      cancelledById: item.status === 'CANCELLED' ? adminUserId : null,
      createdById: adminUserId,
    };

    const booking = await prisma.booking.upsert({ where: { bookingNumber }, update: data, create: data });

    // Children are rewritten rather than upserted: they have no natural key, so a second run
    // would otherwise append a duplicate set to every seeded booking.
    await prisma.bookingPassenger.deleteMany({ where: { bookingId: booking.id } });
    if (item.passengers?.length) {
      await prisma.bookingPassenger.createMany({ data: item.passengers.map((p) => ({ ...p, bookingId: booking.id })) });
    }

    await prisma.bookingStatusHistory.deleteMany({ where: { bookingId: booking.id } });
    await prisma.bookingStatusHistory.createMany({
      data: historyFor(item.status).map((entry, index) => ({
        bookingId: booking.id,
        fromStatus: entry.from,
        toStatus: entry.to,
        note: entry.note ?? null,
        changedById: adminUserId,
        // Spaced backwards from the pickup so the trail reads in order.
        changedAt: new Date(item.pickupAt.getTime() - (6 - index) * 3600_000),
      })),
    });
  }

  console.log(
    `Seeded ${CAB_CLASSES.length} cab classes, ${DRIVERS.length} drivers, ${VEHICLES.length} cabs and ${BOOKINGS.length} bookings (with passengers and status history).`
  );
}

main()
  .catch((error) => {
    console.error('Seed failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
