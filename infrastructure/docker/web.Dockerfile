# The web app (shop and dashboard), as a Next.js standalone server. Build from the repo root:
#   docker build -f infrastructure/docker/web.Dockerfile \
#     --build-arg NEXT_PUBLIC_API_URL=https://api.example.com -t deski-web .
# The API address is written into the browser code at build time, so each
# environment (test, production) needs its own build.

# What the shipped images start from: Debian's security fixes since the Node
# image was published, and no package managers (npm, Yarn, Corepack). The apps
# never install anything at runtime, and those tools bundle their own packages.
FROM node:24.20.0-trixie-slim AS run-base
RUN apt-get update && apt-get upgrade -y && rm -rf /var/lib/apt/lists/* \
    && rm -rf /usr/local/lib/node_modules /opt/yarn-* \
    && cd /usr/local/bin && rm -f npm npx corepack yarn yarnpkg

# Build tooling only; never shipped.
FROM node:24.20.0-trixie-slim AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH CI=true NEXT_TELEMETRY_DISABLED=1
RUN corepack enable
WORKDIR /repo

FROM base AS build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/config/package.json packages/config/
COPY apps/web/package.json apps/web/
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile --ignore-scripts --filter @deski/web... --filter .
COPY packages/config packages/config
COPY apps/web apps/web
ARG NEXT_PUBLIC_API_URL
RUN test -n "$NEXT_PUBLIC_API_URL" || (echo "NEXT_PUBLIC_API_URL build arg is required" && exit 1)
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL NEXT_OUTPUT=standalone NODE_ENV=production
RUN pnpm --filter @deski/web build \
    && cp -r apps/web/public apps/web/.next/standalone/apps/web/public \
    && cp -r apps/web/.next/static apps/web/.next/standalone/apps/web/.next/static

FROM run-base AS runtime
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
WORKDIR /app
# Files owned by root, process run as node: the app cannot change its own code.
COPY --from=build --chown=root:root /repo/apps/web/.next/standalone ./
# The only place Next writes (its page and fetch cache); a tmpfs in production.
RUN mkdir -p apps/web/.next/cache && chown node:node apps/web/.next/cache
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=3 \
    CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["node", "apps/web/server.js"]
