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
website/     Marketing website (static HTML, CSS and JS)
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

## Frontend

The app in `apps/mobile` runs on Android and the web from one codebase. It works fully with **sample data** and does not need the backend yet: two PGs in Bengaluru, an owner, a manager and a tenant. On the web, changes are kept in the browser until the next day; use **More → Reset sample data** to start again.

Open a sample account directly: `http://localhost:8081/?as=owner`, `?as=manager` or `?as=tenant`.

| Role | Screens |
|---|---|
| Owner and manager | Today, bed map, tenants, tenant profile, add tenant (4 steps), money (dues, UPI to confirm, payments, cash and handovers, deposits), record payment, receipt, move-out settlement, complaints, notices, notifications, PG and role switcher |
| Owner only | My PGs, add PG with bulk rooms, PG details with joining QR code, managers and invitations |
| Tenant | Home, pay rent by UPI (QR code and reference number), payments and receipts, my stay and documents, give notice, requests, notices |

On a wide screen the menu is a sidebar; on a phone it is a bottom tab bar.

```
apps/mobile/src/
  app/          Screens (Expo Router: every file is a route)
  components/   Design system (ui/), app shell, shared domain pieces
  data/         Types, sample data, rules (logic.ts), selectors and the store
  theme/        Colours, type and spacing
  lib/          Status labels
```

`data/logic.ts` holds the rules (due status, part-month rent, oldest-due-first allocation, bed status from stays) as plain functions, so they can move to the backend unchanged. Money helpers live in `packages/shared` with tests.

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

## Website

`website/` is the public marketing site, live at https://galahad-arpit03.github.io/StayWise/. It is plain HTML, CSS and JavaScript with no build step.

- Preview locally: `python3 -m http.server 8000 -d website`, then open http://localhost:8000.
- Contact form: uses [Web3Forms](https://web3forms.com). Put the access key in `WEB3FORMS_KEY` at the top of `website/js/main.js`.
- Web app: `npm run web:build` builds the app into `website/app/`, live at https://galahad-arpit03.github.io/StayWise/app/. Run it after changing the app, commit the result, then publish.
- Publish: `git subtree push --prefix website origin gh-pages`. GitHub Pages serves the `gh-pages` branch.
- Download buttons open `releases/latest` on GitHub, so they always show the newest release. Attach the Android `.apk` to each release, and don't mark it as a pre-release or draft.
- Screenshots in `website/assets/img/` come from the app with its sample data.

## Checks

```bash
npm run typecheck
npm test
```
