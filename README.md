# Baraka - Moroccan Food Surplus Marketplace

Baraka is a food-tech platform for the Moroccan market. Restaurants, bakeries and
grocery stores publish surprise bags of unsold food at a discount, and customers
reserve them, pay in app or on pickup, and collect with a QR code.

## Project Structure

This is an npm-workspaces monorepo orchestrated by Turbo:

| Path | Description |
| --- | --- |
| `apps/backend` | NestJS 12 API (Prisma, PostgreSQL, JWT auth). |
| `apps/web-customer` | Next.js 16 storefront for customers (port 3000). |
| `apps/web-business` | Next.js 16 partner dashboard: offers, staff, QR scanner, stats (port 3002). |
| `apps/web-admin` | Next.js 16 super-admin dashboard: partners, customers, orders, moderation, cities, finances, reviews (port 3003). |
| `apps/mobile` | Expo / React Native customer app (Android & iOS). |
| `libs/database` | Prisma schema, migrations/seed and the generated client. |
| `libs/shared` | Shared TypeScript API clients and session helpers. |

## Tech Stack

- **Frontend:** Next.js 16 (App Router, Cache Components, Turbopack), React 19, Tailwind CSS 4, Lucide, Framer Motion, Recharts.
- **Mobile:** React Native, Expo 51, React Navigation.
- **Backend:** Node.js, NestJS 12, Zod validation (`StandardSchemaValidationPipe`), Passport JWT.
- **Database:** PostgreSQL 15, Prisma 6.
- **Infrastructure:** Docker, Docker Compose, TurboRepo.

## Prerequisites

- Node.js 22+ and npm 11+
- Docker and Docker Compose (for PostgreSQL & Redis)

## Local Setup

1. Create the environment file from the template and fill in real values:

   ```bash
   cp .env.example .env
   # Windows PowerShell: Copy-Item .env.example .env
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Start PostgreSQL and Redis:

   ```bash
   npm run docker:up
   ```

4. Generate the Prisma client, push the schema and seed demo data:

   ```bash
   npm run setup
   ```

5. Start every app in development mode:

   ```bash
   npm run dev
   ```

| App | URL |
| --- | --- |
| Customer storefront | http://localhost:3000 |
| Business dashboard | http://localhost:3002 |
| Admin dashboard | http://localhost:3003 |
| API | http://localhost:3001 |
| Swagger docs | http://localhost:3001/api |

## Demo Accounts

All seeded accounts use the password `password123`.

| Role | Email |
| --- | --- |
| Admin | `admin@baraka.ma` |
| Business (approved) | `paul.anfa@example.com` |
| Business (approved) | `relais@example.com` |
| Business (pending) | `green@example.com` |
| Customer | `yassine@example.com` |
| Customer | `salma@example.com` |

> The seed script **deletes and recreates all data**. Never run it against a
> database that holds real data.

## Environment Variables

See `.env.example` for the full list and defaults.

| Variable | Used by | Description |
| --- | --- | --- |
| `DATABASE_URL` | API / Prisma | PostgreSQL connection string. |
| `JWT_SECRET` | API | Secret used to sign JWTs. Use a long random value in production. |
| `JWT_EXPIRES_IN` | API | Token lifetime (default `7d`). |
| `PORT` | API | HTTP port (default `3001`). |
| `CORS_ORIGINS` | API | Comma-separated allowed browser origins. |
| `NEXT_PUBLIC_API_URL` | Web apps | Public API base URL, **inlined at build time**. |
| `EXPO_PUBLIC_API_URL` | Mobile | API base URL for the Expo app. |
| `OBSERVE_APP_KEY` / `OBSERVE_APP_SECRET` | API | Optional NestJS Observe telemetry keys. |
| `CMI_MERCHANT_ID` / `CMI_SECRET_KEY` | API | Optional CMI payment gateway credentials. |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | Compose | Database credentials for the Docker stack. |

The API reads the root `.env` (`['.env', '../../.env']`). Next.js only loads
`.env*` files from each app directory, so `NEXT_PUBLIC_API_URL` is passed to the
Docker build as a build argument. For local development the apps fall back to
`http://localhost:3001`.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Run every app in watch mode. |
| `npm run dev:web` | Run API + the three web apps only. |
| `npm run build` | Build all apps. |
| `npm run lint` | Lint all apps. |
| `npm test` | Run the test suites. |
| `npm run typecheck` | Type-check all apps. |
| `npm run db:generate` | Generate the Prisma client. |
| `npm run db:push` | Push the Prisma schema to the database. |
| `npm run db:seed` | Seed demo data (destructive). |
| `npm run setup` | Generate, push and seed. |
| `npm run docker:up` / `docker:down` | Start/stop PostgreSQL & Redis. |

## Production Deployment (Docker)

The production stack builds the API and all three web apps and runs them behind
Docker Compose.

1. Prepare `.env` with production values. At minimum:

   ```env
   POSTGRES_USER=baraka
   POSTGRES_PASSWORD=<strong-password>
   POSTGRES_DB=baraka
   JWT_SECRET=<long-random-secret>
   CORS_ORIGINS=https://shop.example.com,https://partners.example.com,https://admin.example.com
   NEXT_PUBLIC_API_URL=https://api.example.com
   ```

2. Build and start everything:

   ```bash
   npm run docker:prod
   ```

   Or manually:

   ```bash
   docker compose -f docker-compose.prod.yml up -d --build
   ```

3. Check status and logs:

   ```bash
   docker compose -f docker-compose.prod.yml ps
   docker compose -f docker-compose.prod.yml logs -f backend
   ```

4. Stop the stack:

   ```bash
   npm run docker:prod:down
   ```

Services:

| Service | Port | Notes |
| --- | --- | --- |
| `db` | internal | PostgreSQL 15 with a persistent volume. |
| `redis` | internal | Redis 7 with a persistent volume. |
| `db-init` | - | Runs `prisma db push` once per deploy, then exits. |
| `backend` | 3001 | NestJS API; waits for a healthy database and schema. |
| `web-customer` | 3000 | Customer storefront. |
| `web-business` | 3002 | Business dashboard. |
| `web-admin` | 3003 | Admin dashboard. |

Notes:

- `NEXT_PUBLIC_API_URL` is baked into the browser bundles. Rebuild the web
  images whenever it changes.
- Put a reverse proxy (nginx, Caddy, a cloud load balancer) in front of the
  services for TLS termination. Point each hostname at the corresponding port.
- The `db-init` service never seeds data. To seed a **fresh** environment only:

  ```bash
  docker compose -f docker-compose.prod.yml run --rm db-init \
    sh -c "npm run db:push --workspace @baraka/database && npm run db:seed --workspace @baraka/database"
  ```

## Mobile App

The Expo app lives in `apps/mobile` and talks directly to the API.

```bash
npm run dev --workspace baraka-mobile
```

Set `EXPO_PUBLIC_API_URL` to a URL reachable from the device. Without it the app
uses `http://10.0.2.2:3001` on the Android emulator and `http://localhost:3001`
elsewhere. For a physical device, use your machine's LAN IP or the deployed API
URL. Build profiles live in `apps/mobile/app.json`.

## Security

- Registration only accepts `CUSTOMER` and `BUSINESS`; admin accounts are created
  by seeding or directly in the database.
- Every business/admin endpoint is protected by JWT auth plus role guards.
- Offer and reservation mutations verify resource ownership and business status.
- QR codes are single-use; validating the same reservation twice fails.
- Always set a strong `JWT_SECRET` and a strict `CORS_ORIGINS` list in production.

## Telemetry (Optional)

The API ships with NestJS Observe. Until `OBSERVE_APP_KEY` is set no telemetry is
sent. To enable it, run `npx @nestjs/observe link` inside `apps/backend` and
approve the code in the browser; the command writes the key pair into `.env`.

## License

Proprietary - Baraka Startup Project.
