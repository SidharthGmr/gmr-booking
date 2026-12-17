# API scope: how a request becomes a row

How `apps/api` turns an HTTP request into a database write and back into JSON. This is the
pattern already in the codebase — `VehicleType` is the reference implementation (the same
entity `apps/web/UI-DATA-LAYER.md` uses on its side), and every file quoted here is real.
Follow it rather than importing `prisma` into a controller or hand-rolling a response shape.

**The chain, in one line:**

```
route → middleware → controller → unitOfService.X → service → unitOfWork.X → repository → Prisma
```

Seven layers, nine files to touch per entity, plus wiring. Nothing skips a layer: a
controller never touches a repository, a service never touches `req`/`res`, a repository
never throws a domain error.

| Layer | Lives in | Owns |
|---|---|---|
| Types | `packages/types/src` | DTOs, models, filter params, Zod validators |
| Schema | `prisma/schema.prisma` | Tables, columns, relations, indexes |
| Repository interface | `src/repository/interfaces/ix.repository.ts` | The data contract |
| Repository | `src/repository/x.repository.ts` | Prisma queries, where/orderBy, paging, DTO mapping |
| Service interface | `src/services/interfaces/Ix.service.ts` | The business contract |
| Service | `src/services/x.service.ts` | Rules, transactions, exceptions, notifications |
| Controller | `src/controllers/x.controller.ts` | HTTP: parse input, pick status code, envelope |
| Routes | `src/routes/xRoutes.ts` | URLs, middleware order, roles, Swagger docs |
| IoC wiring | `config/ioc.types.ts`, `config/ioc.config.ts`, `UnitOfWork`, `UnitOfService` | Resolvable objects |

---

## 0. Types come first, and they live in `@cms/types`

Identical rule to the web side: the API has no `dtos/`, `models/`, `params/` or `enums/`
folders. For one entity you normally add four files under `packages/types/src` and export
them from `index.ts` (exports are hand-picked):

```
dto/widget.dto.ts          WidgetDto, WidgetListItemDto   — what endpoints return
model/widget.model.ts      CreateWidgetModel, UpdateWidgetModel — what endpoints accept
params/widget.params.ts    WidgetFilterParams extends PageFilterParams
validator/widget.validator.ts  widgetFields (flat, for the web form)
                               WidgetValidator        = z.object({ body: widgetShape })
                               UpdateWidgetValidator  = z.object({ body: widgetShape.partial() })
```

Rules that bite:

- **Run `npm run build:types` after editing anything under `packages/types/src`** — the
  API imports the compiled CommonJS in `dist/`, and the Zod validators *execute at runtime
  on the API*, which is why `@cms/types` is a `dependency`, not a devDependency.
- **Never import `@cms/types` from inside the package itself** — relative paths only.
- Response DTOs type timestamps as `Date | string` (the API builds them from Prisma
  `Date`s; the browser gets ISO strings).
- Two DTOs per entity is the norm: a **full `WidgetDto`** for detail/create/update
  responses and a **lean `WidgetListItemDto`** for lists (fewer columns, often a `_count`
  rolled in — see `VehicleTypeListItemDto.vehicleCount`).
- The route validator is the field shape **wrapped in `{ body: ... }`**, because the
  `validate` middleware parses `{ body, query, params }` as one object. The unwrapped
  shape (`widgetFields`) is what the web form uses — same object, so API and form cannot
  drift.

### Paging params are `page` / `recordPerPage` / `showAllRecords`

`packages/types/src/params/page.params.ts` is the base every filter extends:

```ts
export interface PageFilterParams {
  search?: string;
  startDate?: Date | string | null;
  endDate?: Date | string | null;
  page?: number;             // 1-based
  recordPerPage?: number;    // default 10 in the repository
  showAllRecords?: boolean;  // true = no skip/take at all (for dropdowns)
  sortBy?: string | null;
  sortDirection?: string | null;   // 'asc' | 'desc', case-insensitive
}

export interface WidgetFilterParams extends PageFilterParams {
  status?: Status | null;
  includeDeleted?: boolean;
}
```

---

## 1. The Prisma schema

One file: `prisma/schema.prisma`. After any change, from `apps/api`:

```bash
npx prisma migrate dev --name add_widget   # creates + applies the migration
npx prisma generate                        # refresh @prisma/client types
```

Conventions the existing models follow:

- `id Int @id @default(autoincrement())` (users are the exception: a `userId String @unique` UUID).
- Audit columns on every ownable table: `createdById`, `updatedById?`, timestamps
  `createdAt @default(now())`, `updatedAt @updatedAt`.
- **Soft delete** where history matters: `deletedAt DateTime?`, `deletedById String?`.
  Because a soft delete is an UPDATE, `onDelete: Restrict` never fires — "still in use"
  checks must be explicit in the service (see §4).
- **Money and coordinates are `Decimal`**, never `Float` — `Decimal(10,2)` for rupees,
  `Decimal(10,7)` for lat/lng. Floating-point storage for monetary amounts is forbidden.
- **Single site, no tenancy.** No `storeCode`/tenant column anywhere; do not add one.

## 2. The repository

`src/repository/widget.repository.ts` — the only layer that imports `prisma`. Copy
`vehicle-type.repository.ts`; it demonstrates every convention:

```ts
// Sorting is client-driven, so only real columns are honoured — anything else falls
// back to the default instead of failing the query.
const SORTABLE_COLUMNS = new Set(['name', 'status', 'createdAt', 'updatedAt', 'id']);

const listSelect = { id: true, name: true, status: true, /* lean */ _count: { select: { vehicles: true } } } satisfies Prisma.WidgetSelect;
export const widgetSelect = { id: true, name: true, /* every DTO column */ } satisfies Prisma.WidgetSelect;

type WidgetRow = Prisma.WidgetGetPayload<{ select: typeof widgetSelect }>;

/** Decimal columns become plain numbers here, once, so nothing downstream has to. */
export const toWidgetDto = (row: WidgetRow): WidgetDto => ({
  ...row,
  baseFare: toNumber(row.baseFare),
});
```

The shape of every repository, piece by piece:

- **`select` constants with `satisfies Prisma.XSelect`** — never `include`, never a bare
  `findMany()` that returns whole rows. The select *is* the DTO contract, and `satisfies`
  keeps it type-checked. Export the detail select + mapper when a service writes inside a
  transaction and needs to map the result itself (`VehicleTypeService.create` does this).
- **Row types from `Prisma.XGetPayload<{ select: typeof xSelect }>`** — the mapper's input
  type is derived, not hand-written.
- **One `toXDto` mapper per select**, converting every `Decimal` with `toNumber` /
  `toNullableNumber` (`src/utils/decimal.util.ts`). Decimals must not leak: through JSON
  they become strings and break arithmetic in the browser.

### `buildWhere` — the filter contract

```ts
private buildWhere(filters?: WidgetFilterParams): Prisma.WidgetWhereInput {
  const where: Prisma.WidgetWhereInput = {};
  if (filters?.includeDeleted !== true) where.deletedAt = null;   // soft-delete default
  if (!filters) return where;

  if (filters.status) where.status = filters.status as Status;
  if (filters.search) {
    const match = { contains: filters.search, mode: 'insensitive' as const };
    where.OR = [{ name: match }, { slug: match }];
  }
  if (filters.startDate != null || filters.endDate != null) {
    where.createdAt = {
      ...(filters.startDate != null && { gte: new Date(filters.startDate) }),
      ...(filters.endDate != null && { lte: new Date(filters.endDate) }),
    };
  }
  return where;
}
```

### `buildOrderBy` — allowlisted sorting

```ts
private buildOrderBy(filters?: WidgetFilterParams): Prisma.WidgetOrderByWithRelationInput[] {
  const sortBy = filters?.sortBy ?? '';
  if (!SORTABLE_COLUMNS.has(sortBy)) return [{ displayOrder: 'asc' }, { name: 'asc' }];  // the entity's natural order
  const direction: Prisma.SortOrder = filters?.sortDirection?.toLowerCase() === 'asc' ? 'asc' : 'desc';
  return [{ [sortBy]: direction }, { id: 'desc' }];   // id breaks ties so paging is stable
}
```

Never interpolate `sortBy` without the allowlist — a client-supplied column name must be
able to do nothing worse than fall back to the default.

### `findAll` — the pagination contract

```ts
async findAll(filters?: WidgetFilterParams): Promise<ListResponseDto<WidgetListItemDto>> {
  const where = this.buildWhere(filters);
  const page = filters?.page && filters.page > 0 ? filters.page : 1;
  const limit = filters?.recordPerPage && filters.recordPerPage > 0 ? filters.recordPerPage : 10;
  const showAll = filters?.showAllRecords === true;

  const [rows, totalRecord] = await Promise.all([
    prisma.widget.findMany({
      where,
      orderBy: this.buildOrderBy(filters),
      ...(showAll ? {} : { skip: (page - 1) * limit, take: limit }),
      select: listSelect,
    }),
    prisma.widget.count({ where }),
  ]);

  return { totalRecord, data: rows.map(toListItem) };
}
```

`ListResponseDto<T>` is `{ totalRecord, data }` — always both, always counted with the
same `where`, fetched in one `Promise.all`.

### The rest of the repository

- **`findById` uses `findFirst`, not `findUnique`** — the `deletedAt: null` predicate is
  not part of the `id` key. Take an `includeDeleted = false` parameter.
- **`slugExists(slug, exceptId?)`** for sluggable entities; soft-deleted rows keep their
  slug and still count.
- **`delete` is an update**: `{ deletedAt: new Date(), deletedById: userId }`, returning
  the mapped DTO.
- **`countX` helpers** for every relation a delete must respect (`countBookings`,
  `countVehicles`) — the service turns a non-zero count into a 409.
- No business decisions here. A repository returns data or `null`; it never throws a
  domain exception.

### The repository interface

`src/repository/interfaces/iwidget.repository.ts` (lowercase `i` filename, `IWidgetRepository`
export). One method per query, doc comments on anything non-obvious:

```ts
export interface IWidgetRepository {
  findAll(filters?: WidgetFilterParams): Promise<ListResponseDto<WidgetListItemDto>>;
  findById(id: number, includeDeleted?: boolean): Promise<WidgetDto | null>;
  slugExists(slug: string, exceptId?: number): Promise<boolean>;
  delete(id: number, userId: string): Promise<WidgetDto>;
  countBookings(id: number): Promise<number>;
}
```

## 3. Unit of Work

`src/repository/unitofwork.repository.ts` aggregates every repository behind one object,
so a service depends on one interface instead of ten. Three mechanical edits per entity:

```ts
public Widget: IWidgetRepository;                                        // field
widget = container.get<IWidgetRepository>(TYPES.IWidgetRepository),      // ctor default param
this.Widget = widget;                                                    // assignment
```

…plus the matching field in `src/repository/interfaces/iunitofwork.repository.ts`.

It also owns **`transaction()`** — a wrapper over `prisma.$transaction` with raised
limits (`maxWait 10s / timeout 20s`), because the database is remote (Neon) and Prisma's
2s/5s defaults fail real multi-query transactions with "Transaction already closed".
Anything that writes more than one row, or reads-then-writes, goes through it:

```ts
const row = await this.unitOfWork.transaction((tx) =>
  tx.widget.create({ data: { ... }, select: widgetSelect })
);
return toWidgetDto(row);
```

## 4. The service

`src/services/widget.service.ts`. `@injectable()`, constructor-injected UnitOfWork via
decorator (services use `@inject`; controllers use constructor default params — both
patterns are deliberate, don't swap them):

```ts
@injectable()
export class WidgetService implements IWidgetService {
  constructor(@inject(TYPES.IUnitOfWork) private unitOfWork: IUnitOfWork) {}
```

What belongs here and nowhere else:

- **Existence checks → exceptions.** `getById` throws `NotFoundError('Widget not found')`
  on `null`. The controller never checks for missing records.
- **The partial-update spread.** The same Zod shape serves POST and PUT (PUT is
  `.partial()`), so an update must write only what was sent, or an omitted key blanks the
  column:

  ```ts
  data: {
    ...(model.name !== undefined && { name: model.name }),
    ...(model.status !== undefined && { status: model.status as Status }),
    updatedById: actorUserId,
  },
  ```

- **Slugs** via `src/utils/slug.util.ts` — `slugify` + `uniqueSlug(base, isTaken)`. A
  clash suffixes (`sedan-2`) rather than fails; an empty result throws
  `ClientError('Could not build a URL key…')`. Never hand-roll a slug.
- **Soft-delete in-use checks, explicitly.** Count the referencing rows and throw
  `ConflictError` with a message that tells the admin what to do instead
  (`"Sedan AC" is used by 3 bookings… Set it to Draft instead`).
- **The actor comes in as a parameter** (`actorUserId: string`), passed down from the
  controller's `req.user.userId` — a service never reads the request, and a client-sent
  "userId" field is never trusted.
- **Server-authoritative numbers.** Anything priced (fares) is computed here from the
  database's rate columns; a client-supplied fare is never accepted. (The one deliberate
  exception is the fleet counter price — a negotiated price typed by a manager-role user,
  still validated as a positive number.)
- **Notifications fire after the write commits and are never awaited:**

  ```ts
  void this.notificationService.notifyBookingCreated({ ... });
  ```

  A failed notification must not fail or slow the action it reports. The notification
  service's `write()` catches and logs internally.

The service interface (`src/services/interfaces/IWidget.service.ts`, capital `I` filename)
mirrors the public methods, with doc comments on the behavioural promises (what is
refused, what is public, what a delete requires).

## 5. Unit of Service

`src/services/unitOfService.ts` + `src/services/interfaces/iunitof.service.ts` — the same
aggregation one level up. Controllers depend only on `IUnitOfService`. Same three edits:
field, ctor default param, assignment, plus the interface field. After this, a controller
reaches the service as `this.unitOfService.Widget`.

## 6. The controller

`src/controllers/widget.controller.ts`. A plain class (no decorator), dependencies via
constructor default params, **arrow-function methods** so `this` survives being passed as
a route handler:

```ts
export class WidgetController {
  constructor(private unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService)) {}

  create = async (req: Request, res: Response): Promise<Response<CustomResponse<WidgetDto>>> => {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json(MISSING_USER_ID);

    const data = await this.unitOfService.Widget.create(req.body as CreateWidgetModel, userId);
    return res.status(201).json({ success: true, message: 'Widget created successfully', data });
  };

  getById = async (req: Request, res: Response): Promise<Response<CustomResponse<WidgetDto>>> => {
    const id = parseInt(req.params['id'] as string, 10);
    if (isNaN(id)) return res.status(400).json({ success: false, message: 'Invalid id' });

    const data = await this.unitOfService.Widget.getById(id);   // throws NotFoundError → 404
    return res.status(200).json({ success: true, message: 'Widget fetched successfully', data });
  };
}
```

The controller's whole job, and nothing more:

1. **Parse and sanity-check inputs.** `parseInt` + `isNaN` → 400 for path ids. Query
   strings go through `src/utils/query.util.ts` (`parseIntQuery`, `parseBoolQuery`,
   `parseDateQuery`) — unparseable means `undefined`, and undefined keys are dropped
   before they reach the filter:

   ```ts
   const filters: WidgetFilterParams = Object.fromEntries(
     Object.entries({
       status: req.query['status'] as Status | undefined,
       search: req.query['search'] as string | undefined,
       page: parseIntQuery(req.query['page']),
       recordPerPage: parseIntQuery(req.query['recordPerPage']),
       showAllRecords: parseBoolQuery(req.query['showAllRecords']),
       sortBy: req.query['sortBy'] as string | undefined,
       sortDirection: (req.query['sortDirection'] || req.query['sortOrder']) as string | undefined,
     }).filter(([, v]) => v !== undefined)
   );
   ```

2. **Guard the actor.** Writes need `req.user?.userId`; missing means
   `401 MISSING_USER_ID` (the shared constant in `src/constants/responses.ts` — the web
   client matches on its wording, so never inline a variant).
3. **Pick the status and the message.** `201` for create, `200` for everything else that
   succeeds; messages are user-facing English the web client shows verbatim
   (`'Cab class created successfully'`).
4. **Return `CustomResponse<T>`** — `{ success, message, data }` — and for lists,
   `data` is `ListResponseDto<T>`. No raw Prisma results, ever.

Identity and roles come **only** from the verified token (`req.user`) — never from the
body, the query, or a header. There is no code path that accepts a client-supplied role.

## 7. The routes file

`src/routes/widgetRoutes.ts`, mounted once in `src/routes/index.routes.ts`
(`routes.use("/widgets", widgetRouter)`).

```ts
const widgetRouter = Router();
const widgetController = container.get<WidgetController>(TYPES.WidgetController);

// Who may do this, named once at the top — the role arrays are the API's authorization map.
const BOOKING_ADMIN_ROLES = [Role.SUPER_ADMIN, Role.ADMIN];

widgetRouter.get("/public-thing", asyncHandler(widgetController.getPublicThing));   // public: no auth stack

widgetRouter.post("/", authenticateToken, authorization(BOOKING_ADMIN_ROLES), validate(WidgetValidator), asyncHandler(widgetController.create));
widgetRouter.get("/", authenticateToken, authorization(BOOKING_ADMIN_ROLES), asyncHandler(widgetController.getAll));
widgetRouter.get("/:id", authenticateToken, authorization(BOOKING_ADMIN_ROLES), asyncHandler(widgetController.getById));
widgetRouter.put("/:id", authenticateToken, authorization(BOOKING_ADMIN_ROLES), validate(UpdateWidgetValidator), asyncHandler(widgetController.update));
widgetRouter.delete("/:id", authenticateToken, authorization(BOOKING_ADMIN_ROLES), asyncHandler(widgetController.delete));
```

Rules encoded there:

- **Middleware order is `authenticateToken → authorization([...]) → validate(schema) → asyncHandler(handler)`.**
  `authorization` reads `req.user`, which only exists after `authenticateToken`; get the
  order wrong and every request 401s. `validate` runs after the role check so an outsider
  cannot probe the schema.
- **Every handler is wrapped in `asyncHandler`** — the house convention for routing a
  rejected promise into `errorHandler`.
- **Literal paths before parameter paths.** `/rate-card` is registered before `/:id`, or
  Express hands "rate-card" to `getById` as an id.
- **Public endpoints carry only `asyncHandler`** — and a comment saying *why* they are
  public (the rate card: "a taxi firm's fares are public by nature").
- **Extra rate limiters stack per route** where the risk profile differs: `authLimiter` on
  login/register/recover (10 per 15 min), `refreshLimiter` on token refresh,
  `tripLinkLimiter` (30/min) on the tokened public trip routes. The global `apiLimiter` is
  already applied in `index.ts`. All are in-memory per process — they reset on restart and
  do not share state between instances.
- All permission checks live **here and in the service** — frontend role checks are
  display logic only, never the enforcement.

### Swagger

Docs are JSDoc `@swagger` blocks **inside the routes files** — `swagger.ts` globs
`src/routes/*.ts` (absolute, from `__dirname`, because `process.cwd()` is wrong under
serverless; `*.js` is also globbed so the compiled bundle keeps its docs). The block
template every route follows:

```yaml
/**
 * @swagger
 * /widgets/{id}:
 *   put:
 *     summary: Update a widget
 *     tags: [Widget]
 *     security:
 *       - bearerAuth: []
 *     description: Omitted fields are left unchanged.
 *     parameters:
 *       - in: header
 *         name: clientId
 *         schema: { type: string }
 *         required: true
 *       - in: path
 *         name: id
 *         schema: { type: integer }
 *         required: true
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { type: object }
 *     responses:
 *       200: { description: Widget updated successfully }
 *       404: { description: Widget not found }
 */
```

Register a `tags:` entry (either in the routes file's own `@swagger tags:` block or in
`swaggerOptions.tags`). The `clientId` header parameter is on every documented route;
`relaxSpecForLocalMode` un-requires it when `SITE_MODE=local` so Swagger UI works without
typing it. The UI itself is served at `/api` (spec at `/swagger.json`) only when
`ENABLE_API_DOCS` is on, from CDN assets — not `swagger-ui-express` static middleware,
whose asset paths break on Vercel.

## 8. Wire it into the container

`src/config/ioc.types.ts` — three symbols per entity (note the naming: the symbol string
drops the leading `I`):

```ts
IWidgetService: Symbol.for("WidgetService"),
WidgetController: Symbol.for("WidgetController"),
IWidgetRepository: Symbol.for("WidgetRepository"),
```

`src/config/ioc.config.ts` — three bindings, in the file's three sections
(controllers / services / repositories):

```ts
container.bind<WidgetController>(TYPES.WidgetController).to(WidgetController);
container.bind<IWidgetService>(TYPES.IWidgetService).to(WidgetService);
container.bind<IWidgetRepository>(TYPES.IWidgetRepository).to(WidgetRepository);
```

Plus the UnitOfWork and UnitOfService edits from §3 and §5. Miss a binding and the app
throws at boot — `container.get` in a constructor default param runs the moment the class
is constructed.

---

## 9. The request pipeline (read `index.ts` top to bottom)

```
requestContext      stamps req.requestId, echoes x-request-id, writes one access-log line
helmet              CSP scoped to the Swagger page; cross-origin resource policy for the web app
cors                allowlist from CORS_ORIGINS; no-Origin (curl/probes) passes; credentials on
express.json        body cap from JSON_BODY_LIMIT
/health/live|ready  public — before the clientId gate; ready proves Postgres answers SELECT 1
/api, /swagger.json public, only when ENABLE_API_DOCS
apiLimiter          global baseline rate limit
clientid.middleware constant-time compare against CLIENT_ID; bypassed only when SITE_MODE=local
routes              everything in src/routes/index.routes.ts
404                 same CustomResponse envelope as every other answer
errorHandler        the single place errors become JSON
```

New global concerns slot into this order deliberately — anything above the clientId gate
is reachable by the whole internet.

### The response contract

Every answer, success or failure, is `CustomResponse<T>`:

```ts
{ success: boolean, message: string, data?: T, errors?: string[], errorCode?: string }
```

- Lists: `data` is `ListResponseDto<T>` = `{ totalRecord, data: T[] }`.
- Validation failure (`validate` middleware): 400 with `errors: string[]` shaped as
  `"field: message"` — the web's `ErrorHandlerService` joins them, so objects would render
  as `[object Object]`.
- Unexpected 500s: in production the message is replaced by
  `'Server error, please try again later'` and `errorCode` carries the `requestId`, so a
  user can quote a correlatable id without the response leaking a table name or stack.
  **Never expose internals or stack traces to clients.**

### Errors: throw, don't respond

Services and repositories never touch `res`. They throw one of
`src/exceptions/` — `ClientError` (400), `UnauthorizedError` (401), `ForbiddenError`
(403), `NotFoundError` (404), `ConflictError` (409), or `CustomError(message, status)` —
and `errorHandler.middleware.ts` turns it into the envelope. It also translates what
would otherwise be opaque 500s:

| Raw failure | Becomes |
|---|---|
| Prisma `P2002` (unique violation) | 400, "A widget with this slug already exists." |
| Prisma `P2025` (record not found) | 404, "The requested record no longer exists." |
| Prisma `P2003` (FK violation) | 400, "The selected category does not exist." |
| body-parser `SyntaxError` | 400, "Request body is not valid JSON." |

### Validation is also the mass-assignment guard

`validate(schema)` safe-parses `{ body, query, params }` and **replaces them with the
parsed values**. Zod strips undeclared keys, which is what stops a body smuggling `role`,
`isActive` or `createdById` past validation into a Prisma spread. Consequence: a new
writable field must be added to the Zod shape or the API silently drops it. (Express 5
exposes `req.query` through a getter, hence the `Object.defineProperty` in that file.)

### The auth model

- `authenticateToken` verifies the JWT (`access` type only), then validates the session
  row (`UserSession.validateAccessToken`) — so a revoked session dies immediately even
  with an unexpired token — and populates
  `req.user = { userId, name, email, role, sessionId }`.
- `authorization([roles])` **re-fetches the user from the database** and checks the
  *stored* role, not the token's claim — a demoted admin loses access on their next
  request, not at token expiry.
- Passwords are bcrypt-hashed, never stored or returned in plaintext; registration can
  never produce an ADMIN (role assignment is a guarded admin action). Identity always
  derives from the validated token.
- Portal routes (`/rides`, `/driver`) scope every query to the signed-in account — no
  path or query parameter names whose data is read. The fleet trip link (`/trip/:token`)
  is the one tokened-URL credential: random (24 random bytes, base64url), rotatable,
  expiring, rate-limited, and serving a reduced DTO with no price/notes/token.

---

## 10. Cross-cutting utilities

| Need | Use | Where |
|---|---|---|
| Config | `env` (Zod-validated at boot) or `config` | `src/config/env.ts`, `src/config/index.ts` — never `process.env` in app code |
| Logging | `logger.info/warn/error(msg, context)` | `src/utils/logger.ts` — JSON lines in prod, redacts token/password/otp keys. No `console.log` on request paths |
| Decimal → number | `toNumber`, `toNullableNumber`, `roundMoney` | `src/utils/decimal.util.ts` |
| Query coercion | `parseIntQuery`, `parseBoolQuery`, `parseDateQuery` | `src/utils/query.util.ts` |
| Slugs | `slugify`, `uniqueSlug` | `src/utils/slug.util.ts` |
| Tokens/sessions | `signAccessToken`, `verifySessionToken`, `hashToken`, … | `src/utils/token.util.ts` |
| Shared 401 body | `MISSING_USER_ID` | `src/constants/responses.ts` |
| Async handlers | `asyncHandler(fn)` | `src/middleware/asyncHandler.middleware.ts` |

`env.ts` throws before the server starts on a missing/invalid variable, and in production
additionally refuses `SITE_MODE=local`, `CORS_ORIGINS=*` and a missing `APP_PUBLIC_URL`.
Add every new variable to the schema **and** to `.env.example`.

---

## Checklist for a new entity

```
[ ] prisma/schema.prisma            model + relations; npx prisma migrate dev; npx prisma generate
[ ] packages/types: dto, model, params, validator ({ body: shape } + .partial() for update)
[ ] exports in packages/types/src/index.ts
[ ] npm run build:types
[ ] repository/interfaces/iwidget.repository.ts
[ ] repository/widget.repository.ts         selects + satisfies, toDto, buildWhere, buildOrderBy,
                                            SORTABLE_COLUMNS, findAll contract, findFirst-not-findUnique
[ ] services/interfaces/IWidget.service.ts
[ ] services/widget.service.ts              @injectable + @inject(IUnitOfWork), exceptions,
                                            partial-update spread, in-use checks, transactions
[ ] controllers/widget.controller.ts        arrow methods, id/userId guards, envelope + status codes
[ ] routes/widgetRoutes.ts                  role array, middleware order, swagger blocks,
                                            literal paths before /:id
[ ] routes/index.routes.ts                  routes.use("/widgets", widgetRouter)
[ ] config/ioc.types.ts                     3 symbols
[ ] config/ioc.config.ts                    3 bindings
[ ] UnitOfWork + iunitofwork                field, ctor param, assignment, interface field
[ ] UnitOfService + iunitof.service         field, ctor param, assignment, interface field
[ ] npx tsc --noEmit (apps/api)             and hit the endpoint once through Swagger or curl
```

## Things that will waste your time

| Symptom | Cause |
|---|---|
| Service sees stale/missing types | Didn't run `npm run build:types` after editing `packages/types` |
| `@prisma/client` doesn't know the new column | Didn't re-run `npx prisma generate` after a schema change |
| Every request on the new route 401s | `authorization` placed before `authenticateToken` — no `req.user` yet |
| "Invalid id" on a literal route like `/rate-card` | Registered after `/:id`; Express matched the param route first |
| New body field silently ignored | Not in the Zod shape — `validate` strips undeclared keys on purpose |
| Update blanks columns that weren't sent | Wrote `data: model` instead of the `...(x !== undefined && { x })` spread |
| PUT rejects a partial body | Route uses the create validator; updates need `shape.partial()` wrapped in `{ body }` |
| Money arrives as a string / breaks math in the browser | A `Decimal` leaked — map through `toNumber` in the repository |
| "Transaction already closed" | Used `prisma.$transaction` directly; go through `unitOfWork.transaction()` (10s/20s limits) |
| Container throws at boot after adding an entity | A symbol, binding, or UnitOfWork/UnitOfService edit is missing — they come in sets |
| Sort parameter does nothing | Column not in `SORTABLE_COLUMNS` — it falls back to the default order by design |
| Deleted rows still found by id | Used `findUnique`; the `deletedAt: null` predicate needs `findFirst` |
| Delete 500s with a Prisma error instead of a friendly 409 | Soft delete is an UPDATE, so `onDelete: Restrict` never fires — add explicit `countX` checks |
| 401 "Invalid or missing ClientId header" from scripts | Send the `clientId` header, or run the API with `SITE_MODE=local` |
| Login suddenly 429s during testing | `authLimiter`: 10 per 15 min per IP, in-memory — restart the API process to reset |
| Swagger shows the route but not the new doc | The `@swagger` block isn't in `src/routes/*.ts`, or the YAML is mis-indented |
| Works locally, Swagger spec empty on Vercel | Something reverted the `__dirname`-based `apis` globs to cwd-relative paths |
| A 500's message is useless in production | By design — look the `errorCode` (request id) up in the logs; the detail is there |
```
