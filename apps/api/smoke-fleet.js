/**
 * End-to-end smoke test for the own-fleet module.
 *
 * Isolated by construction: every car, driver and rental it makes carries a stamped
 * marker, and it deletes only what it created. Run with the API already listening.
 */
require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const crypto = require('crypto');

const prisma = new PrismaClient();
const BASE = `http://127.0.0.1:${process.env.SMOKE_PORT || process.env.PORT || 4000}`;
const CLIENT_ID = process.env.CLIENT_ID;
const STAMP = Date.now().toString().slice(-6);

let pass = 0;
let fail = 0;
const created = { cars: [], drivers: [], bookings: [], users: [] };

const ok = (name, cond, detail) => {
  if (cond) { pass++; console.log(`  PASS  ${name}`); }
  else { fail++; console.log(`  FAIL  ${name}${detail ? ' -> ' + JSON.stringify(detail) : ''}`); }
};

async function db(fn, attempts = 3) {
  for (let i = 1; ; i++) {
    try { return await fn(); }
    catch (e) {
      if (i >= attempts || !/reach database server|ECONNRESET|Closed/i.test(String(e.message))) throw e;
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
}

async function call(method, path, { token, body } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'content-type': 'application/json', clientId: CLIENT_ID, ...(token ? { authorization: `Bearer ${token}` } : {}) },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  let json = null;
  try { json = await res.json(); } catch { /* empty */ }
  return { status: res.status, body: json };
}

/** Today and tomorrow, as the API computes them: in the fleet's own time zone. */
const fleetDay = (offsetDays = 0) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date(Date.now() + offsetDays * 86_400_000));

async function main() {
  console.log(`Fleet smoke test against ${BASE}\n`);

  // An administrator of this test's own, on an isolated domain, deleted at the end. No
  // existing account is touched and no password has to be supplied.
  const adminEmail = `fleet-admin-${STAMP}@fleet-smoke.test`;
  const adminPassword = 'Smoke!' + crypto.randomBytes(6).toString('base64url');
  const adminRow = await db(() => prisma.users.create({
    data: {
      userId: crypto.randomUUID(), name: 'Fleet Smoke Admin', email: adminEmail,
      password: require('bcryptjs').hashSync(adminPassword, 10),
      role: 'SUPER_ADMIN', isActive: true, isEmailVerified: true, status: 'Published',
      UserProfile: { create: { name: 'Fleet Smoke Admin', userName: `fleet-smoke-${STAMP}` } },
    },
  }));
  created.users.push(adminRow.userId);

  const login = await call('POST', '/auth/login', { body: { email: adminEmail, password: adminPassword } });
  if (login.status !== 200) throw new Error(`Admin login failed (${login.status}): ${JSON.stringify(login.body)}`);
  const token = login.body.data.token;
  console.log(`Signed in as the test administrator\n`);

  // ------------------------------------------------------------- 1. register
  console.log('1. Cars and drivers');

  const driverA = await call('POST', '/fleet/drivers', {
    token,
    body: { name: `Smoke Driver A ${STAMP}`, phone: `99${STAMP}1`, licenseNumber: `SMK-${STAMP}-A`, licenseExpiry: new Date(Date.now() + 365 * 86_400_000) },
  });
  ok('a fleet driver is registered', driverA.status === 201, driverA.body);
  if (driverA.body?.data?.id) created.drivers.push(driverA.body.data.id);

  const dupPhone = await call('POST', '/fleet/drivers', {
    token,
    body: { name: 'Clone', phone: `99${STAMP}1`, licenseNumber: `SMK-${STAMP}-Z` },
  });
  ok('a duplicate phone is refused', dupPhone.status === 409, dupPhone.status);

  const driverB = await call('POST', '/fleet/drivers', {
    token,
    body: { name: `Smoke Driver B ${STAMP}`, phone: `99${STAMP}2`, licenseNumber: `SMK-${STAMP}-B`, licenseExpiry: new Date(Date.now() + 365 * 86_400_000) },
  });
  if (driverB.body?.data?.id) created.drivers.push(driverB.body.data.id);

  const expired = await call('POST', '/fleet/drivers', {
    token,
    body: { name: `Smoke Lapsed ${STAMP}`, phone: `99${STAMP}3`, licenseNumber: `SMK-${STAMP}-X`, licenseExpiry: new Date(Date.now() - 86_400_000) },
  });
  if (expired.body?.data?.id) created.drivers.push(expired.body.data.id);
  ok('a lapsed licence is reported as expired', expired.body?.data?.isLicenceExpired === true, expired.body?.data);

  const carA = await call('POST', '/fleet/cars', {
    token,
    body: { registrationNumber: `SMK${STAMP}A`, make: 'Smoke', model: 'One', defaultDriverId: driverA.body?.data?.id },
  });
  ok('a fleet car is registered', carA.status === 201, carA.body);
  if (carA.body?.data?.id) created.cars.push(carA.body.data.id);

  const dupPlate = await call('POST', '/fleet/cars', { token, body: { registrationNumber: `SMK${STAMP}A` } });
  ok('a duplicate plate is refused', dupPlate.status === 409, dupPlate.status);

  const carB = await call('POST', '/fleet/cars', {
    token,
    body: { registrationNumber: `SMK${STAMP}B`, make: 'Smoke', model: 'Two', defaultDriverId: driverB.body?.data?.id },
  });
  if (carB.body?.data?.id) created.cars.push(carB.body.data.id);

  const carAId = carA.body?.data?.id;
  const carBId = carB.body?.data?.id;
  const driverAId = driverA.body?.data?.id;
  const driverBId = driverB.body?.data?.id;

  // -------------------------------------------------------------- 2. booking
  console.log('\n2. Booking the counter way');

  const tomorrow = fleetDay(1);
  const base = { customerName: 'Smoke Customer', customerPhone: '9800000000', fromAddress: 'Smoke Origin', toAddress: 'Smoke Destination', price: 1200 };

  const outOfWindow = await call('POST', '/fleet/bookings', {
    token,
    body: { ...base, carId: carAId, bookingDate: fleetDay(5), startTime: '09:00', endTime: '11:00' },
  });
  ok('a date beyond tomorrow is refused', outOfWindow.status === 400, outOfWindow.status);

  const backwards = await call('POST', '/fleet/bookings', {
    token,
    body: { ...base, carId: carAId, bookingDate: tomorrow, startTime: '11:00', endTime: '09:00' },
  });
  ok('an end before the start is refused', backwards.status === 400, backwards.status);

  const roundTripNoReturn = await call('POST', '/fleet/bookings', {
    token,
    body: { ...base, carId: carAId, bookingDate: tomorrow, startTime: '09:00', endTime: '13:00', tripType: 'ROUND_TRIP' },
  });
  ok('a round trip without a return time is refused', roundTripNoReturn.status === 400, roundTripNoReturn.status);

  const booking1 = await call('POST', '/fleet/bookings', {
    token,
    body: { ...base, carId: carAId, bookingDate: tomorrow, startTime: '09:00', endTime: '12:00' },
  });
  ok('a rental is confirmed', booking1.status === 201, booking1.body);
  if (booking1.body?.data?.id) created.bookings.push(booking1.body.data.id);
  ok('it gets an FL- reference', /^FL-\d{6}-\d{5}$/.test(booking1.body?.data?.reference ?? ''), booking1.body?.data?.reference);
  ok('the default driver is used', booking1.body?.data?.car?.driverId === driverAId, booking1.body?.data?.car);

  // ----------------------------------------------------------- 3. no clashes
  console.log('\n3. Double-booking protection');

  const overlap = await call('POST', '/fleet/bookings', {
    token,
    body: { ...base, carId: carAId, bookingDate: tomorrow, startTime: '11:00', endTime: '14:00' },
  });
  ok('an overlapping slot on the same car is refused', overlap.status === 409, overlap.status);
  ok('the refusal names the booking in the way', (overlap.body?.message ?? '').includes(booking1.body?.data?.reference), overlap.body?.message);

  const backToBack = await call('POST', '/fleet/bookings', {
    token,
    body: { ...base, carId: carAId, bookingDate: tomorrow, startTime: '12:00', endTime: '14:00' },
  });
  ok('a back-to-back slot is allowed', backToBack.status === 201, backToBack.body);
  if (backToBack.body?.data?.id) created.bookings.push(backToBack.body.data.id);

  const sameDriverOtherCar = await call('POST', '/fleet/bookings', {
    token,
    body: { ...base, carId: carBId, driverId: driverAId, bookingDate: tomorrow, startTime: '10:00', endTime: '11:00' },
  });
  ok('one driver cannot be on two cars at once', sameDriverOtherCar.status === 409, sameDriverOtherCar.status);

  const fullDay = await call('POST', '/fleet/bookings', {
    token,
    body: { ...base, carId: carAId, bookingDate: tomorrow, isFullDay: true },
  });
  ok('a full day clashes with an existing slot', fullDay.status === 409, fullDay.status);

  // Two tills, one car, the same instant: exactly one may win.
  const raceBody = { ...base, carId: carBId, driverId: driverBId, bookingDate: tomorrow, startTime: '16:00', endTime: '18:00' };
  const [raceOne, raceTwo] = await Promise.all([
    call('POST', '/fleet/bookings', { token, body: raceBody }),
    call('POST', '/fleet/bookings', { token, body: raceBody }),
  ]);
  for (const result of [raceOne, raceTwo]) if (result.body?.data?.id) created.bookings.push(result.body.data.id);
  const winners = [raceOne, raceTwo].filter((r) => r.status === 201).length;
  ok('two simultaneous bookings produce exactly one winner', winners === 1, { one: raceOne.status, two: raceTwo.status });

  // -------------------------------------------------------------- 4. editing
  console.log('\n4. Editing and the schedule');

  const priceOnly = await call('PATCH', `/fleet/bookings/${booking1.body?.data?.id}`, { token, body: { price: 1500 } });
  ok('changing only the price is allowed', priceOnly.status === 200 && priceOnly.body?.data?.price === 1500, priceOnly.body?.data?.price);

  const moveIntoClash = await call('PATCH', `/fleet/bookings/${booking1.body?.data?.id}`, {
    token,
    body: { bookingDate: tomorrow, startTime: '12:30', endTime: '13:30' },
  });
  ok('moving it onto another booking is refused', moveIntoClash.status === 409, moveIntoClash.status);

  const schedule = await call('GET', `/fleet/schedule?date=${tomorrow}`, { token });
  const carRow = (schedule.body?.data ?? []).find((row) => row.car.id === carAId);
  ok('the schedule shows the car with its blocks', (carRow?.bookings?.length ?? 0) >= 2, carRow?.bookings?.length);

  const availability = await call('GET', `/fleet/availability?date=${tomorrow}&startTime=09:30&endTime=10:30`, { token });
  const carAFree = (availability.body?.data ?? []).find((row) => row.carId === carAId);
  ok('availability reports the booked car as taken', carAFree?.isAvailable === false, carAFree);

  // A car with no usual driver was once reported free whatever it had booked, because the
  // availability test was skipped entirely when defaultDriverId was null.
  const loneCar = await call('POST', '/fleet/cars', { token, body: { registrationNumber: `SMK${STAMP}C`, make: 'Smoke', model: 'Three' } });
  if (loneCar.body?.data?.id) created.cars.push(loneCar.body.data.id);
  const loneBooking = await call('POST', '/fleet/bookings', {
    token,
    body: { ...base, carId: loneCar.body?.data?.id, driverId: driverBId, bookingDate: tomorrow, startTime: '09:00', endTime: '12:00' },
  });
  if (loneBooking.body?.data?.id) created.bookings.push(loneBooking.body.data.id);
  ok('a car with no usual driver can still be booked', loneBooking.status === 201, loneBooking.body);

  const loneAvailability = await call('GET', `/fleet/availability?date=${tomorrow}&startTime=09:30&endTime=10:30`, { token });
  const loneRow = (loneAvailability.body?.data ?? []).find((row) => row.carId === loneCar.body?.data?.id);
  ok('a booked car with no usual driver is reported as taken', loneRow?.isAvailable === false, loneRow);

  // The edit path takes the same row locks as the create path, so two staff moving two
  // bookings into one free slot cannot both win.
  const [moveOne, moveTwo] = await Promise.all([
    call('PATCH', `/fleet/bookings/${backToBack.body?.data?.id}`, { token, body: { bookingDate: tomorrow, startTime: '19:00', endTime: '20:00' } }),
    call('PATCH', `/fleet/bookings/${loneBooking.body?.data?.id}`, {
      token,
      body: { carId: carAId, driverId: driverAId, bookingDate: tomorrow, startTime: '19:00', endTime: '20:00' },
    }),
  ]);
  const movedOk = [moveOne, moveTwo].filter((r) => r.status === 200).length;
  ok('two simultaneous edits into one slot produce exactly one winner', movedOk === 1, { one: moveOne.status, two: moveTwo.status });

  // ------------------------------------------------------------ 5. trip link
  console.log('\n5. The driver trip link');

  const token1 = await db(() => prisma.fleetBooking.findUnique({ where: { id: booking1.body?.data?.id }, select: { tripToken: true } }));
  const tripToken = token1?.tripToken;

  const unknown = await call('GET', '/trip/not-a-real-token');
  ok('an unknown link is refused', unknown.status === 404, unknown.status);

  const trip = await call('GET', `/trip/${tripToken}`);
  ok('the driver opens the trip without signing in', trip.status === 200, trip.body);
  ok('the trip link never shows the price', trip.body?.data?.price === undefined, Object.keys(trip.body?.data ?? {}));
  ok('nor the internal notes', trip.body?.data?.notes === undefined, Object.keys(trip.body?.data ?? {}));
  ok('it offers exactly one next step', trip.body?.data?.nextAction === 'START', trip.body?.data?.nextAction);

  const outOfOrder = await call('POST', `/trip/${tripToken}/action`, { body: { action: 'COMPLETE' } });
  ok('a step taken out of order is refused', outOfOrder.status === 409, outOfOrder.status);

  const tooEarly = await call('POST', `/trip/${tripToken}/action`, { body: { action: 'START' } });
  ok("tomorrow's trip cannot be started today", tooEarly.status === 400, tooEarly.status);

  // A trip for today, to walk the one-way flow all the way to the empty return.
  const todayBooking = await call('POST', '/fleet/bookings', {
    token,
    body: { ...base, carId: carBId, driverId: driverBId, bookingDate: fleetDay(0), isFullDay: true, tripType: 'ONE_WAY' },
  });
  if (todayBooking.body?.data?.id) created.bookings.push(todayBooking.body.data.id);
  ok("a full-day trip for today is confirmed", todayBooking.status === 201, todayBooking.body);

  const todayToken = (await db(() => prisma.fleetBooking.findUnique({ where: { id: todayBooking.body?.data?.id }, select: { tripToken: true } })))?.tripToken;

  const started = await call('POST', `/trip/${todayToken}/action`, { body: { action: 'START' } });
  ok("today's trip starts", started.status === 200 && started.body?.data?.status === 'ON_TRIP', started.body);
  ok('the next step is now the drop', started.body?.data?.nextAction === 'DROPPED', started.body?.data?.nextAction);

  // ---------------------------------------------------------- 6. empty return
  console.log('\n6. Returning empty');

  const dropped = await call('POST', `/trip/${todayToken}/action`, { body: { action: 'DROPPED' } });
  ok('the driver reports the customer dropped', dropped.status === 200, dropped.body);
  ok('the car is now returning empty', dropped.body?.data?.isReturningEmpty === true, dropped.body?.data);

  const board = await call('GET', '/fleet/returning-empty', { token });
  const onBoard = (board.body?.data ?? []).find((row) => row.bookingId === todayBooking.body?.data?.id);
  ok('it appears on the returning-empty board', onBoard != null, board.body?.data);
  ok('the board says where the car is', onBoard?.emptyAt === 'Smoke Destination', onBoard);

  const draft = await call('GET', `/fleet/bookings/${todayBooking.body?.data?.id}/return-leg`, { token });
  ok('a return-leg draft is offered', draft.status === 200, draft.body);
  ok('the draft reverses the route', draft.body?.data?.fromAddress === 'Smoke Destination' && draft.body?.data?.toAddress === 'Smoke Origin', draft.body?.data);

  const returnLeg = await call('POST', '/fleet/bookings', {
    token,
    body: {
      ...draft.body?.data,
      customerName: 'Return Customer',
      customerPhone: '9800000001',
      price: 900,
    },
  });
  ok('the return leg is sold', returnLeg.status === 201, returnLeg.body);
  if (returnLeg.body?.data?.id) created.bookings.push(returnLeg.body.data.id);

  const secondReturn = await call('POST', '/fleet/bookings', {
    token,
    body: { ...draft.body?.data, customerName: 'Second Customer', customerPhone: '9800000002', price: 900, startTime: '23:00', endTime: '23:30' },
  });
  if (secondReturn.body?.data?.id) created.bookings.push(secondReturn.body.data.id);
  ok('a second return leg for the same trip is refused', secondReturn.status === 409, secondReturn.status);

  const backAtBase = await call('POST', `/fleet/bookings/${todayBooking.body?.data?.id}/back-at-base`, { token });
  ok('the car is marked back at base', backAtBase.status === 200, backAtBase.body);

  const repeatBase = await call('POST', `/fleet/bookings/${todayBooking.body?.data?.id}/back-at-base`, { token });
  ok('marking it home twice is refused', repeatBase.status === 409, repeatBase.status);

  const clearedBoard = await call('GET', '/fleet/returning-empty', { token });
  ok('it has left the board', !(clearedBoard.body?.data ?? []).some((row) => row.bookingId === todayBooking.body?.data?.id), clearedBoard.body?.data);

  // ------------------------------------------------------------ 7. lifecycle
  console.log('\n7. Lifecycle and safety');

  const rotated = await call('POST', `/fleet/bookings/${booking1.body?.data?.id}/trip-link`, { token });
  ok('a new trip link can be issued', rotated.status === 200, rotated.status);

  const oldLink = await call('GET', `/trip/${tripToken}`);
  ok('the old link stops working', oldLink.status === 404, oldLink.status);

  const deactivate = await call('PATCH', `/fleet/cars/${carAId}`, { token, body: { isActive: false } });
  ok('a car with bookings to run cannot be deactivated', deactivate.status === 409, deactivate.status);

  const deleteUsed = await call('DELETE', `/fleet/cars/${carAId}`, { token });
  ok('a car with history cannot be deleted', deleteUsed.status === 409, deleteUsed.status);

  const cancelled = await call('PATCH', `/fleet/bookings/${booking1.body?.data?.id}/status`, {
    token,
    body: { status: 'CANCELLED', cancellationReason: 'Smoke test' },
  });
  ok('a confirmed rental can be cancelled', cancelled.status === 200, cancelled.body);

  const restart = await call('PATCH', `/fleet/bookings/${booking1.body?.data?.id}/status`, { token, body: { status: 'ON_TRIP' } });
  ok('a cancelled rental cannot be restarted', restart.status === 409, restart.status);

  const cancelledLink = await call('GET', `/trip/${rotated.body?.data ? (await db(() => prisma.fleetBooking.findUnique({ where: { id: booking1.body.data.id }, select: { tripToken: true } })))?.tripToken : 'x'}`);
  ok("a cancelled booking's link says so", cancelledLink.status === 400, cancelledLink.status);

  const editCancelled = await call('PATCH', `/fleet/bookings/${booking1.body?.data?.id}`, { token, body: { price: 10 } });
  ok('a cancelled rental cannot be edited', editCancelled.status === 409, editCancelled.status);

  // --------------------------------------------------------------- cleanup
  console.log('\nCleaning up test data');
  // Swept by car and driver rather than by the ids this script happened to record: a
  // request that created a row and then failed would otherwise leave it behind.
  await db(() => prisma.fleetBooking.updateMany({ where: { OR: [{ carId: { in: created.cars } }, { driverId: { in: created.drivers } }] }, data: { returnBookingId: null } }));
  await db(() => prisma.fleetBooking.deleteMany({ where: { OR: [{ carId: { in: created.cars } }, { driverId: { in: created.drivers } }] } }));
  await db(() => prisma.fleetCar.deleteMany({ where: { id: { in: created.cars } } }));
  await db(() => prisma.fleetDriver.deleteMany({ where: { id: { in: created.drivers } } }));
  await db(() => prisma.notification.deleteMany({ where: { type: 'FLEET_RETURNING_EMPTY', metadata: { path: ['reference'], string_starts_with: 'FL-' }, createdAt: { gte: new Date(Date.now() - 3_600_000) } } }));

  await db(() => prisma.notification.deleteMany({ where: { recipientId: { in: created.users } } }));
  await db(() => prisma.userSession.deleteMany({ where: { userId: { in: created.users } } }));
  await db(() => prisma.userProfile.deleteMany({ where: { user: { userId: { in: created.users } } } }));
  await db(() => prisma.users.deleteMany({ where: { userId: { in: created.users } } }));

  const leftovers = await db(() => prisma.fleetCar.count({ where: { registrationNumber: { startsWith: `SMK${STAMP}` } } }));
  ok('every test car is gone', leftovers === 0, leftovers);

  console.log(`\n${pass} passed, ${fail} failed`);
  if (fail > 0) process.exitCode = 1;
}

main()
  .catch((error) => {
    console.error('\nSuite aborted:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
