# cms-monorepo

An npm-workspaces monorepo for a multi-role Content Management System.

- `apps/api` - Express 5 + TypeScript + Prisma/PostgreSQL REST API
- `apps/web` - Next.js 14 (App Router) admin and public site
- `packages/types` (`@cms/types`) - DTOs, models, filter params, enums and Zod validators shared by both apps

```bash
npm install
npm run dev          # web on :3000, api on :4000
```

See `CLAUDE.md` for the architecture map and `DEPLOYMENT.md` for deploy settings.
