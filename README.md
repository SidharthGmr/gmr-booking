# SwiftCab — Taxi Booking Management System

An online taxi reservation and ride-management platform for **customers**, **drivers** and **administrators**, built from the project synopsis in [`docs/Taxi_revised.docx`](docs/Taxi_revised.docx).

| Layer | Stack |
|---|---|
| Monorepo | npm workspaces |
| Shared contracts | `@taxi/shared` — models, DTOs, params, enums, constants, fare/Haversine helpers |
| API | Node.js · TypeScript · Express · Prisma · PostgreSQL · JWT · InversifyJS (DI) · Zod · Swagger |
| Web | React 19 · Next.js (App Router) · TypeScript · TanStack Query · InversifyJS (DI) · Tailwind CSS · Leaflet (OpenStreetMap) |

```
taxi-booking-management-system/
├── packages/shared/          # one source of truth for types used by API and web
│   └── src/{enums,constants,utils}.ts, models/, dtos/, params/, api/
├── apps/api/
│   ├── prisma/               # schema.prisma + seed.ts
│   └── src/
│       ├── config/           # env (validated), swagger
│       ├── container/        # types.ts (DI symbols) + inversify.config.ts (bindings)
│       ├── controllers/      # thin HTTP adapters
│       ├── services/         # business rules
│       ├── repositories/     # Prisma data access
│       ├── interfaces/       # repository + service contracts, common types
│       ├── middlewares/      # auth (JWT + RBAC), validate (zod), error, rate-limit
│       ├── routes/           # route modules with OpenAPI annotations
│       ├── schemas/          # zod request schemas, compile-time bound to shared DTOs
│       ├── mappers/          # Prisma entity → shared model (no password leaks, Decimal → number)
│       ├── database/         # prisma client, includes, transaction manager
│       └── utils/
└── apps/web/
    └── src/
        ├── services/         # typed API clients (one per resource)
        ├── hooks/            # React Query hooks per service + query-key factory
        ├── context/          # AuthProvider
        ├── components/       # ui kit, layout, booking widgets, common
        ├── pages/            # public · customer · driver · admin · shared
        └── content/copy.ts   # product copy in one place
```

## How to run this project

### Prerequisites

| Tool | Version | Check with |
|---|---|---|
| Node.js | 20 or newer (tested on 22) | `node -v` |
| npm | 10 or newer | `npm -v` |
| PostgreSQL | 14 or newer (tested on 17), **or** Docker Desktop | `psql --version` |

Run every command below from the **project root** (`taxi-booking-management-system/`) unless a step says otherwise.

### Step 1 — Install dependencies

```bash
npm install
```

This installs packages for all three workspaces (`packages/shared`, `apps/api`, `apps/web`) and builds `@taxi/shared` automatically.

### Step 2 — Create the database

The API expects a PostgreSQL database called **`taxi-db`** that the login **`user`** / **`password`** can use. Pick **one** option.

**Option A: an installed PostgreSQL (e.g. PostgreSQL 17 on Windows)**

Save this as `create-taxi-db.sql`:

```sql
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'user') THEN
    CREATE ROLE "user" WITH LOGIN PASSWORD 'password' CREATEDB;  -- CREATEDB is needed by prisma migrate dev
  END IF;
END $$;
SELECT 'CREATE DATABASE "taxi-db" OWNER "user"'
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = 'taxi-db') \gexec
```

Run it as the `postgres` superuser. You'll be asked for the password you chose when installing PostgreSQL:

```bash
# Windows (PowerShell)
& "C:\Program Files\PostgreSQL\17\bin\psql.exe" -h localhost -U postgres -d postgres -f create-taxi-db.sql

# macOS / Linux
psql -h localhost -U postgres -d postgres -f create-taxi-db.sql
```

> Use a file (`-f`) rather than `-c "..."` on Windows PowerShell. PowerShell strips the double quotes around `"user"` and `"taxi-db"`, and both names need them in SQL.

**Option B: Docker (no local install needed)**

Start Docker Desktop, then run:

```bash
docker compose up -d
```

This starts `postgres:16` with the same `user` / `password` / `taxi-db`. If something else is already using port 5432, change the left-hand port in `docker-compose.yml` (e.g. `"5433:5432"`) and use that port in `DATABASE_URL` in Step 3.

### Step 3 — Configure environment variables

```bash
cp apps/api/.env.example apps/api/.env    # skip if apps/api/.env already exists
cp apps/web/.env.example apps/web/.env    # skip if apps/web/.env already exists
```

Then open **`apps/api/.env`** and check:

| Variable | Value |
|---|---|
| `DATABASE_URL` | `postgresql://user:password@localhost:5432/taxi-db?schema=public`. It must start with `postgresql://`; the `postgresql+psycopg://` form is for Python/SQLAlchemy and Prisma rejects it. |
| `JWT_SECRET` | any random string of 32+ characters (`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`) |
| `CORS_ORIGIN` | `http://localhost:3000`, the web app’s address |

`apps/web/.env` works as is. Change `NEXT_PUBLIC_API_URL` only if the API runs somewhere other than `http://localhost:5000/api/v1`.

### Step 4 — Create the tables and demo data

```bash
npm run db:migrate          # applies prisma/migrations (creates all tables)
npm run db:seed             # adds demo accounts, a vehicle and the default fare rule
```

### Step 5 — Start the app

```bash
npm run dev
```

This starts three processes in one terminal: the shared package in watch mode, the API, and the web app. Wait for:

```
✅ Connected to PostgreSQL
🚕 SwiftCab API running on http://localhost:5000/api/v1
▲ Next.js — Local: http://localhost:3000
```

| What | URL |
|---|---|
| **Web app** | http://localhost:3000 |
| API | http://localhost:5000/api/v1 |
| **Swagger docs** | http://localhost:5000/api/docs (raw spec: `/api/docs.json`) |
| Health check | http://localhost:5000/health |

Press `Ctrl + C` to stop everything.

**Prefer two terminals?**

```bash
npm run dev:api     # terminal 1: API on :5000
npm run dev:web     # terminal 2: web app on :3000
```

### Step 6 — Sign in

Open http://localhost:3000, click **Sign in**, and use a demo account (see below), or register a new customer or driver.

### Production build (optional)

```bash
npm run build                        # shared → API (dist/) → web (apps/web/.next/)
npm run db:deploy                    # apply migrations on the target database
npm start -w @taxi/api               # runs apps/api/dist/server.js
npm run start -w @taxi/web                    # Next.js production server on :3000
```

### Troubleshooting

| Problem | Fix |
|---|---|
| `P1000: Authentication failed … credentials for 'user'` | The `user` login doesn't exist or has another password. Redo Step 2, or put your own credentials in `DATABASE_URL`. |
| `P1001: Can't reach database server` | PostgreSQL isn't running. On Windows, start the service `postgresql-x64-17` (Services app), or run `docker compose up -d`. |
| `DATABASE_URL must use the postgresql:// scheme` | Remove `+psycopg` from the URL. |
| `Port 3000 is in use` | Another process is using it. Stop that process, or change the `-p` port in `apps/web/package.json` (dev/start scripts) **and** `CORS_ORIGIN` in `apps/api/.env` to the new port. |
| Browser shows CORS / "Cannot reach the server" errors | Make sure the API is running and `CORS_ORIGIN` exactly matches the web app's URL. Restart the API after editing `.env`. |
| `Cannot find module '@taxi/shared'` | Run `npm run build:shared` (or `npm install` again). |
| "Ride pricing is not configured yet" when booking | No active fare rule. Run `npm run db:seed`, or create one under **Admin → Fare rules**. |
| Want a clean database | `cd apps/api && npx prisma migrate reset` (drops all data, re-applies migrations and re-runs the seed). |

### Demo accounts (after seeding)

| Role | Email | Password |
|---|---|---|
| Admin | admin@swiftcab.dev | Admin@123 |
| Customer | customer@swiftcab.dev | Customer@123 |
| Driver (verified, has a vehicle) | driver@swiftcab.dev | Driver@123 |

The sign-in page has one-click buttons that fill these in.

## Try the full ride lifecycle

1. Sign in as the **driver** in one browser and **Go online**.
2. Sign in as the **customer** in another browser (or private window), pick pickup and drop-off by search or by clicking the map, review the fare and **Request ride**.
3. The driver sees the request appear instantly (pushed over Socket.IO) and is nudged with a toast. **Accept** it. The first driver to accept wins; this is enforced atomically in the database.
4. Driver: **Arrived → Start trip → Complete trip**. Each step reaches the rider's screen immediately, and the rider follows the car on the map while the driver's browser shares its position. A cash payment is created on completion. Mark it **Cash collected**.
5. Customer: rate the driver from 1 to 5 stars with optional feedback. The driver's average rating is recalculated.
6. **Admin**: see it all on the dashboard, verify drivers, manage fares, bookings, payments and reviews.

## Key design decisions

- **Shared contracts.** Every request/response type lives in `@taxi/shared`. API zod schemas use `satisfies SchemaFor<Dto>`, so if a DTO changes, the schema stops compiling.
- **Layering.** route → middleware → controller → service → repository → Prisma. Each service and repository has an interface, and all of them are bound in `container/inversify.config.ts` against symbols in `container/types.ts`.
- **Booking lifecycle.** `REQUESTED → ACCEPTED → ARRIVED → STARTED → COMPLETED`, or `CANCELLED`. Allowed transitions live in `BOOKING_STATUS_TRANSITIONS` (shared).
- **First-to-accept.** A conditional `updateMany WHERE status='REQUESTED' AND driverId IS NULL` acts as an optimistic lock. A losing driver gets `409`.
- **Fare snapshot.** Distance (Haversine), base fare, per-km rate and the estimate are copied onto each booking, so editing fare rules never changes past rides. Formula: `max(base + km × rate, minimum)`, shared by the API and the UI preview.
- **Stale requests.** A request nobody accepts within 15 minutes is auto-cancelled lazily, with no cron needed.
- **Security.** bcrypt hashing, JWT with issuer check, blocked users lose access immediately (the account is re-checked per request), role-based guards, rate limiting on auth, helmet, CORS allow-list, and a unified error format.
- **Live updates** are pushed over **Socket.IO**, mounted on the API's own HTTP server at `/realtime`. See [Realtime](#realtime-socketio) below.

## Realtime (Socket.IO)

Riders, drivers and admins are told about ride changes as they happen instead of waiting for the next poll.

**How it fits together**

- The gateway (`apps/api/src/realtime/socket-gateway.ts`) shares the API's HTTP server and port, under the path `/realtime`.
- The handshake carries the same JWT as REST (`auth: { token }`) and re-checks the account exactly as `AuthMiddleware` does, so a socket can never outlive or outrank the session that opened it.
- Each socket joins a room for its own user and one for its role. Ride rooms are joined on request, and only after `BookingService.getById` says the user may see that ride — the same check the REST route uses.
- `RealtimeService` is an ordinary injectable, so services emit without knowing sockets exist. Until a socket server is attached at boot, every emit is a no-op (scripts and tests need no special casing).

**What travels over the wire**

| Event | Direction | Who receives it |
|---|---|---|
| `booking:updated` | server → client | The ride's customer, its driver, and admins — each gets a copy mapped for them. Only the rider's copy carries the start code. |
| `booking:requests-changed` | server → client | Drivers. Carries only a booking id and a reason; the queue itself is still fetched over REST, so who may see a ride stays one decision in one place. |
| `driver:location` | server → client | Everyone subscribed to that ride. |
| `booking:join` / `booking:leave` | client → server | Subscribe to one ride's live channel. |
| `driver:location:push` | client → server | The assigned driver only, and only while the ride is `ACCEPTED`, `ARRIVED` or `STARTED`. |

**Live location.** A driver's browser streams its GPS position every 6 seconds while a trip is under way, and the rider sees the car move on the map. Positions are relayed, never stored: the marker appears with the first reading and disappears once the readings stop or go stale (60s). If the driver blocks location access, everything else works exactly as before — there is simply no car on the map.

**If the socket is down.** Nothing breaks. Every live view still polls — slowly (45s) while the socket is healthy, and back to 5s the moment it drops — so the app degrades to exactly the behaviour it had before. A "Reconnecting" pill appears in the header while the connection is down.

**Configuration.** The handshake honours the API's `CORS_ORIGIN` allow-list. The web app derives the socket URL from the origin of `NEXT_PUBLIC_API_URL`; set `NEXT_PUBLIC_SOCKET_URL` only if the socket is served from somewhere else.

> Note: this needs a long-lived Node process. It works with `npm run dev` and `npm start`, but not on a platform that runs the API as serverless functions — there, point `NEXT_PUBLIC_SOCKET_URL` at a persistent host or keep polling.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | shared (watch) + API (tsx watch) + web (Next.js) |
| `npm run build` | builds shared → API → web |
| `npm run typecheck` | type-checks all workspaces |
| `npm run db:migrate` | `prisma migrate dev` |
| `npm run db:seed` | seeds demo users, vehicle and fare rule |
| `npm run db:studio` | Prisma Studio |

## API overview (`/api/v1`)

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `PATCH /auth/change-password`, `POST /auth/logout` |
| Users | `GET/PATCH /users/me`, admin: `GET /users`, `GET /users/:id`, `PATCH /users/:id/status` |
| Drivers | `GET/PATCH /drivers/me`, `PATCH /drivers/me/availability`, `GET /drivers/me/stats`, admin: `GET /drivers`, `GET /drivers/:id`, `PATCH /drivers/:id/verification` |
| Vehicles | driver: `GET /vehicles/mine`, `POST /vehicles`, `PATCH /vehicles/:id/activate`; driver/admin: `PATCH/DELETE /vehicles/:id`; admin: `GET /vehicles` |
| Fares | `GET /fare-rules/active`, `POST /fare-rules/estimate`, admin CRUD + `PATCH /fare-rules/:id/activate` |
| Bookings | customer: `POST /bookings`, `GET /bookings/mine`; driver: `GET /bookings/requests`, `GET /bookings/driver`, `PATCH /bookings/:id/{accept,reject,status}`; shared: `GET /bookings/active`, `GET /bookings/:id`, `PATCH /bookings/:id/cancel`; admin: `GET /bookings` |
| Payments | `GET /payments/mine`, admin `GET /payments`, `PATCH /payments/:id/status` |
| Reviews | customer `POST /reviews`; driver `GET /reviews/mine`, `GET /reviews/mine/summary`; admin `GET /reviews` |
| Dashboard | admin `GET /dashboard/stats?days=7` |

Full request/response schemas are in Swagger.

## Notes

- Place search and reverse geocoding use the public OpenStreetMap Nominatim service (`NEXT_PUBLIC_GEOCODER_URL`), and the map’s road directions use the public OSRM demo server (`NEXT_PUBLIC_ROUTER_URL`). It is rate-limited, so for production point it at your own instance or a commercial geocoder. Booking still works without it, because a map click falls back to coordinates.
- Currency and locale are configurable through `NEXT_PUBLIC_CURRENCY` and `NEXT_PUBLIC_LOCALE` (default INR / en-IN).
