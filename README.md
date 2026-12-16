# StayWise

StayWise is a PG (paying guest) management app for owners, managers and tenants in India. It runs on Android, on the web and, later, on iPhone, all from one codebase.

- Full product plan: [docs/PLAN.md](docs/PLAN.md)
- Build phases: [docs/PHASES.md](docs/PHASES.md)

## Project layout

```
apps/
  mobile/    Android, iPhone and web app (React Native + Expo)
  api/       Backend (NestJS), talks to the database with Drizzle
packages/
  shared/    Types, roles and money rules used by both
supabase/    Supabase config and database migrations
docs/        Plan and phases
```

## Getting started

Needs Node 22 or later, and Docker (the local Supabase runs in Docker).

```bash
npm install                            # if npm 10 fails with "edgesOut", run: npx npm@11 install
cp apps/api/.env.example apps/api/.env
npm run db:up                          # start local Supabase (first run downloads images)
npm run api                            # backend on http://localhost:3000/health
npm run web                            # web app in the browser
npm run mobile                         # Expo dev server for Android
```

`npm run db:up` prints the local URLs. Supabase Studio, a dashboard for browsing tables, is at http://127.0.0.1:54323.

## Database

The database is PostgreSQL on [Supabase](https://supabase.com): locally through the Supabase CLI, and in the cloud in the Mumbai region. Supabase is used for the database and file storage only. Login, permissions and money rules live in the backend.

| Command | What it does |
|---|---|
| `npm run db:up` / `db:down` | Start or stop local Supabase |
| `npm run db:status` | Show local URLs and keys |
| `npm run db:generate` | Create a migration from changes in `apps/api/src/db/schema.ts` |
| `npm run db:migrate` | Apply new migrations to the local database |
| `npm run db:reset` | Rebuild the local database from all migrations (deletes local data) |

To change the database: edit `apps/api/src/db/schema.ts`, run `npm run db:generate`, check the new SQL file in `supabase/migrations/`, then run `npm run db:migrate`.

## Checks

```bash
npm run typecheck
npm test
```
