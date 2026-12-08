# The API, and the one-off migrate step (target "migrate"). Build from the repo root:
#   docker build -f infrastructure/docker/api.Dockerfile --target runtime -t deski-api .
#   docker build -f infrastructure/docker/api.Dockerfile --target migrate -t deski-api-migrate .

FROM node:24.20.0-bookworm-slim AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH CI=true
RUN corepack enable
WORKDIR /repo

# Every dependency (dev included), the Prisma client, then the compiled API.
FROM base AS build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/config/package.json packages/config/
COPY apps/api/package.json apps/api/
# Scripts off: the Prisma client is generated below, once the schema is copied.
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile --ignore-scripts --filter @deski/api... --filter .
COPY packages/config packages/config
COPY apps/api apps/api
RUN pnpm --filter @deski/api exec prisma generate \
    && pnpm --filter @deski/api build

# Production dependencies only, in a folder of their own.
FROM build AS prod-deps
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm --filter @deski/api deploy --legacy --prod --ignore-scripts /out
# @prisma/client lists the Prisma CLI and TypeScript as optional peers, and
# pnpm links them because the workspace has them. The running API needs
# neither: dropping them (and what only they use: Studio, an embedded Postgres,
# React) halves the image and what a vulnerability scan has to cover.
RUN cd /out/node_modules/.pnpm \
    && rm -f @prisma+client@*/node_modules/prisma @prisma+client@*/node_modules/typescript \
    && rm -rf prisma@* @prisma+studio-core@* @prisma+dev@* @prisma+config@* @electric-sql+* \
        typescript@* @typescript+* effect@* elkjs@* remeda@* react@* react-dom@* @radix-ui+*

# `prisma migrate deploy` needs the Prisma CLI (a dev dependency), so it gets
# its own image. Run once per release, before the new API starts.
FROM build AS migrate
ENV NODE_ENV=production
WORKDIR /repo/apps/api
USER node
CMD ["node_modules/.bin/prisma", "migrate", "deploy"]

FROM node:24.20.0-bookworm-slim AS runtime
ENV NODE_ENV=production PORT=4000
WORKDIR /app
COPY --from=prod-deps --chown=root:root /out/package.json ./package.json
COPY --from=prod-deps --chown=root:root /out/node_modules ./node_modules
COPY --from=build --chown=root:root /repo/apps/api/dist ./dist
# Files owned by root, process run as node: the app cannot change its own code.
USER node
EXPOSE 4000
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=3 \
    CMD ["node", "-e", "fetch('http://127.0.0.1:4000/health/ready').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["node", "dist/server.js"]
