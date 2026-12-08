# The API, and the one-off migrate step (target "migrate"). Build from the repo root:
#   docker build -f infrastructure/docker/api.Dockerfile --target runtime -t deski-api .
#   docker build -f infrastructure/docker/api.Dockerfile --target migrate -t deski-api-migrate .

# What the shipped images start from: Debian's security fixes since the Node
# image was published, and no package managers (npm, Yarn, Corepack). The apps
# never install anything at runtime, and those tools bundle their own packages.
FROM node:24.20.0-trixie-slim AS run-base
RUN apt-get update && apt-get upgrade -y && rm -rf /var/lib/apt/lists/* \
    && rm -rf /usr/local/lib/node_modules /opt/yarn-* \
    && cd /usr/local/bin && rm -f npm npx corepack yarn yarnpkg

# Build tooling only; never shipped.
FROM node:24.20.0-trixie-slim AS base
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

# Production dependencies only, in a folder of their own. The Prisma CLI is one
# of them (migrations run in production); pnpm also links TypeScript and React,
# its optional peers, because the workspace has them. Neither is ever used.
FROM build AS prod-deps
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm --filter @deski/api deploy --legacy --prod --ignore-scripts /out \
    && cd /out/node_modules/.pnpm \
    && find . -path '*/node_modules/typescript' -type l -delete \
    && rm -rf typescript@* @typescript+* react@* react-dom@* @radix-ui+*
# The migrate step keeps the CLI, plus the schema engine `prisma generate`
# downloaded above (install scripts are off, so the deploy copy has none). The
# API drops the CLI and what only it uses (Studio, an embedded Postgres).
RUN cp -a /out /migrate \
    && cp /repo/node_modules/.pnpm/@prisma+engines@*/node_modules/@prisma/engines/schema-engine-* \
        /migrate/node_modules/.pnpm/@prisma+engines@*/node_modules/@prisma/engines/ \
    && cd /out/node_modules \
    && rm -f prisma .pnpm/@prisma+client@*/node_modules/prisma \
    && cd .pnpm \
    && rm -rf prisma@* @prisma+studio-core@* @prisma+dev@* @prisma+config@* @electric-sql+* \
        effect@* elkjs@* remeda@*

# `prisma migrate deploy`: run once per release, before the new API starts.
FROM run-base AS migrate
ENV NODE_ENV=production
WORKDIR /app
COPY --from=prod-deps --chown=root:root /migrate/package.json ./package.json
COPY --from=prod-deps --chown=root:root /migrate/node_modules ./node_modules
COPY --chown=root:root apps/api/prisma.config.ts ./
COPY --chown=root:root apps/api/prisma ./prisma
USER node
CMD ["node", "node_modules/prisma/build/index.js", "migrate", "deploy"]

FROM run-base AS runtime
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
