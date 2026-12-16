# StayWise

StayWise is a PG (paying guest) management app for owners, managers and tenants in India. It runs on Android, on the web and, later, on iPhone, all from one codebase.

- Full product plan: [docs/PLAN.md](docs/PLAN.md)
- Build phases: [docs/PHASES.md](docs/PHASES.md)

## Project layout

```
apps/
  mobile/    Android, iPhone and web app (React Native + Expo)
  api/       Backend (NestJS)
packages/
  shared/    Types, roles and money rules used by both
docs/        Plan and phases
```

## Getting started

Needs Node 22 or later, and Docker for the local database.

```bash
npm install            # if npm 10 fails with "edgesOut", run: npx npm@11 install
cp .env.example .env
npm run db:up          # start PostgreSQL locally
npm run api            # backend on http://localhost:3000/health
npm run web            # web app in the browser
npm run mobile         # Expo dev server for Android
```

## Checks

```bash
npm run typecheck
npm test
```
