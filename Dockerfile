# syntax=docker/dockerfile:1

# ---- deps: install dependencies, building the better-sqlite3 native module ----
FROM node:24-bookworm-slim AS deps
WORKDIR /app
# Build tools in case better-sqlite3 has no prebuilt binary for this platform.
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
RUN npm ci

# ---- builder: create the production build (Next.js standalone output) ----
FROM node:24-bookworm-slim AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build
# better-sqlite3 is externalized (serverComponentsExternalPackages). Next usually
# traces the native module into the standalone output; if it ever does not, copy
# the whole package in, and fail the build if the binary is still missing.
RUN if ! find .next/standalone/node_modules/better-sqlite3 -name "*.node" 2>/dev/null | grep -q .; then \
      rm -rf .next/standalone/node_modules/better-sqlite3 \
      && cp -a node_modules/better-sqlite3 .next/standalone/node_modules/better-sqlite3; \
    fi \
  && find .next/standalone/node_modules/better-sqlite3 -name "*.node" | grep -q .

# ---- runner: small runtime image ----
FROM node:24-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production \
  PORT=3000 \
  HOSTNAME=0.0.0.0 \
  WAITLIST_DB_PATH=/app/data/waitlist.db

# The base image already provides an unprivileged "node" user (uid/gid 1000).
RUN mkdir -p /app/data && chown -R node:node /app/data

COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public
# CSV export inside the container: docker exec <container> node scripts/export-waitlist.mjs
COPY --from=builder --chown=node:node /app/scripts/export-waitlist.mjs ./scripts/export-waitlist.mjs

USER node
EXPOSE 3000
VOLUME ["/app/data"]

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/api/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "server.js"]
