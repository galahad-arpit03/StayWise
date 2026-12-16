# StayWise build phases

Estimates assume two developers. They are planning figures, not promises.

## First release: Android and web (about 4 months)

| Phase | Weeks | What is built | Finished when |
|---|---|---|---|
| **0. Setup** | 1 | Project structure, backend, Supabase database, server, design basics | A blank app runs on Android and web, backed by a live server |
| **1. Base** | 4 | Login, invitations, Owner, Manager and Tenant roles, PGs, rooms, beds with live status, audit log | An owner can set up a real PG without help |
| **2. Tenants** | 2 | Move-in, tenant details and documents, move-out, bed transfer | A PG's current tenants are all in the app |
| **3. Money** | 4 | Monthly rent created automatically, part-month rent, payments, receipts, deposits, late fees, manager cash handovers | The app's figures match the PG's paper register for one month |
| **4. Daily use** | 2 | Complaints, notices, push notifications | Tenants raise complaints in the app instead of by phone |
| **5. Pilot and launch** | 3–4 | One real PG uses it for a full billing month; fixes; Play Store release; website goes live | The PG does not go back to the register |

## Later

| Phase | What is built |
|---|---|
| **6. Optional features** | Warden role, mess menu, electricity meters and bills, visitor register, expenses, enquiries |
| **7. Growth** | Owners with many PGs, public vacancy pages, Super Admin site, subscriptions |
| **8. iPhone app** | Released from the same code when there is demand |

## Phase 0 status

- [x] Monorepo with npm workspaces
- [x] Expo app (Android and web) and NestJS backend with a `/health` endpoint
- [x] Shared package
- [x] Local Supabase (PostgreSQL 17) via the Supabase CLI
- [x] Drizzle connected; `/health` reports whether the database is reachable
- [x] Migrations from Drizzle go into `supabase/migrations`
- [ ] Cloud Supabase project in the Mumbai region, linked with `supabase link`
- [ ] Continuous integration (typecheck and tests on every push)
- [ ] A live server in India
- [ ] Colours, logo and basic design

## Frontend status

The frontend for phases 1 to 4 is built and runs on sample data, with no backend yet. Every screen for the Owner, Manager and Tenant roles in the first release works, on Android and the web. See the README for the list.

Still to do on the frontend:
- [ ] Hindi translation (the plan wants English and Hindi from the start)
- [ ] Real document upload with the camera (buttons only mark documents as uploaded for now)
- [ ] Excel import of existing tenants
- [ ] Reports with Excel and PDF download
- [ ] Warden role (later phase)
- [ ] Connect every screen to the backend once it exists

