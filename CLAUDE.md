# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

CMS is an npm-workspaces monorepo for a Content Management System (pages, blog posts, media, contact messages and newsletter subscribers):

- `apps/api` — Express 5 + TypeScript + Prisma/PostgreSQL REST API (InversifyJS DI, layered architecture).
- `apps/web` — Next.js 14 (App Router) frontend, NextAuth for session/JWT handling, Redux Toolkit + React Query, shadcn/ui + Radix components, Tailwind. Serves both the public site and the `/admin` back-office.
- `packages/types` (`@cms/types`) — **the single home for every DTO, model (request body), filter param, enum and Zod validator** shared between `api` and `web`. Neither app has `dtos/`, `models/`, `params/` or `enums/` folders: a type used by a controller, a service, a form or a column definition lives here and is imported from `@cms/types`. Response DTOs type timestamps as `Date | string` because the API builds them from Prisma `Date`s and the browser receives ISO strings. Domain enums are a string-union type plus a matching runtime enum (`PageStatus` + `PageStatusEnum`, `Status` + `StatusEnum`, `Role` + `Roles`, ...): the union is what a DTO field is typed as, so a Prisma enum value assigns straight into it, and the runtime enum is what components compare against. The one deliberate exception is `apps/web/src/types/dropdown-basic.dto.ts`, which references a React type and so cannot live in a React-free package. Exports are hand-picked in `packages/types/src/index.ts`; add new shared types there. **It compiles to CommonJS in `packages/types/dist/`** (`main`/`types` point there). It builds itself on `npm install` via a `prepare` script; after editing anything under `packages/types/src` run `npm run build:types` or the apps will see stale types/runtime. App-level build scripts deliberately do not reach for `../../packages/types` - that relative path does not exist inside Vercel's build container. Never import `@cms/types` from inside the package itself — use relative paths, or the first build of a clean checkout fails. It is a runtime `dependency` of both apps (the Zod validators execute on the API), not a devDependency.
- The actual UI component library lives in `apps/web/src/components` (shadcn/ui, configured via `apps/web/components.json`).

Workspace package names are `@cms/api`, `@cms/web`, `@cms/types`. Root `package.json` orchestrates with plain npm workspace scripts (no Turborepo).

## Commands

Run from the repo root unless noted:

```bash
npm run dev            # runs apps/web and apps/api concurrently
npm run dev:web        # apps/web only (Next.js, http://localhost:3000)
npm run dev:api        # apps/api only (nodemon+ts-node, http://localhost:4000)
npm run build          # types -> api -> web, in that order
npm run build:types    # tsc -p packages/types
npm run build:api      # build:types, then prisma generate && tsc
npm run build:web      # build:types, then next build
npm run typecheck      # tsc --noEmit in both apps
npm run lint           # next lint (web)
npm run start:api      # node apps/api/dist/index.js
npm run migrate:deploy # prisma migrate deploy (run separately from the build)
```

See `DEPLOYMENT.md` for Vercel settings, required env vars, and the pre-deploy checklist. CI (`.github/workflows/ci.yml`) runs typecheck, lint, and both builds on every push/PR.

### apps/api

```bash
cd apps/api
npm run dev                 # nodemon --exec ts-node index.ts
npm run build                # prisma generate && tsc -> dist/ (types must already be built)
npm start                    # node dist/index.js
npx prisma migrate dev       # create/apply a migration (prisma/schema.prisma)
npx prisma generate          # regenerate Prisma client (also runs on postinstall)
```

There is no test runner configured in `apps/api` or `apps/web` — do not assume `npm test` exists.

**Environment is validated at boot** by `src/config/env.ts` (Zod). A missing/invalid variable throws before the server starts; in `NODE_ENV=production` it additionally refuses `SITE_MODE=local`, `CORS_ORIGINS=*`, and a missing `APP_PUBLIC_URL`. Read config through `env` (or `src/config/index.ts`, which wraps it), not `process.env`. `apps/api/.env.example` lists every key.

Swagger UI is served at `/api` (JSON at `/swagger.json`) only when `ENABLE_API_DOCS` is true (default: on outside production). It is defined in `src/config/swagger.ts` and wired directly in `index.ts` with CDN assets, not the `swagger-ui-express` static middleware, to avoid serverless asset path issues on Vercel.

Logging goes through `src/utils/logger.ts` (JSON lines in production, redacts token/password/otp fields). Do not add `console.log` to request paths; use `logger.*` with a context object.

## Architecture: apps/api

Layered, DI-driven design: **routes -> controllers -> `IUnitOfService` -> services -> `IUnitOfWork` -> repositories -> Prisma**.

- **DI container**: `src/config/ioc.config.ts` binds every controller/service/repository interface to its implementation via InversifyJS. `src/config/ioc.types.ts` holds the `Symbol.for(...)` keys. Controllers pull dependencies via constructor default params, e.g. `constructor(private unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService))`; services use decorator-based `@inject`.
- **Unit of Work / Unit of Service**: `src/repository/unitofwork.repository.ts` aggregates all repositories behind one object (`unitOfWork.Post`, `unitOfWork.CmsPage`, ...) and exposes `.transaction()` for `prisma.$transaction`. `src/services/unitOfService.ts` does the analogous aggregation for services, and controllers only ever depend on `IUnitOfService`.
- **`apps/api/API-DATA-LAYER.md` is the worked guide to this layer**: the route -> controller -> service -> repository chain with the conventions (selects + DTO mappers, buildWhere/buildOrderBy, the pagination contract, validation as the mass-assignment guard, the IoC wiring sets) and the mistakes that cost time. Read it before adding an endpoint, the way `apps/web/UI-DATA-LAYER.md` is read before adding a screen.
- **Adding a new entity/feature** touches all of these in lockstep: `repository/interfaces/i*.repository.ts` + `repository/*.repository.ts`, `services/interfaces/I*.service.ts` + `services/*.service.ts`, `controllers/*.controller.ts`, a `routes/*Routes.ts` mounted in `src/routes/index.routes.ts`, plus new symbols in `ioc.types.ts` and bindings in `ioc.config.ts`, and usually additions to `UnitOfWork`/`UnitOfService`. The `Post` module is the most recent worked example of all of this.
- **Request pipeline / middleware order** (see `index.ts`): `requestContext` (stamps `req.requestId`, echoes `x-request-id`, writes one access-log line) -> `helmet` -> CORS (allowlist from `CORS_ORIGINS`) -> `express.json({ limit })` -> `/health/live` + `/health/ready` (public, no clientId) -> Swagger routes (public, gated by `ENABLE_API_DOCS`) -> `apiLimiter` (global rate limit) -> `clientid.middleware.ts` (global gate, constant-time compare against `CLIENT_ID`, bypassed only when `SITE_MODE=local`) -> `routes` -> 404 handler (CustomResponse shape) -> `errorHandler.middleware.ts` (logs 500s with `requestId`, maps Prisma P2002 -> 400, P2025 -> 404, bad JSON -> 400). Per-route middleware order is `authenticateToken` (JWT, `authentication.middleware.ts`) -> `authorization([roles])` (RBAC, `authorization.middleware.ts`, looks up the user via `IUnitOfService.User`). Getting this order wrong breaks `req.user` population. `validate(schema)` returns `{ success:false, message, errors: string[] }` — the same envelope as everything else.
- **Single-site, no tenancy.** There is no `storeCode`/tenant column anywhere; every model is global to the install. Do not reintroduce a tenant key without reworking the schema and every repository filter.
- **Content model**: `CmsPage` (hand-authored pages rendered at `/<slug>`), `Post` (blog articles at `/blog/<slug>`, filed under `category` rows and tagged), `category` (a self-nesting tree used by posts), plus `ContactMessage`, `Subscriber`, `Notification`, `users`/`UserProfile`/`UserSession`. Slugs are normalised and de-duplicated by `src/utils/slug.util.ts` (`slugify` / `uniqueSlug`) — use it rather than hand-rolling a slug.
- **Roles** are `SUPER_ADMIN`, `ADMIN`, `EDITOR`, `USER`. Editors may write posts and categories but not pages, users or settings; see the role arrays at the top of each `routes/*Routes.ts`.
- **Auth model**: JWT access + refresh tokens (`auth.controller.ts`/`authRoutes.ts`), `req.user` is populated from the decoded JWT (`userId`, `name`, `email`, `role`) — it is not re-fetched from the DB except inside `authorization.middleware.ts`.
- **Response shape**: controllers return `CustomResponse<T>`-shaped JSON (`{ success, message, data }`), list endpoints use `ListResponseDto<T>` (`{ totalRecord, data }`). Follow this shape for new endpoints instead of returning raw Prisma results.
- **Soft deletes**: `category` and `Post` carry `deletedAt`/`deletedById` and are soft-deleted; `CmsPage` is deleted outright. Because a soft delete is an UPDATE, `onDelete: Restrict` never fires, so "still in use" checks have to be explicit (see `CategoryService.delete`).
- **Errors**: custom exception classes in `src/exceptions/` (`NotFoundError`, `ForbiddenError`, `UnauthorizedError`, `ClientError`, `ConflictError`, `CustomError`) are caught by `errorHandler.middleware.ts`.
- **Notifications** are emitted from the service layer after the write has committed and are never awaited (`void this.notificationService.notify...`) — a failed notification must not fail or slow the action it reports.
- **Realtime (Socket.IO)** lives in `src/realtime/`: `socket.server.ts` builds the server on the same `http.Server` as Express (path `/socket.io`, CORS from `CORS_ORIGINS`) and authenticates the handshake exactly as the REST gate does — clientId, access token, and a `UserSession` lookup, so a revoked session cannot hold a socket. Every socket joins `user:<userId>` and `role:<ROLE>`. `realtime.gateway.ts` is the module singleton services emit through; it is **not** a DI binding, because the socket server belongs to the HTTP server's lifetime, not to a request, and every emit is a silent no-op when no server was attached (serverless). Emits are made from `NotificationService` only: `write()` pushes `notification:new` to each recipient after the rows commit, and the two ride helpers additionally push `ride:requested` (to eligible online drivers) and `ride:updated`. Event names and payloads are shared types in `packages/types/src/realtime`. Push is an invalidation signal, never a data source — add an event here rather than widening a payload.

## Architecture: apps/web

- Next.js **App Router** under `src/app`, using route groups: `(auth)` for `/login`, `/sign-up`, `/recover-password` (own layout, no shell chrome); `(pages)` for the public site (`/`, `/about-us`, `/contact-us`, `/blog`, `/blog/[slug]`); `(cms)/[slug]` for admin-authored pages; `admin/*` for the authenticated back-office (pages, posts, categories, media, contact-messages, subscribers, notifications, users, profile).
- **Auth**: NextAuth (`src/app/api/auth/[...nextauth]/options.ts`) with a Credentials provider that calls the API's `/auth/login`. JWT session strategy: the `jwt` callback stores the API's access/refresh tokens and their decoded expiry, and silently calls `/auth/refreshToken` when the access token has expired; the `session` callback exposes the decoded token as `session.user`. Route protection is handled separately in `src/middleware.ts` via `withAuth`, which maps `/admin/` to the back-office roles and redirects to `/access-denied` on mismatch.
- **`apps/web/UI-DATA-LAYER.md` is the worked guide to this**: the service -> IoC -> React Query hook -> form chain, with the conventions (query-key shape, invalidation, the local `zodResolver`, paging params) and the mistakes that cost time. Read it before adding a screen.
- **Frontend mirrors the backend's DI/UoW pattern**: `src/config/ioc.ts` + `src/config/types.ts` bind `I*Service` interfaces (in `src/services/interfaces`) to implementations (`src/services/*.ts`) via InversifyJS; `src/services/UnitOfService.ts` aggregates them, exposed through `IUnitOfService`. Components/hooks should go through `unitOfService.<Thing>Service` rather than calling `axios`/`HttpService` directly, and React Query wrappers live in `src/hooks/service-hooks/use*Service.ts`.
- **`HttpService.ts`** wraps axios: attaches the `clientId` header (must match the API's `CLIENT_ID`) and a bearer token from `localStorage['at']`, auto-refreshes the token via NextAuth's `getSession()` on a 401 (retrying the original request once), force-logs-out on refresh failure, and redirects to `/access-denied` on 403. New API calls should be added as methods on the relevant `*Service.ts` rather than raw axios calls in components.
- **Realtime on the client**: `src/lib/socket.ts` holds one `socket.io-client` per tab (module scope, `autoConnect: false`, `auth` as a *function* so each reconnect re-reads the refreshed token from `localStorage['at']`), and `src/context/RealtimeProvider.tsx` — mounted in `app-providers.tsx` inside both `AuthProvider` and `ReactQueryProvider` — turns each push into a React Query invalidation plus a toast. It never writes server data into a screen: a push says "this is stale", the normal service layer refetches. The existing `refetchInterval` polling stays as the fallback; do not remove it.
- **Public pages fetch on the server.** `(cms)/[slug]`, `(pages)/blog` and `(pages)/blog/[slug]` and `app/sitemap.ts` call the API with `fetch` directly (not `HttpService`, which is browser-only) so SEO tags, JSON-LD and content are in the initial HTML. `notFound()` must be raised inside `generateMetadata` as well as the component — metadata resolves first, and a later `notFound()` leaves the response committed as 200.
- **State**: Redux Toolkit store in `src/lib/store.ts`, typed hooks `useAppDispatch`/`useAppSelector` (`src/lib/hooks.ts`) — ESLint (`.eslintrc.json`) enforces using these typed hooks instead of raw `useSelector`/`useDispatch` from `react-redux`. Server-state/caching goes through React Query (`ReactQueryProvider.tsx`).
- **UI components**: shadcn/ui + Radix primitives configured via `components.json` (aliases `@/components`, base color `slate`), organized under `src/components/{ui,common,admin,layout,Header,Table,features,storefront,...}`. The admin shell is `components/Header/dashboard/page.tsx` (top bar) plus `components/Header/dashboard/sidebar/app-sidebar.tsx`, which renders `src/data/sidebarMenu.tsx` filtered by the signed-in role — add a back-office screen by adding an entry there, not by editing the sidebar.
- **Public site copy** lives in `src/data/theme.config.ts` (`BRAND`, `HERO`, `ABOUT`, `CONTACT`, `NEWSLETTER`, ...). That is the one file to edit when rebranding; the public components read from it.
- Environment-driven config is centralized in `src/config/index.ts` (`NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_API_CLIENT_ID`, `NEXT_PUBLIC_CDN_BASE_URL`, etc.) — read config from there instead of `process.env` directly in components/services. `apps/web/.env.example` lists every key. Secrets (Cloudinary API secret, `NEXTAUTH_SECRET`) must never get the `NEXT_PUBLIC_` prefix.
- **Next.js route handlers under `src/app/api/*` must check `getServerSession(authOptions)`** before touching Cloudinary or anything else with a server secret — the `admin-media/*` and `images/sign-cloudinary-params` handlers show the pattern.
- `next.config.mjs` sets security headers, `poweredByHeader: false`, strips `console.log`/`console.debug` in production builds (errors/warnings stay), and gates the build on ESLint (`ignoreDuringBuilds: false`) — keep `npm run lint` at zero errors.

## Cross-cutting notes

- Both `apps/web` and `apps/api` use the same Prettier style (`semi: true`, `singleQuote: true`, `printWidth: 150`, 2-space indent) — see each app's `.prettierrc`/`.prettierrc.json`.
- The API requires a `clientId` request header (checked against `CLIENT_ID` env var) on every non-Swagger route; when calling the API from scripts/tools during local dev, set `SITE_MODE=local` to bypass this, or include the header.
- Prisma schema is a single file (`apps/api/prisma/schema.prisma`). Run `npx prisma migrate dev` from `apps/api` after schema changes, and re-run `npx prisma generate` (or rebuild) so `@prisma/client` types stay in sync.
- Reserved public slugs (every static route a CMS page must not shadow) are listed in `packages/types/src/validator/cms-page.validator.ts` as `RESERVED_CMS_SLUGS`. Adding a static route to `apps/web` means adding its path there.
