# Baraka — Moroccan Food Surplus Marketplace

**Baraka** (بركة, *abundance/blessing*) is a French/Arabic-ready food-tech platform for Morocco. Restaurants, bakeries, hotels and grocery stores publish **surprise-bag** offers of unsold food at a discount; customers discover them nearby, reserve a basket, pay on pickup (or online once CMI is wired), and collect with a **single-use QR code**. Partners manage inventory and validate pickups; admins moderate the marketplace.

## 1. What the app does

### Customer (`apps/web-customer`, port 3000)
- Browse offers: category filter, text search, sold-out/empty states, image fallback.
- **Geolocation + map** at `/map`: browser `navigator.geolocation`, OpenStreetMap (no API key), markers from `business.latitude/longitude`, `CircleMarker`, popup → `/offers/[id]`, "Me localiser". (`NEXT_PUBLIC_API_URL`.)
- Offer detail `/offers/[id]`: price (original/discounted), pickup window, address/map link, quantity; reserve **1..N**; share; favorite (local). Requires login to reserve.
- `/orders`: reservations, QR code (`react-qr-code`), status `PENDING/CONFIRMED/COLLECTED/CANCELLED/REFUNDED`, `PAID/REFUNDED/PENDING`; loading/error/empty.
- Auth: `/login`, `/register` (**`CUSTOMER` or `BUSINESS` only; `ADMIN` rejected**, Moroccan `+212[5-7]XXXXXXXX`, business `PENDING`). Session `localStorage` (`baraka.token`,`baraka.user`), `AUTH_EVENT`. `useRequireRole`.
- Mobile `apps/mobile` (Expo 51) also loads real offers from the API.

### Business partner (`apps/web-business`, port 3002)
- Login requires `BUSINESS` + `status==='APPROVED'` (or `BusinessStaff`). Pending/rejected cannot sell.
- `/offers`: list, search, active toggle, delete (soft); `/offers/new`, `/offers/[id]/edit` reusable `OfferForm`; ownership + `assertOwnership` + `assertCategory`; `originalPrice/discountedPrice`, pickup window, `imageUrls`.
- `/scan` QR `html5-qrcode`; `/stats`; `/orders` via `businessApi`; **`/staff` personnel**:
  - `GET /business/staff`
  - `POST /business/staff` add existing user by `email` or `userId` (**cannot add `ADMIN`, cannot add an owner, no duplicate `userId`, `P2002`**), optional `firstName/lastName/phone`.
  - `PATCH /business/staff/:id` update `email/firstName/lastName/phone` (`P2002`, not found, business isolation).
  - `DELETE /business/staff/:id` remove.
  - **Owner-only** staff management; `@Roles('BUSINESS')`.
  - **Personnel access:** `BusinessStaff` user gets `@Roles('BUSINESS')` + `user.staff`, business `@Get`, `POST /reservations/validate/:qrCode`, `GET /reservations/:id`; **cannot** add/update/delete staff or edit offers; cannot access admin; cannot see other businesses. `member@example.com` (seeded) is staff-only. `salma@example.com` is `CUSTOMER`+staff (`@Roles('CUSTOMER')` still allows `CUSTOMER`, but not `BUSINESS`). `RolesGuard` `requiredRoles.includes(user.role) || (requiredRoles.includes('BUSINESS') && user.staff)`.
- `@Roles('BUSINESS')`; `business.status==='APPROVED'` for selling; `user.business` required for staff management.

### Admin (`apps/web-admin`, port 3003)
- `@Roles('ADMIN')`. `/partners` approve/reject (`status`+`isApproved`), `/customers`, `/orders`, `/moderation`, `/cities`, `/finances`, `/reviews`, dashboard `/admin/stats`. Login requires `ADMIN`.
- Seeded admin. No public admin registration.

## 2. Monorepo structure

npm **workspaces** + **TurboRepo**. Node **22+**, **npm 11+**.

| Path | Package | Description |
| --- | --- | --- |
| `apps/backend` | `backend` | NestJS 12 API, ESM, `@nestjs/*`, Zod `StandardSchemaValidationPipe`, Passport JWT, Prisma 6 `@prisma/client`, Swagger `/api`. |
| `apps/web-customer` | `web-customer` | Next.js 16.4.6 App Router, React 19, Tailwind 4, Leaflet `/map`, port 3000. |
| `apps/web-business` | `web-business` | Next.js 16 partner dashboard, `html5-qrcode`, `OfferForm`, `/staff`, port 3002. |
| `apps/web-admin` | `web-admin` | Next.js 16 admin dashboard, `recharts`, port 3003. |
| `apps/mobile` | `baraka-mobile` | Expo 51, React Native 0.74, React Navigation, `apps/mobile/app.json`, `EXPO_PUBLIC_API_URL`. |
| `libs/database` | `@baraka/database` | Prisma `schema.prisma`, `seed.ts`, `prisma-push.mjs`, generated client. |
| `libs/shared` | `@baraka/shared` | `@shared/api`, `@shared/auth`, `@baraka/shared`. |

Other files: `.env.example`, `.env`, `.gitignore`, `.gitattributes`, `.vercelignore`, `.dockerignore`, `docker-compose.yml`, `docker-compose.prod.yml`, `turbo.json`, `package.json`, `package-lock.json`, `pnpm-workspace.yaml`, `apps/*/Dockerfile`, `apps/*/vercel.json`, `apps/backend/api/index.ts` (Vercel serverless).

## 3. Feature details

- **Race-safe stock:** reservation in `prisma.$transaction`; conditional `updateMany({ isActive, quantity>=requested })`; cannot oversell; stock decremented once.
- **Single-use QR:** `BARAKA-<10 uppercase hex>`; transactional `updateMany status != COLLECTED`; `COLLECTED`/`CANCELLED`/`REFUNDED` rejected; wrong business rejected; `Order.paymentStatus=PAID`, `collectedAt=now`.
- **Business status:** only `APPROVED` can list/sell/reserve. `PENDING`/`REJECTED`/inactive/sold-out/expired/pending-business offers blocked. `Offer.findOne` + `ReservationsService` + `OffersService`.
- **Reservation rules:** `CUSTOMER` only; `quantity` int 1..50; `paymentMethod` `ONLINE|CASH_ON_PICKUP`; `pickupEnd>=now`; `user.customer`. `GET /reservations/:id` owner/staff/business/admin; `GET /reservations/my` customer.
- **Auth/security:** `registerSchema` `role=CUSTOMER|BUSINESS` default `CUSTOMER`; `ADMIN` rejected; `P2002`; `z.email`, `z.uuid`, Moroccan phone; `bcrypt` rounds 12; `JWT_SECRET`, `JWT_EXPIRES_IN=7d`; `JwtAuthGuard`; `RolesGuard`; `SAFE_USER_SELECT` (no password); CORS `CORS_ORIGINS`.
- **Map:** `apps/web-customer/src/components/OfferMap.tsx`, `/map`, `leaflet`, `react-leaflet`, OpenStreetMap. `Business.latitude/longitude`. `sizes` for `next/image`.
- **Staff:** `BusinessStaff` `userId` unique; no `role` on `BusinessStaff`; staff user still `UserRole`. Owner-only CRUD; staff QR. (Creating staff does **not** create a new login; user must exist.)
- **Seed scenarios:** `npm run db:seed`. 6 cities, 6 categories, approved/pending/rejected businesses, staff, verified/unverified customers, active/inactive/sold-out/expired/future/started/no-image offers, `PENDING/APPROVED/REJECTED` business offers, reservations `PENDING/CONFIRMED/COLLECTED/CANCELLED/REFUNDED`, `CASH_ON_PICKUP/ONLINE`, `PENDING/PAID/REFUNDED`, `Payment`, `Favorite`, `Notification`, `Review`, `Commission`, `Payout`, `AuditLog`. **Destructive.**
- **i18n/currency:** French, Arabic RTL-ready, `MAD/DH`, `+212`. Cities initially Casablanca/Rabat; seed adds Marrakech/Tanger/Fès/Agadir.

## 4. Local setup

### Prerequisites
Node 22+, npm 11+, Docker + Docker Compose, PostgreSQL 15, Redis 7.

```bash
git clone <your-repo-url> baraka
cd baraka
cp .env.example .env          # Windows PowerShell: Copy-Item .env.example .env
npm install
npm run docker:up             # PostgreSQL + Redis
npm run setup                 # db:generate + db:push + db:seed (DESTRUCTIVE seed)
npm run dev
```

`npm run setup` = `npm run db:generate && npm run db:push && npm run db:seed`. **Stop `npm run dev` / `nest --watch` before `db:generate` on Windows** to avoid `EPERM` renaming `query_engine-windows.dll.node`. `db push` uses `--skip-generate` (`libs/database/prisma-push.mjs`) so `db:push` doesn't generate. `apps/backend` `prebuild` was removed.

### Local URLs
| App | URL |
| --- | --- |
| Customer | http://localhost:3000 (`/map`, `/offers/[id]`, `/orders`, `/login`, `/register`) |
| Business | http://localhost:3002 (`/staff`, `/scan`, `/offers/new`, `/stats`) |
| Admin | http://localhost:3003 |
| API | http://localhost:3001 |
| Swagger | http://localhost:3001/api |

### Demo accounts (all `password123`, seeded)
| Role | Email |
| --- | --- |
| Admin | `admin@baraka.ma` |
| Business approved | `paul.anfa@example.com`, `relais@example.com`, `atlas@example.com`, `hotel@example.com` |
| Business pending | `green@example.com` |
| Business rejected | `rejected@example.com` |
| Staff (`BusinessStaff`, no owned business) | `member@example.com` (Paul) |
| Customer verified | `yassine@example.com`, `salma@example.com`, `omar@example.com`, `suspended@example.com` |
| Customer unverified | `omar@example.com`, `new@example.com`, `suspended@example.com` |
| BusinessStaff + customer | `salma@example.com` (`relais`) |

## 5. Environment variables

Root `.env` is read by API (`['.env','../../.env']`) and Prisma `prisma-push.mjs` + `seed.ts`. Next.js loads app-local `.env*`; `NEXT_PUBLIC_API_URL` is **inlined at build time**. See `.env.example`.

| Variable | Used by | Notes |
| --- | --- | --- |
| `DATABASE_URL` | Prisma/API | Postgres `postgresql://user:pass@host:5432/baraka?schema=public`. |
| `JWT_SECRET` | API | Required; long random production secret. |
| `JWT_EXPIRES_IN` | API | `7d`. |
| `PORT` | API | 3001 (Vercel ignores `listen`). |
| `CORS_ORIGINS` | API | comma-separated prod origins, e.g. `https://shop.example.com,https://partners.example.com,https://admin.example.com`. Local omitted = allow all. |
| `NEXT_PUBLIC_API_URL` | web | Public API URL. **Build-time.** |
| `EXPO_PUBLIC_API_URL` | mobile | `http://10.0.2.2:3001` Android emulator, `http://localhost:3001`, or deployed API. |
| `OBSERVE_APP_KEY`/`OBSERVE_APP_SECRET` | API | optional NestJS Observe. |
| `CMI_MERCHANT_ID`/`CMI_SECRET_KEY` | API | CMI placeholders; `ONLINE` not fully wired. |
| `POSTGRES_USER`/`POSTGRES_PASSWORD`/`POSTGRES_DB` | Compose | `baraka`. |
| `POSTGRES_*`/`NEXT_PUBLIC_API_URL` | Vercel | see §6. |

## 6. Deploy on Vercel

**Important:** Vercel is ideal for the **3 Next.js apps**. The NestJS API needs a **persistent Node server** or a **serverless wrapper**. This repo includes `apps/backend/api/index.ts` + `apps/backend/vercel.json`, but **honest caveat:** `NestFactory.create` + `app.init()` + Express forwarding on Vercel **can work**, yet **`prisma db push`, migrations, seeding, `nest start`, `app.listen`, long-running QR scanner state, `@nestjs/observe`, DB connection pooling, and serverless cold starts are not magically solved**. Prisma on Vercel needs `binaryTargets` (`native`,`debian-openssl-3.0.x`), external pooled Postgres, and `prisma generate`. **You can't guarantee every runtime path on serverless.** Most reliable production split: **3 Next apps on Vercel + backend on Docker/Render/Railway/Fly** (§7). 

No GitHub is required. No git remote is required. This folder can be initialized locally (`git init`) or pushed to GitHub later; `.gitignore`, `.vercelignore`, `.gitattributes` included. **Caveat in this repo:** `apps/web-*` may contain nested `.git`; outer `git add .` can warn "embedded repository". `git rm --cached -r apps/web-admin apps/web-business apps/web-customer` before committing the outer repo, or `git submodule`. Not needed for Vercel CLI `vercel --cwd`. `apps/web-*` nested `.git` doesn't affect Vercel if using `vercel --cwd <app>`. (`apps/web-*` source still deployed.)

### Recommended topology

Create **3 Vercel projects** from same repo (plus optionally **1 backend**):

| Vercel project | Root Directory | `NEXT_PUBLIC_API_URL` |
| --- | --- | --- |
| `baraka-web-customer` | `apps/web-customer` | `https://api.your-domain.com` or Vercel backend URL |
| `baraka-web-business` | `apps/web-business` | same API URL |
| `baraka-web-admin` | `apps/web-admin` | same API URL |
| `baraka-backend` | `apps/backend` | — |

Each app has `vercel.json` (`framework:nextjs`, `installCommand: npm install`, `buildCommand`, `outputDirectory`, `NEXT_PUBLIC_API_URL` `@baraka-api-url`). `NEXT_OUTPUT=standalone` **not** needed; `output:standalone` only when `NEXT_OUTPUT=standalone` (Docker). `turbopack.root` `../..`; monorepo `@shared/*` → `../../libs/shared/src/*`; `@baraka/shared`. `libs/` must be included; `.vercelignore` doesn't ignore it.

### Option A — Vercel CLI, no GitHub / no git push

```bash
npm install -g vercel            # or npx vercel
npx vercel login

# Backend DB first (see §6.3)

# 3 web apps (run from repo root):
npx vercel --cwd apps/web-customer
npx vercel --cwd apps/web-business
npx vercel --cwd apps/web-admin

# Optional backend on Vercel serverless:
npx vercel --cwd apps/backend
```

`vercel.json` `installCommand npm install`. `@vercel/node` included. `vercel env add NEXT_PUBLIC_API_URL production` etc. Vercel "Root Directory" set to `apps/web-customer` / `apps/web-business` / `apps/web-admin` / `apps/backend`. `vercel deploy --prod`. No `git push` required.

### Option B — GitHub (currently not present)

This folder is **not** on GitHub and has no remote. `git init`, `git add`, `git commit`, `git remote add origin <url>`, `git push -u origin main`. Then import repo in Vercel; set Root Directory per project. Rebuild when `NEXT_PUBLIC_API_URL` changes.

### Required Vercel environment variables

**Web (all 3, set for `Production`, `Preview`, `Development`; `NEXT_PUBLIC_API_URL` also `build`):**

```env
NEXT_PUBLIC_API_URL=https://api.example.com   # backend origin, NO trailing slash
```

**Backend (`apps/backend`):**

```env
DATABASE_URL=postgresql://user:pass@host-pooled:5432/baraka?schema=public&sslmode=require
JWT_SECRET=<long-random-secret>
JWT_EXPIRES_IN=7d
CORS_ORIGINS=https://shop.example.com,https://partners.example.com,https://admin.example.com,https://<web-customer>.vercel.app,https://<web-business>.vercel.app,https://<web-admin>.vercel.app
PORT=3001
OBSERVE_APP_KEY=
OBSERVE_APP_SECRET=
CMI_MERCHANT_ID=
CMI_SECRET_KEY=
```

`@database-url`/`@jwt-secret`/`@cors-origins`/`@baraka-api-url` in `vercel.json` are **Vercel secret references**; add `vercel secrets add ...`. Or set env in dashboard. **Production secrets are not in repo.**

### Vercel database / schema

Vercel build cannot create Postgres. Use **Vercel Postgres**, **Neon**, **Supabase**, **RDS**, **CMI external**. `DATABASE_URL` connection-pooled. Redis not currently used by backend code. `@prisma`. Then once:

```bash
npm run db:generate
DATABASE_URL=... npm run db:push     # applies schema, --skip-generate
DATABASE_URL=... npm run db:seed     # DESTRUCTIVE, fresh DB only
```

`db-init` service in Docker runs `prisma db push`, not on Vercel.

### Backend-on-Vercel details (`apps/backend/api/index.ts`)

- `apps/backend/api/index.ts` default handler; `NestFactory.create(AppModule,{instrument:ObserveInstrument})`, `StandardSchemaValidationPipe`, CORS, Swagger `/api`, `app.init()`, caches `app.getHttpAdapter().getInstance()`, forwards `(req,res)`. **No `app.listen`.** `apps/backend/vercel.json` `@vercel/node`, `buildCommand npm run db:generate --workspace @baraka/database && npm run build --workspace backend`, routes `/api/*` and `/*` → `/api/index.ts`. `@vercel/node`. 
- `apps/backend` `start` still `nest start`; `start:prod` `node dist/main.js` for persistent server. 
- **Honest:** Vercel serverless cold starts, function timeouts, no persistent `nest start`, no `app.listen`, `enableShutdownHooks` not on serverless, no long-running `nest start --watch`, `EPERM` not relevant in container. Prisma generated. `@nestjs/observe` `appKey` placeholders. **Not guaranteed.** Prefer persistent backend.

## 7. Production deployment (Docker, self-hosted / not Vercel)

```bash
cp .env.example .env
# fill POSTGRES_*, JWT_SECRET, CORS_ORIGINS, NEXT_PUBLIC_API_URL (public API URL!)
docker compose -f docker-compose.prod.yml up -d --build
```

`docker-compose.prod.yml`: `db` PostgreSQL15 + healthcheck + volume; `redis`; `db-init` `prisma db push` once (**not seed**); `backend` `Dockerfile` `openssl`, `node_modules`, `@prisma`, `DATABASE_URL@db`, `JWT_SECRET:?`, CORS, healthcheck; `web-*` Next standalone. `NEXT_PUBLIC_API_URL` **build arg**; `NEXT_OUTPUT=standalone`. `npm run docker:prod`, `npm run docker:prod:down`. `PORT`. TLS reverse proxy. `apps/*/Dockerfile`. `docker-compose.yml` local `db`/`redis`. No GitHub needed. `EPERM` only Windows local `prisma generate`, not Linux container.

`apps/mobile` not in Docker/Vercel web. EAS `npx expo ...`, `EXPO_PUBLIC_API_URL`. `apps/mobile/app.json`.

## 8. Scripts

```bash
npm run dev                 # turbo run dev
npm run dev:web             # backend + 3 web
npm run build               # turbo build; run npm run db:generate first
npm run lint                # turbo lint
npm test                    # turbo test
npm run typecheck           # turbo typecheck (currently no package tasks; see apps/mobile)
npm run db:generate         # @baraka/database prisma generate
npm run db:push             # @baraka/database node prisma-push.mjs --skip-generate + loads .env
npm run db:seed             # destructive
npm run setup               # generate + push + seed
npm run docker:up|down      # infra
npm run docker:prod         # full Docker prod
npm run docker:prod:down
```

Backend `nest build`, `nest start`, `nest start --watch`, `nest start:prod`, `npx nest build`. Mobile typecheck `apps/mobile/node_modules/.bin/tsc -p apps/mobile/tsconfig.json --noEmit`. 

## 9. Security

- Public register `CUSTOMER`/`BUSINESS`; `ADMIN` never via API; `PENDING` business not selling.
- JWT `@Roles`, `JwtAuthGuard`, `RolesGuard`, ownership + `assertOwnership`, `@Roles('BUSINESS')`, `@Roles('ADMIN')`, `@Roles('CUSTOMER')`, `BusinessStaff`.
- No password in `SAFE_USER_SELECT`. `JWT_SECRET`. Strong `CORS_ORIGINS`. `P2002`. `PENDING`/`REJECTED` blocked. `PATCH` `P2002`.
- `npm audit` reports vulnerabilities; not auto-fixed; `npm audit fix` may break. 
- `CMI` placeholders; `ONLINE` not truly paid; no `Payment` webhook; no `CANCELLED/REFUNDED` transitions. `Payment` schema + seed.
- `suspended@example.com` name doesn't imply backend suspension (no `suspended` column); `isVerified` doesn't block. `ADMIN` can moderate. `isApproved` synced `status==='APPROVED'`.
- `BusinessStaff` can't manage staff/offers/admin. `@Roles`. 
- Don't commit `.env`. `.gitignore`, `.vercelignore`, `.dockerignore`. 
- `npm run db:seed` destructive; never production. 
- NestJS Observe optional; until `OBSERVE_APP_KEY`, no telemetry. 

## 10. Telemetry (optional)

Run `npx @nestjs/observe link` in `apps/backend`, approve in browser, writes `OBSERVE_APP_KEY/OBSERVE_APP_SECRET`. Until then `YOUR_APP_KEY`, no telemetry.

## 11. Known limitations (not claimed “all scenarios”)

- No `CMI` real integration; no `ONLINE` provider webhook; `Payment` exists. `CASH_ON_PICKUP` works. `ONLINE` `PENDING`. 
- `PaymentStatus` `PAID` on `validateQr` regardless payment provider. `Payout`/`Commission` no workflow; `Payment` no `REFUNDED` transition. 
- No `CANCELLED`/`REFUNDED` endpoint; `OrderStatus` seeded; `REFUNDED` payment no workflow. 
- `Favorite` schema + UI local; no `/favorites` API. `Notification` schema + seed; no notifications API. `Review` no public create; admin `GET`. `AuditLog` seed. 
- `BusinessStaff` no `role` field; no `suspended`; `isVerified` no restriction; `member` `BUSINESS` role no owned business + `user.staff`. 
- `@Roles` staff can't edit offers; `@Get('staff')` staff can list; staff-management owner-only. `@Roles('CUSTOMER')`. 
- `Order.paymentMethod ONLINE` no `CMI`. `CMI_MERCHANT_ID/SECRET`. `@vercel` not proven end-to-end; `apps/backend` persistent recommended. 
- `npm run typecheck` no tasks; mobile TS nested. Root `npx tsc` TS6 vs mobile TS5.3.3. `apps/web-*` nested `.git`. 
- `apps/web-*` `/orders` favorite local; `web-business` `@PATCH` no business profile editing; `Business.latitude/longitude` seeded but not `OfferForm`. `@map`. 
- `EPERM` Windows when `prisma generate` while `nest --watch`. `prebuild` removed. 
- No guarantee “all scenarios.” 

## 12. License

Proprietary — Baraka Startup Project.
