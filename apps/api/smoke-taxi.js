/**
 * End-to-end smoke test for the taxi marketplace.
 *
 * Isolated by construction: every account it makes is on @taxi-smoke.test, every row it
 * writes is recorded and deleted at the end, and it touches nothing it did not create.
 * Run with the API already listening on PORT.
 */
require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const prisma = new PrismaClient();
const BASE = `http://127.0.0.1:${process.env.SMOKE_PORT || process.env.PORT || 4000}`;
const CLIENT_ID = process.env.CLIENT_ID;
const STAMP = Date.now().toString().slice(-7);
const DOMAIN = 'taxi-smoke.test';

let pass = 0;
let fail = 0;
const created = { users: [], drivers: [], vehicles: [], bookings: [] };

/** Same idea for the direct database reads this test makes outside the API. */
async function db(fn, attempts = 3) {
  for (let i = 1; ; i++) {
    try { return await fn(); }
    catch (e) {
      if (i >= attempts || !/reach database server|ECONNRESET|Closed/i.test(String(e.message))) throw e;
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
}

const ok = (name, cond, detail) => {
  if (cond) { pass++; console.log(`  PASS  ${name}`); }
  else { fail++; console.log(`  FAIL  ${name}${detail ? ' -> ' + JSON.stringify(detail) : ''}`); }
};

async function call(method, path, { token, body } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      'content-type': 'application/json',
      clientId: CLIENT_ID,
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  let json = null;
  try { json = await res.json(); } catch { /* empty body */ }
  return { status: res.status, body: json };
}

/**
 * The database is a remote Neon instance that occasionally refuses the first connection
 * after an idle period. That is the hosting, not the code, so one retry keeps a cold
 * start from being reported as a failing assertion.
 */
async function callRetry(method, path, opts) {
  const first = await call(method, path, opts);
  const transient = first.status >= 500 && /reach database server|Transaction already closed|ECONNRESET/i.test(JSON.stringify(first.body || ''));
  if (!transient) return first;
  await new Promise((r) => setTimeout(r, 2000));
  return call(method, path, opts);
}

async function main() {
  console.log(`\nTaxi marketplace smoke test  (${BASE})\n`);

  // ---------------------------------------------------------------- 1. registration
  console.log('1. Self-registration');
  const custEmail = `rider-${STAMP}@${DOMAIN}`;
  const drvEmail = `driver-${STAMP}@${DOMAIN}`;
  const PASSWORD = 'SmokeTest!2026';

  const reg = await callRetry('POST', '/auth/register/customer', {
    body: { name: 'Smoke Rider', email: custEmail, phone: '9876500' + STAMP.slice(-3), password: PASSWORD, confirmPassword: PASSWORD },
  });
  ok('customer registers and is signed in', reg.status === 201 && !!reg.body?.data?.token, reg.body);
  const custToken = reg.body?.data?.token;
  const custUserId = reg.body?.data?.user?.userId ?? reg.body?.data?.userId;
  if (custUserId) created.users.push(custUserId);

  ok('registration does not leak a password hash', !JSON.stringify(reg.body).match(/\$2[aby]\$/), 'hash found in body');
  ok('registered customer is a CUSTOMER, not an admin', reg.body?.data?.user?.role === 'CUSTOMER', reg.body?.data?.user?.role);

  const escalate = await call('POST', '/auth/register/customer', {
    body: { name: 'Sneaky', email: `sneak-${STAMP}@${DOMAIN}`, phone: '9876511' + STAMP.slice(-3), password: PASSWORD, confirmPassword: PASSWORD, role: 'SUPER_ADMIN' },
  });
  const sneakId = escalate.body?.data?.user?.userId;
  if (sneakId) created.users.push(sneakId);
  ok('a role in the request body is ignored', escalate.body?.data?.user?.role === 'CUSTOMER', escalate.body?.data?.user?.role);

  const dreg = await callRetry('POST', '/auth/register/driver', {
    body: {
      name: 'Smoke Driver', email: drvEmail, phone: '9876522' + STAMP.slice(-3), password: PASSWORD, confirmPassword: PASSWORD,
      licenseNumber: `SMOKE${STAMP}`, city: 'Pune',
    },
  });
  ok('driver registers', dreg.status === 201 && !!dreg.body?.data?.token, dreg.body);
  const drvToken = dreg.body?.data?.token;
  const drvUserId = dreg.body?.data?.user?.userId;
  if (drvUserId) created.users.push(drvUserId);

  const drvRow = await db(() => prisma.driver.findFirst({ where: { userId: drvUserId } }));
  if (drvRow) created.drivers.push(drvRow.id);
  ok('a Driver record is linked to the account', !!drvRow, 'no driver row');
  ok('a new driver starts unverified', drvRow?.verificationStatus === 'PENDING', drvRow?.verificationStatus);

  const dup = await call('POST', '/auth/register/driver', {
    body: {
      name: 'Dup', email: `dup-${STAMP}@${DOMAIN}`, phone: '9876533' + STAMP.slice(-3), password: PASSWORD, confirmPassword: PASSWORD,
      licenseNumber: `SMOKE${STAMP}`,
    },
  });
  ok('a duplicate licence number is refused', dup.status === 409, dup.status);

  // ---------------------------------------------------------------- 2. driver gating
  console.log('\n2. An unverified driver cannot work');
  const earlyOnline = await call('PATCH', '/driver/availability', { token: drvToken, body: { isOnline: true } });
  ok('going online before approval is refused', earlyOnline.status === 403, earlyOnline.status);

  // An isolated administrator, used only by this test.
  const adminEmail = `admin-${STAMP}@${DOMAIN}`;
  const adminHash = await bcrypt.hash(PASSWORD, 10);
  const adminRow = await db(() => prisma.users.create({
    data: {
      userId: crypto.randomUUID(), name: 'Smoke Admin', email: adminEmail,
      password: adminHash, role: 'SUPER_ADMIN', isActive: true, isEmailVerified: true, status: 'Published',
      UserProfile: { create: { name: 'Smoke Admin', userName: `smoke-admin-${STAMP}` } },
    },
  }));
  created.users.push(adminRow.userId);
  const adminLogin = await call('POST', '/auth/login', { body: { email: adminEmail, password: PASSWORD } });
  ok('the test administrator can sign in', adminLogin.status === 200, adminLogin.body);
  const adminToken = adminLogin.body?.data?.token;

  const customerTriesAdmin = await call('GET', '/reports/dashboard', { token: custToken });
  ok('a customer cannot read the admin dashboard', customerTriesAdmin.status === 403, customerTriesAdmin.status);

  const selfApprove = await call('PATCH', `/drivers/${drvRow.id}/verification`, { token: drvToken, body: { verificationStatus: 'APPROVED' } });
  ok('a driver cannot approve themselves', selfApprove.status === 403, selfApprove.status);

  const approve = await call('PATCH', `/drivers/${drvRow.id}/verification`, { token: adminToken, body: { verificationStatus: 'APPROVED' } });
  ok('an administrator approves the driver', approve.status === 200 && approve.body?.data?.verificationStatus === 'APPROVED', approve.body);

  const stillNoCab = await call('PATCH', '/driver/availability', { token: drvToken, body: { isOnline: true } });
  ok('approved but cab-less, the driver may still go online', stillNoCab.status === 200, stillNoCab.body);

  // ---------------------------------------------------------------- 3. fleet
  console.log('\n3. Fleet');
  const types = await callRetry('GET', '/vehicle-types?showAllRecords=true', { token: adminToken });
  const bookable = (types.body?.data?.data ?? types.body?.data ?? []).filter((t) => t.status === 'Published');
  const vehicleTypeId = bookable[0]?.id;
  ok('a cab class exists to book', !!vehicleTypeId, types.body);

  const plate = `MH12SM${STAMP.slice(-4)}`;
  const veh = await call('POST', '/vehicles', {
    token: adminToken,
    body: { registrationNumber: plate, vehicleTypeId, driverId: drvRow.id, seatingCapacity: 4, make: 'Smoke', model: 'Test' },
  });
  ok('a cab is assigned to the driver', veh.status === 201, veh.body);
  if (veh.body?.data?.id) created.vehicles.push(veh.body.data.id);

  // ---------------------------------------------------------------- 4. fare
  console.log('\n4. Fare');
  const PICKUP = { latitude: 18.5204, longitude: 73.8567 };   // Pune
  const DROP = { latitude: 18.5679, longitude: 73.9143 };     // ~7 km away

  const est = await call('POST', '/rides/estimate', {
    token: custToken,
    body: { pickupLatitude: PICKUP.latitude, pickupLongitude: PICKUP.longitude, dropLatitude: DROP.latitude, dropLongitude: DROP.longitude },
  });
  ok('the fare estimate returns priced options', est.status === 200 && est.body?.data?.options?.length > 0, est.body);
  const option = est.body?.data?.options?.find((o) => o.vehicleTypeId === vehicleTypeId);
  ok('the estimate covers a real distance', est.body?.data?.estimatedDistanceKm > 0, est.body?.data?.estimatedDistanceKm);
  ok('the quoted total is positive', option?.totalFare > 0, option);

  const sameSpot = await call('POST', '/rides/estimate', {
    token: custToken,
    body: { pickupLatitude: PICKUP.latitude, pickupLongitude: PICKUP.longitude, dropLatitude: PICKUP.latitude, dropLongitude: PICKUP.longitude },
  });
  ok('a zero-length trip is refused', sameSpot.status === 400, sameSpot.status);

  // ---------------------------------------------------------------- 5. booking
  console.log('\n5. Booking');
  const book = await call('POST', '/rides', {
    token: custToken,
    body: {
      pickupAddress: 'Smoke Test Pickup, Pune', pickupLatitude: PICKUP.latitude, pickupLongitude: PICKUP.longitude,
      dropAddress: 'Smoke Test Drop, Pune', dropLatitude: DROP.latitude, dropLongitude: DROP.longitude,
      vehicleTypeId, passengerCount: 2,
      totalFare: 1, baseFare: 1, distanceFare: 1, // a client trying to name its own price
    },
  });
  ok('the ride is created', book.status === 201, book.body);
  const booking = book.body?.data;
  if (booking?.id) created.bookings.push(booking.id);
  ok('the ride starts unassigned and pending', booking?.status === 'PENDING' && booking?.driverId == null, booking?.status);
  ok('the client-supplied fare is ignored', booking?.totalFare === option?.totalFare, { got: booking?.totalFare, serverQuote: option?.totalFare });
  ok('the booking carries a pricing snapshot', booking?.baseFare > 0 && booking?.perKmRate > 0, booking);

  const second = await call('POST', '/rides', {
    token: custToken,
    body: {
      pickupAddress: 'A', pickupLatitude: PICKUP.latitude, pickupLongitude: PICKUP.longitude,
      dropAddress: 'B', dropLatitude: DROP.latitude, dropLongitude: DROP.longitude, vehicleTypeId,
    },
  });
  ok('a second ride while one is open is refused', second.status === 409, second.status);

  const otherRider = await call('POST', '/auth/register/customer', {
    body: { name: 'Other Rider', email: `other-${STAMP}@${DOMAIN}`, phone: '9876544' + STAMP.slice(-3), password: PASSWORD, confirmPassword: PASSWORD },
  });
  const otherToken = otherRider.body?.data?.token;
  if (otherRider.body?.data?.user?.userId) created.users.push(otherRider.body.data.user.userId);

  const peek = await call('GET', `/rides/${booking.id}`, { token: otherToken });
  ok("another rider cannot read someone else's ride", peek.status === 404, peek.status);

  // ---------------------------------------------------------------- 6. assignment race
  console.log('\n6. Assignment');
  const feed = await call('GET', '/driver/requests', { token: drvToken });
  ok('the request appears in the driver feed', feed.body?.data?.some((r) => r.id === booking.id), feed.body);
  const mine = feed.body?.data?.find((r) => r.id === booking.id);
  ok("the feed withholds the customer's phone number", mine && !('customerPhone' in mine), Object.keys(mine || {}));

  // Two accepts fired together. Exactly one may win.
  const [a, b] = await Promise.all([
    call('POST', `/driver/requests/${booking.id}/accept`, { token: drvToken }),
    call('POST', `/driver/requests/${booking.id}/accept`, { token: drvToken }),
  ]);
  const winners = [a, b].filter((r) => r.status === 200).length;
  const losers = [a, b].filter((r) => r.status === 409).length;
  ok('exactly one of two simultaneous accepts wins', winners === 1 && losers === 1, { a: a.status, b: b.status });

  const afterAccept = await call('GET', '/rides/active', { token: custToken });
  ok('the ride is now ASSIGNED', afterAccept.body?.data?.status === 'ASSIGNED', afterAccept.body?.data?.status);
  ok('the ride carries the driver', afterAccept.body?.data?.driverId === drvRow.id, afterAccept.body?.data?.driverId);

  const avail = await db(() => prisma.driverAvailability.findUnique({ where: { driverId: drvRow.id } }));
  ok('the driver is marked unavailable while engaged', avail?.isAvailable === false, avail);

  // ---------------------------------------------------------------- 7. lifecycle
  console.log('\n7. Ride lifecycle');
  const skip = await call('PATCH', `/driver/rides/${booking.id}/status`, { token: drvToken, body: { status: 'COMPLETED' } });
  ok('ASSIGNED cannot jump straight to COMPLETED', skip.status === 409, skip.status);

  const arrived = await call('PATCH', `/driver/rides/${booking.id}/status`, { token: drvToken, body: { status: 'ARRIVED' } });
  ok('driver marks ARRIVED', arrived.status === 200 && arrived.body?.data?.status === 'ARRIVED', arrived.body);

  const lateCancel = await call('PATCH', `/rides/${booking.id}/cancel`, { token: custToken, body: { cancellationReason: 'changed my mind' } });
  ok('the rider may still cancel before the meter starts', lateCancel.status === 200, lateCancel.status);

  // That cancellation ended the ride, so book a fresh one to finish the lifecycle.
  const book2 = await call('POST', '/rides', {
    token: custToken,
    body: {
      pickupAddress: 'Smoke Pickup 2', pickupLatitude: PICKUP.latitude, pickupLongitude: PICKUP.longitude,
      dropAddress: 'Smoke Drop 2', dropLatitude: DROP.latitude, dropLongitude: DROP.longitude, vehicleTypeId,
    },
  });
  const ride2 = book2.body?.data;
  if (ride2?.id) created.bookings.push(ride2.id);
  ok('a new ride can be booked after cancelling', book2.status === 201, book2.body);

  const freed = await db(() => prisma.driverAvailability.findUnique({ where: { driverId: drvRow.id } }));
  ok('cancelling puts the driver back on the road', freed?.isAvailable === true, freed);

  const accept2 = await call('POST', `/driver/requests/${ride2.id}/accept`, { token: drvToken });
  ok('the driver takes the new ride', accept2.status === 200, accept2.body);
  const arrived2 = await call('PATCH', `/driver/rides/${ride2.id}/status`, { token: drvToken, body: { status: 'ARRIVED' } });
  ok('driver marks ARRIVED on the new ride', arrived2.status === 200, arrived2.body);
  const started = await call('PATCH', `/driver/rides/${ride2.id}/status`, { token: drvToken, body: { status: 'ON_TRIP' } });
  ok('driver starts the trip', started.body?.data?.status === 'ON_TRIP', started.body?.data?.status);

  const tooLate = await call('PATCH', `/rides/${ride2.id}/cancel`, { token: custToken, body: { cancellationReason: 'nope' } });
  ok('a rider cannot cancel a trip under way', tooLate.status === 409, tooLate.status);

  const otherDriverReg = await call('POST', '/auth/register/driver', {
    body: {
      name: 'Other Driver', email: `odrv-${STAMP}@${DOMAIN}`, phone: '9876555' + STAMP.slice(-3), password: PASSWORD, confirmPassword: PASSWORD,
      licenseNumber: `OTHER${STAMP}`,
    },
  });
  const otherDrvToken = otherDriverReg.body?.data?.token;
  if (otherDriverReg.body?.data?.user?.userId) created.users.push(otherDriverReg.body.data.user.userId);
  const otherDrvRow = await db(() => prisma.driver.findFirst({ where: { userId: otherDriverReg.body?.data?.user?.userId } }));
  if (otherDrvRow) created.drivers.push(otherDrvRow.id);

  const hijack = await call('PATCH', `/driver/rides/${ride2.id}/status`, { token: otherDrvToken, body: { status: 'COMPLETED' } });
  ok("a driver cannot touch another driver's ride", hijack.status === 403, hijack.status);

  const done = await call('PATCH', `/driver/rides/${ride2.id}/status`, { token: drvToken, body: { status: 'COMPLETED', actualDistanceKm: 7.4 } });
  ok('driver completes the trip', done.status === 200 && done.body?.data?.status === 'COMPLETED', done.body);
  ok('a completed ride is not automatically paid', done.body?.data?.paymentStatus === 'UNPAID', done.body?.data?.paymentStatus);

  const backOnRoad = await db(() => prisma.driverAvailability.findUnique({ where: { driverId: drvRow.id } }));
  ok('completing frees the driver', backOnRoad?.isAvailable === true, backOnRoad);

  // ---------------------------------------------------------------- 8. payment
  console.log('\n8. Payment');
  const cash = await call('POST', `/driver/rides/${ride2.id}/collect-cash`, { token: drvToken, body: {} });
  ok('the driver records the cash', cash.status === 200 && cash.body?.data?.status === 'PAID', cash.body);
  ok('the amount is the fare, not a figure the driver chose', cash.body?.data?.amount === done.body?.data?.totalFare, {
    recorded: cash.body?.data?.amount, fare: done.body?.data?.totalFare,
  });

  const twice = await call('POST', `/driver/rides/${ride2.id}/collect-cash`, { token: drvToken, body: {} });
  ok('the same cash cannot be banked twice', twice.status === 409, twice.status);

  const otherDriverCash = await call('POST', `/payments/${ride2.id}/confirm-cash`, { token: otherDrvToken, body: {} });
  ok("another driver cannot settle someone else's ride", otherDriverCash.status === 403, otherDriverCash.status);

  // ---------------------------------------------------------------- 9. reviews
  console.log('\n9. Reviews');
  const badRating = await call('POST', '/reviews', { token: custToken, body: { bookingId: ride2.id, rating: 9 } });
  ok('a rating outside 1-5 is refused', badRating.status === 400, badRating.status);

  const strangerReview = await call('POST', '/reviews', { token: otherToken, body: { bookingId: ride2.id, rating: 5 } });
  ok('only the rider who took the trip may rate it', strangerReview.status === 403 || strangerReview.status === 404, strangerReview.status);

  const review = await call('POST', '/reviews', { token: custToken, body: { bookingId: ride2.id, rating: 4, comment: 'Smooth ride.' } });
  ok('the rider rates the ride', review.status === 201, review.body);

  const twiceReview = await call('POST', '/reviews', { token: custToken, body: { bookingId: ride2.id, rating: 1 } });
  ok('a ride can only be rated once', twiceReview.status === 409, twiceReview.status);

  const rated = await db(() => prisma.driver.findUnique({ where: { id: drvRow.id } }));
  ok("the driver's stored average is the real figure", Number(rated?.rating) === 4 && rated?.ratingCount === 1, {
    rating: rated?.rating?.toString(), count: rated?.ratingCount,
  });

  const summary = await call('GET', `/reviews/driver/${drvRow.id}/summary`, { token: adminToken });
  ok('the rating summary agrees', summary.body?.data?.averageRating === 4 && summary.body?.data?.reviewCount === 1, summary.body);

  const unrated = await call('GET', `/reviews/driver/${otherDrvRow.id}/summary`, { token: adminToken });
  ok('an unrated driver has a null average, not zero stars', unrated.body?.data?.averageRating === null, unrated.body);

  // ---------------------------------------------------------------- 10. pricing history
  console.log('\n10. Pricing history and reports');
  const rule = await call('POST', '/fare-rules', {
    token: adminToken,
    body: { name: `Smoke surge ${STAMP}`, vehicleTypeId, baseFare: 999, perKmRate: 99, minimumFare: 1500, isActive: true },
  });
  ok('an administrator adds a fare rule', rule.status === 201, rule.body);

  const after = await call('GET', `/rides/${ride2.id}`, { token: custToken });
  ok('a later price change does not alter a past ride', after.body?.data?.totalFare === done.body?.data?.totalFare, {
    now: after.body?.data?.totalFare, then: done.body?.data?.totalFare,
  });

  const newQuote = await call('POST', '/rides/estimate', {
    token: custToken,
    body: { pickupLatitude: PICKUP.latitude, pickupLongitude: PICKUP.longitude, dropLatitude: DROP.latitude, dropLongitude: DROP.longitude, vehicleTypeId },
  });
  ok('but it does change the next quote', newQuote.body?.data?.options?.[0]?.totalFare > option.totalFare, {
    before: option.totalFare, after: newQuote.body?.data?.options?.[0]?.totalFare,
  });
  if (rule.body?.data?.id) await call('DELETE', `/fare-rules/${rule.body.data.id}`, { token: adminToken });

  const dash = await call('GET', '/reports/dashboard', { token: adminToken });
  ok('the admin dashboard answers', dash.status === 200 && typeof dash.body?.data?.bookings?.today === 'number', dash.body);

  const custDash = await call('GET', '/rides/dashboard', { token: custToken });
  ok('the rider dashboard counts their completed ride', custDash.body?.data?.completedRides >= 1, custDash.body);

  // ---------------------------------------------------------------- 11. change password
  console.log('\n11. Change password');
  const NEW_PASSWORD = 'SmokeTest!2027';

  const wrongCurrent = await call('POST', '/auth/change-password', {
    token: otherToken,
    body: { currentPassword: 'not-my-password', newPassword: NEW_PASSWORD, confirmPassword: NEW_PASSWORD },
  });
  ok('a wrong current password is refused', wrongCurrent.status === 401, wrongCurrent.status);

  const changed = await call('POST', '/auth/change-password', {
    token: otherToken,
    body: { currentPassword: PASSWORD, newPassword: NEW_PASSWORD, confirmPassword: NEW_PASSWORD },
  });
  ok('the password changes with the right current one', changed.status === 200, changed.body);

  const oldLogin = await call('POST', '/auth/login', { body: { email: `other-${STAMP}@${DOMAIN}`, password: PASSWORD } });
  ok('the old password no longer signs in', oldLogin.status === 401, oldLogin.status);

  const newLogin = await call('POST', '/auth/login', { body: { email: `other-${STAMP}@${DOMAIN}`, password: NEW_PASSWORD } });
  ok('the new password does', newLogin.status === 200, newLogin.status);

  // ---------------------------------------------------------------- 12. the garage
  console.log('\n12. Driver garage');
  await call('PATCH', `/drivers/${otherDrvRow.id}/verification`, { token: adminToken, body: { verificationStatus: 'APPROVED' } });

  const plateA = `MH14GA${STAMP.slice(-4)}`;
  const cabA = await call('POST', '/driver/vehicles', {
    token: otherDrvToken,
    body: { registrationNumber: plateA, vehicleTypeId, make: 'Garage', model: 'A', seatingCapacity: 4 },
  });
  ok('a driver registers their own cab', cabA.status === 201, cabA.body);
  if (cabA.body?.data?.id) created.vehicles.push(cabA.body.data.id);
  ok('their first cab becomes the active one', cabA.body?.data?.isActiveForDriver === true, cabA.body?.data);

  const dupPlate = await call('POST', '/driver/vehicles', {
    token: otherDrvToken,
    body: { registrationNumber: plateA, vehicleTypeId },
  });
  ok('a duplicate plate is refused', dupPlate.status === 409, dupPlate.status);

  const plateB = `MH14GB${STAMP.slice(-4)}`;
  const cabB = await call('POST', '/driver/vehicles', {
    token: otherDrvToken,
    body: { registrationNumber: plateB, vehicleTypeId, make: 'Garage', model: 'B' },
  });
  if (cabB.body?.data?.id) created.vehicles.push(cabB.body.data.id);
  ok('a second cab does not steal the active flag', cabB.body?.data?.isActiveForDriver === false, cabB.body?.data);

  const switched = await call('POST', `/driver/vehicles/${cabB.body?.data?.id}/activate`, { token: otherDrvToken });
  ok('the driver switches their active cab', switched.status === 200 && switched.body?.data?.isActiveForDriver === true, switched.body);

  const garage = await call('GET', '/driver/vehicles', { token: otherDrvToken });
  const actives = (garage.body?.data ?? []).filter((v) => v.isActiveForDriver);
  ok('exactly one cab is active after the switch', actives.length === 1 && actives[0]?.id === cabB.body?.data?.id, garage.body?.data);

  const strangerEdit = await call('PATCH', `/driver/vehicles/${cabB.body?.data?.id}`, { token: drvToken, body: { color: 'Red' } });
  ok("a driver cannot edit another driver's cab", strangerEdit.status === 404, strangerEdit.status);

  const removedA = await call('DELETE', `/driver/vehicles/${cabA.body?.data?.id}`, { token: otherDrvToken });
  ok('an unused cab can be removed', removedA.status === 200, removedA.body);

  // ---------------------------------------------------------------- 13. request expiry
  console.log('\n13. Stale requests expire');
  const rider2Token = newLogin.body?.data?.token;
  const staleBook = await call('POST', '/rides', {
    token: rider2Token,
    body: {
      pickupAddress: 'Stale Pickup', pickupLatitude: PICKUP.latitude, pickupLongitude: PICKUP.longitude,
      dropAddress: 'Stale Drop', dropLatitude: DROP.latitude, dropLongitude: DROP.longitude, vehicleTypeId,
    },
  });
  ok('a second rider books a ride', staleBook.status === 201, staleBook.body);
  const staleId = staleBook.body?.data?.id;
  if (staleId) created.bookings.push(staleId);

  // Twenty minutes pass. The test cannot wait, so the clock moves instead of the test.
  const past = new Date(Date.now() - 20 * 60_000);
  await db(() => prisma.booking.update({ where: { id: staleId }, data: { createdAt: past, pickupAt: past } }));

  const sweptFeed = await call('GET', '/driver/requests', { token: otherDrvToken });
  ok('the stale request has left the driver feed', !(sweptFeed.body?.data ?? []).some((r) => r.id === staleId), sweptFeed.body?.data);

  const sweptRow = await db(() => prisma.booking.findUnique({ where: { id: staleId }, select: { status: true, cancellationReason: true } }));
  ok('it was cancelled, with the reason recorded', sweptRow?.status === 'CANCELLED' && /No driver accepted/.test(sweptRow?.cancellationReason ?? ''), sweptRow);

  const lateAccept = await call('POST', `/driver/requests/${staleId}/accept`, { token: otherDrvToken });
  ok('accepting it anyway is refused', lateAccept.status === 409 || lateAccept.status === 404, lateAccept.status);

  const freedRider = await call('POST', '/rides', {
    token: rider2Token,
    body: {
      pickupAddress: 'Fresh Pickup', pickupLatitude: PICKUP.latitude, pickupLongitude: PICKUP.longitude,
      dropAddress: 'Fresh Drop', dropLatitude: DROP.latitude, dropLongitude: DROP.longitude, vehicleTypeId,
    },
  });
  ok('the rider is free to book again', freedRider.status === 201, freedRider.body);
  if (freedRider.body?.data?.id) created.bookings.push(freedRider.body.data.id);

  // ---------------------------------------------------------------- cleanup
  console.log('\nCleaning up test data');

  // Swept by the test's own email domain rather than only by the ids collected this run,
  // so rows left behind by an earlier crashed run go too. Nothing outside @taxi-smoke.test
  // is touched.
  const smokeUsers = await db(() => prisma.users.findMany({ where: { email: { endsWith: `@${DOMAIN}` } }, select: { id: true, userId: true } }));
  const smokeUserIds = smokeUsers.map((u) => u.userId);
  const smokeRowIds = smokeUsers.map((u) => u.id);
  const smokeDrivers = await db(() => prisma.driver.findMany({ where: { userId: { in: smokeUserIds } }, select: { id: true } }));
  const smokeDriverIds = [...new Set([...created.drivers, ...smokeDrivers.map((d) => d.id)])];
  const smokeBookings = await db(() =>
    prisma.booking.findMany({ where: { OR: [{ customerId: { in: smokeUserIds } }, { driverId: { in: smokeDriverIds } }] }, select: { id: true } })
  );
  const smokeBookingIds = [...new Set([...created.bookings, ...smokeBookings.map((b) => b.id)])];

  await db(() => prisma.review.deleteMany({ where: { bookingId: { in: smokeBookingIds } } }));
  await db(() => prisma.payment.deleteMany({ where: { bookingId: { in: smokeBookingIds } } }));
  await db(() => prisma.bookingRejection.deleteMany({ where: { bookingId: { in: smokeBookingIds } } }));
  await db(() => prisma.bookingStatusHistory.deleteMany({ where: { bookingId: { in: smokeBookingIds } } }));
  await db(() => prisma.bookingPassenger.deleteMany({ where: { bookingId: { in: smokeBookingIds } } }));
  await db(() => prisma.booking.deleteMany({ where: { id: { in: smokeBookingIds } } }));
  await db(() => prisma.vehicle.deleteMany({ where: { OR: [{ id: { in: created.vehicles } }, { driverId: { in: smokeDriverIds } }] } }));
  await db(() => prisma.driverAvailability.deleteMany({ where: { driverId: { in: smokeDriverIds } } }));
  await db(() => prisma.driver.deleteMany({ where: { id: { in: smokeDriverIds } } }));
  await db(() => prisma.notification.deleteMany({ where: { recipientId: { in: smokeUserIds } } }));
  await db(() => prisma.userSession.deleteMany({ where: { userId: { in: smokeUserIds } } }));
  await db(() => prisma.userProfile.deleteMany({ where: { userId: { in: smokeRowIds } } }));
  await db(() => prisma.users.deleteMany({ where: { email: { endsWith: `@${DOMAIN}` } } }));

  const leftover = await db(() => prisma.users.count({ where: { email: { endsWith: `@${DOMAIN}` } } }));
  ok('every test account is gone', leftover === 0, leftover);

  console.log(`\n${pass} passed, ${fail} failed\n`);
  await prisma.$disconnect();
  process.exit(fail === 0 ? 0 : 1);
}

main().catch(async (e) => {
  console.error('\nSMOKE TEST CRASHED:', e);
  await prisma.$disconnect();
  process.exit(2);
});
