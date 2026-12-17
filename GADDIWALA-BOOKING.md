# JahG Taxi Booking — Advance Booking System

**Synopsis of the change.** Written before implementation; kept as the reference for what was
built and why.

---

## 1. What exists today

The repo is `CMS`, an npm-workspaces monorepo:

| Workspace | What it is |
|---|---|
| `apps/api` | Express 5 + Prisma/PostgreSQL, InversifyJS DI, layered `routes → controllers → UnitOfService → services → UnitOfWork → repositories → Prisma` |
| `apps/web` | Next.js 14 App Router, NextAuth, Redux + React Query, shadcn/ui. Public site + `/admin` back-office |
| `packages/types` | `@cms/types` — every DTO, model, filter param, enum and Zod validator shared by both apps |

The Prisma schema holds a content-management domain: `users`, `UserProfile`, `UserSession`,
`category`, `Post`, `CmsPage`, `Menu`/`MenuItem`, `ContactMessage`, `Subscriber`,
`Notification`.

Nothing in it models a taxi, a driver or a trip. The booking domain is net-new.

## 2. What is being added

Five new Prisma models and ten new enums, then the full module stack for each — the same
lockstep the `Post` module already demonstrates (repository + interface, service +
interface, controller, routes, IoC symbols and bindings, `UnitOfWork`/`UnitOfService`
entries, shared types, web service + hook + admin UI).

### 2.1 `VehicleType` — the cab class and its price card

Sedan, SUV, Hatchback, Tempo Traveller. This is where fares live, so a price change is one
row rather than an edit to every booking.

`name`, `slug`, `description`, `imageUrl`, `passengerCapacity`, `luggageCapacity`,
`baseFare`, `baseKm`, `perKmRate`, `perMinuteRate`, `minimumFare`, `waitingChargePerHour`,
`nightSurchargePercent`, `cancellationFee`, `status`, `displayOrder`, audit + soft delete.

### 2.2 `Driver` — who drives

`name`, `phone` (unique), `email`, `licenseNumber` (unique), `licenseExpiry`, `photoUrl`,
`address`/`city`/`state`/`pincode`, `dateOfBirth`, `joinedAt`, `status`
(`AVAILABLE | ON_TRIP | OFF_DUTY | ON_LEAVE | SUSPENDED`), `rating`, `totalTrips`,
`notes`, audit + soft delete.

### 2.3 `Vehicle` — the physical cab

`registrationNumber` (unique), `vehicleTypeId`, `driverId` (the usual driver, nullable),
`make`, `model`, `manufactureYear`, `color`, `seatingCapacity`, `fuelType`,
`insuranceExpiry`, `fitnessExpiry`, `permitExpiry`, `pucExpiry`, `odometerKm`,
`status` (`ACTIVE | MAINTENANCE | INACTIVE | RETIRED`), `notes`, audit + soft delete.

The expiry dates are on the model deliberately: an advance booking can be made for a date
on which the assigned cab's permit has already lapsed, and that is worth being able to
query for.

### 2.4 `Booking` — the heart of it

An **advance** booking: it is created for a `pickupAt` in the future, and moves through a
lifecycle until the trip is done.

- **Identity** — `bookingNumber`, unique and human-readable (`JAHG-20261207-0001`), because
  a phone caller quotes a number, not a row id.
- **Trip** — `tripType` (`ONE_WAY | ROUND_TRIP | HOURLY | AIRPORT_PICKUP | AIRPORT_DROP |
  OUTSTATION`), `status` (`PENDING | CONFIRMED | ASSIGNED | ON_TRIP | COMPLETED | CANCELLED
  | NO_SHOW`), `source` (`ADMIN | WEBSITE | PHONE | WALK_IN`).
- **Customer** — `customerName`, `customerPhone`, `customerEmail`, `customerId` (optional
  FK to `users`, for the day a signed-in customer books for themselves).
- **Route** — `pickupAddress`, `pickupLandmark`, `pickupLatitude`, `pickupLongitude`,
  `dropAddress`, `dropLandmark`, `dropLatitude`, `dropLongitude`. Latitude/longitude are
  filled by the place picker.
- **Timing** — `pickupAt`, `returnAt` (round trip), `durationHours` (hourly rental),
  `estimatedDurationMinutes`, plus the lifecycle stamps `assignedAt`, `startedAt`,
  `completedAt`, `cancelledAt`.
- **Load** — `passengerCount`, `luggageCount`, `flightNumber` (airport runs).
- **Allocation** — `vehicleTypeId` (what was booked, required), `vehicleId` and `driverId`
  (who actually takes it, filled on assignment).
- **Money** — `estimatedDistanceKm`, `actualDistanceKm`, then the breakdown: `baseFare`,
  `distanceFare`, `waitingCharge`, `nightSurcharge`, `tollCharge`, `parkingCharge`,
  `extraCharge`, `discountAmount`, `taxAmount`, `totalFare`, `advancePaid`, `balanceDue`,
  with `paymentMode` and `paymentStatus`.
- **Notes** — `specialInstructions` (shown to the driver) and `internalNotes` (never is).
- **Cancellation** — `cancelledAt`, `cancellationReason`, `cancelledById`.
- **Audit** — `createdById`, `updatedById`, `deletedById`, `createdAt`, `updatedAt`,
  `deletedAt`. Soft-deleted like `Post`, so a mistakenly removed booking is recoverable.

Money columns are `Decimal(10, 2)`, not `Float`: a fare is currency and must not drift.

### 2.5 `BookingStatusHistory` — the audit trail

One row per status change: `bookingId`, `fromStatus`, `toStatus`, `note`, `changedById`,
`changedAt`. An advance booking can sit for weeks and be touched by several people; "who
cancelled this and when" has to be answerable.

### 2.6 New enums

`TripType`, `BookingStatus`, `BookingSource`, `PaymentMode`, `PaymentStatus`,
`DriverStatus`, `VehicleStatus`, `FuelType` — each as the project's standard pair in
`packages/types`: a string-union type (what DTO fields are typed as, so a Prisma enum value
assigns straight in) plus a matching runtime enum (what components compare against).

`NotificationType` gains `BOOKING_CREATED`, `BOOKING_ASSIGNED`, `BOOKING_CANCELLED` and
`BOOKING_COMPLETED`.

## 3. Business rules enforced in the service layer

1. **`bookingNumber` is generated, never supplied.** `JAHG-<yyyymmdd>-<4-digit sequence>`,
   allocated inside the create transaction against that day's count.
2. **`pickupAt` must be in the future on create.** It is an *advance* booking system; a
   past pickup is a data-entry slip, caught by the validator.
3. **`returnAt` must be after `pickupAt`**, and is required when `tripType` is
   `ROUND_TRIP`.
4. **The fare is quoted by the server.** The vehicle type's price card plus the estimated
   distance produces `baseFare` / `distanceFare` / `totalFare`; the admin may override any
   line, but an untouched booking never carries a client-invented total.
5. **`balanceDue = totalFare − advancePaid`,** always recomputed, never trusted from the
   request.
6. **Status moves are validated.** `PENDING → CONFIRMED → ASSIGNED → ON_TRIP → COMPLETED`,
   with `CANCELLED`/`NO_SHOW` reachable from any non-terminal state and nothing at all
   reachable out of `COMPLETED`. Every accepted move writes a `BookingStatusHistory` row.
7. **Assigning a cab requires a driver and a vehicle,** and moves the booking to `ASSIGNED`
   with `assignedAt` stamped.
8. **Double-booking is refused.** A driver or vehicle already committed to an overlapping
   window (pickup ± the estimated duration) cannot be assigned to a second booking.
9. **A vehicle must be `ACTIVE` and a driver must not be `SUSPENDED`** to be assignable.
10. **Deleting a vehicle type still in use by a booking is refused** — the soft delete is an
    UPDATE, so `onDelete: Restrict` never fires and the check has to be explicit, exactly as
    `CategoryService.delete` already does for categories.

## 4. Roles

Booking, driver, vehicle and vehicle-type writes are gated to **admin only**
(`authorization([Role.SUPER_ADMIN, Role.ADMIN])`), and the sidebar entries carry the same
two roles. `EDITOR` gets nothing in the booking module; `USER` is the customer role and has
no back-office access at all.

> **One open decision, flagged rather than taken.** The ask was "only admin and user role".
> The `Role` enum still physically carries `SUPER_ADMIN`, `ADMIN`, `EDITOR`, `USER`, and I
> have left it that way in this pass. Trimming it to two members is a ~100-reference sweep
> across 30+ files (every CMS route's role array, `userSchema`, the sidebar, `middleware.ts`,
> the user-management screens, the seed) and it also forces a decision on whether the
> inherited CMS modules — posts, categories, blog, menus — stay in a taxi app at all. Both
> are yours to call, and neither blocks the booking module: the booking endpoints are
> admin-only today regardless of how many members the enum has. Say the word and the trim is
> a clean follow-up commit.

## 5. Map, geocoding and routing

The map is **Leaflet** (`apps/web/src/components/taxi/booking-map.tsx`). Leaflet only draws,
so the two jobs it does not do are served by the OpenStreetMap stack behind one server-side
module, `apps/web/src/lib/geo.ts`:

- **Nominatim** — address autocomplete. Every suggestion comes back with its coordinates,
  so choosing one pins the point outright; there is no second "resolve this place" call.
- **OSRM** — road distance, driving time and the driven path.

None of it needs an API key, so there is no secret to protect here. The lookups are still
proxied through route handlers under `src/app/api/geo/*` that check `getServerSession`
first, for two reasons that outlive keys: Nominatim's usage policy is enforced per client
and is only honourable from one place (see the request gate and cache in `geo.ts`), and the
proxy keeps the provider swappable without touching a component.

Config, all optional — the defaults are the public instances:

- `NEXT_PUBLIC_MAP_TILE_URL` / `NEXT_PUBLIC_MAP_TILE_ATTRIBUTION` — the Leaflet tile source,
  read through `apps/web/src/config/index.ts`. Browser-side by nature. Attribution is a
  licence condition of OSM tiles, not decoration.
- `NOMINATIM_BASE_URL`, `OSRM_BASE_URL`, `GEOCODER_USER_AGENT`, `GEOCODER_COUNTRY_CODES` —
  server-side only, read by `geo.ts`.

> The public Nominatim and OSRM instances are rate-limited, unmetered and carry no SLA.
> They are a starting point, not a production plan: point the two base URLs at your own or
> a paid instance before real traffic.

The pickup/drop fields use place autocomplete to fill address + lat/long, and the
distance lookup seeds `estimatedDistanceKm` and `estimatedDurationMinutes`, which in turn
drive the quoted fare.

## 6. Admin screens

| Route | Screen |
|---|---|
| `/admin/bookings` | List: search, status filter, trip-type filter, date range, sort, pagination |
| `/admin/bookings/[id]` | Full editor — `0` creates, any id edits. Trip / Customer / Fare / Assignment tabs |
| `/admin/drivers` | List + add/edit dialog |
| `/admin/vehicles` | List + add/edit dialog |
| `/admin/vehicle-types` | List + add/edit dialog (the price card) |

Each follows the existing feature layout exactly:
`components/features/<thing>/{index.tsx, columns.tsx, filter.tsx, listing-wrapper.tsx}` plus
an `editor/` or `add-edit/` folder, reusing `ListPageHeader`, `ListToolbar`,
`CustomDataTable`, `ListPagination`, `ConfirmBox`, `StatusBadge` and the shadcn `Form`
stack with `zodResolver` over the shared validator.

The sidebar gains an **Operations** group (Bookings, Drivers, Vehicles, Vehicle Types) via
`src/data/sidebarMenu.tsx` — not by editing the sidebar component.

## 7. File-by-file plan

**`packages/types/src`** — `enum/booking.enum.ts`, `enum/driver.enum.ts`,
`enum/vehicle.enum.ts`; `dto/` + `model/` + `params/` + `validator/` for booking, driver,
vehicle, vehicle-type; all re-exported from `index.ts`. Rebuilt with `npm run build:types`,
since the apps read `packages/types/dist`.

**`apps/api/src`** — four repositories + interfaces, four services + interfaces, four
controllers, four route files mounted in `index.routes.ts`, new symbols in `ioc.types.ts`,
new bindings in `ioc.config.ts`, new members on `UnitOfWork`/`IUnitOfWork` and
`UnitOfService`/`IUnitOfService`, booking notices on `NotificationService`.

**`apps/web/src`** — four services + interfaces, four React Query hook files, `config/types.ts`
symbols, `config/ioc.ts` bindings, `UnitOfService` members, five admin routes, the feature
component folders, the sidebar entries, and the map config + `/api/geo/*` route handlers.

**Database** — one migration, `add_taxi_booking`, against the Neon database. Additive only:
no existing table is altered beyond `NotificationType` gaining four members, so the CMS
tables and any data in them are untouched.

## 8. Out of scope for this pass

Named so they are decisions rather than oversights: a public customer-facing booking form
(the ask was admin-only for now), online payment capture, driver mobile app or live GPS
tracking, SMS/WhatsApp dispatch, recurring/corporate contracts, and a separate
`BookingPayment` ledger — the fare breakdown lives on `Booking` itself until part-payments
need their own rows.
