# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# Baraka business web app (Next.js)
# Build from the repository root:
#   docker build -f apps/web-business/Dockerfile -t baraka-web-business .
# ---------------------------------------------------------------------------

FROM node:22-bookworm-slim AS deps
WORKDIR /app

COPY package.json package-lock.json ./
COPY apps/backend/package.json apps/backend/
COPY apps/web-customer/package.json apps/web-customer/
COPY apps/web-business/package.json apps/web-business/
COPY apps/web-admin/package.json apps/web-admin/
COPY apps/mobile/package.json apps/mobile/
COPY libs/database/package.json libs/database/
COPY libs/shared/package.json libs/shared/

RUN npm install -g npm@11.6.2
RUN npm install --no-audit --no-fund
RUN npm install --no-save lightningcss-linux-x64-gnu@1.32.0 @tailwindcss/oxide-linux-x64-gnu@4.3.3

FROM deps AS build
WORKDIR /app

# NEXT_PUBLIC_* values are inlined at build time.
ARG NEXT_PUBLIC_API_URL=http://localhost:3001
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_OUTPUT=standalone

COPY . .
RUN npm run build --workspace web-business

FROM node:22-bookworm-slim AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3002
ENV HOSTNAME=0.0.0.0

COPY --from=build /app/apps/web-business/.next/standalone ./
COPY --from=build /app/apps/web-business/.next/static ./apps/web-business/.next/static
COPY --from=build /app/apps/web-business/public ./apps/web-business/public

EXPOSE 3002

CMD ["node", "apps/web-business/server.js"]
