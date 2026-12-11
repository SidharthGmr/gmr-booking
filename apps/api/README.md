# CMS API

A production-ready Node.js/Express API for a content management system, with TypeScript, Prisma and PostgreSQL.

## Features

- 🔐 JWT authentication & role-based authorization (SUPER_ADMIN / ADMIN / EDITOR / USER)
- 🛡️ Security headers (Helmet)
- 🚦 Rate limiting
- 📄 Pages (visual page builder content, SEO metadata, password/condition gating)
- 📰 Blog posts, categories and tags
- ✉️ Contact messages and newsletter subscribers
- 🔔 In-app notifications
- 👥 User management and profiles
- 📝 Swagger API documentation

## Getting started

```bash
npm install                  # from the repo root
cp .env.example .env         # then fill in DATABASE_URL, JWT secrets, CLIENT_ID
npx prisma migrate dev       # create the schema (first run: --name init_cms)
npm run dev                  # nodemon + ts-node on http://localhost:4000
```

Swagger UI is served at `/api` (JSON at `/swagger.json`) whenever `ENABLE_API_DOCS` is true,
which is the default outside production.

## Architecture

Layered and DI-driven: **routes → controllers → `IUnitOfService` → services → `IUnitOfWork`
→ repositories → Prisma**. See the repo root `CLAUDE.md` for the full map, including what
adding a new entity touches.
