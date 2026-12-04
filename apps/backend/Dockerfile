# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# Baraka API (NestJS + Prisma)
# Build from the repository root:
#   docker build -f apps/backend/Dockerfile -t baraka-api .
# ---------------------------------------------------------------------------

FROM node:22-bookworm-slim AS deps
WORKDIR /app

# Install every workspace manifest so `npm ci` matches the root lockfile.
COPY package.json package-lock.json ./
COPY apps/backend/package.json apps/backend/
COPY apps/web-customer/package.json apps/web-customer/
COPY apps/web-business/package.json apps/web-business/
COPY apps/web-admin/package.json apps/web-admin/
COPY apps/mobile/package.json apps/mobile/
COPY libs/database/package.json libs/database/
COPY libs/shared/package.json libs/shared/

RUN npm install -g npm@11.6.2
RUN npm ci

FROM deps AS build
WORKDIR /app

COPY . .

# Generates the Prisma client into node_modules from libs/database/prisma.
RUN npm run db:generate
RUN npm run build --workspace backend

FROM node:22-bookworm-slim AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3001

# Prisma needs OpenSSL at runtime on Debian slim.
RUN apt-get update -y \
  && apt-get install -y --no-install-recommends openssl \
  && rm -rf /var/lib/apt/lists/* \
  && npm install -g npm@11.6.2

# The compiled server plus the dependencies (including the generated Prisma
# client, the Prisma CLI and tsx used by the optional `db-init` service).
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/apps/backend/package.json ./apps/backend/package.json
COPY --from=build /app/apps/backend/dist ./apps/backend/dist
COPY --from=build /app/libs/database ./libs/database

EXPOSE 3001

CMD ["node", "apps/backend/dist/main.js"]
