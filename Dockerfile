# The portfolio site as a Next.js standalone server: the second container of the Blog Writer
# container app, listening on 127.0.0.1:3000 behind Blog Writer's gateway (README.md, Deployment).
#
#   az acr build --registry <registry> --image portfolio:<tag> .
#
# No secrets go in: blog data is read at runtime with the container app's managed identity.

# node:24-bookworm-slim, pinned (multi-platform index digest). Update both together.
ARG NODE_IMAGE=node:24-bookworm-slim@sha256:873f586f3794f52281bd039bf02c048a0be08fde619338f9941bad1eb6b34530

FROM ${NODE_IMAGE} AS build
# prebuild renders SVG text into the OG image and icons (font-family Arial): without fonts the
# slim image draws empty boxes. Liberation Sans is metric-compatible with Arial.
RUN apt-get update \
  && apt-get install -y --no-install-recommends fontconfig fonts-liberation \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .
# Inlined into the pages at build time (canonical URLs, sitemap, Open Graph).
ARG NEXT_PUBLIC_SITE_URL=https://jatinmadan.com
ENV NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL}
# Analytics and search-console verification, also inlined at build time: setting them on the running
# container changes nothing. Empty (the default) leaves them out of the pages.
ARG NEXT_PUBLIC_GA_MEASUREMENT_ID=
ARG NEXT_PUBLIC_CLARITY_PROJECT_ID=
ARG NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=
ARG NEXT_PUBLIC_BING_SITE_VERIFICATION=
ENV NEXT_PUBLIC_GA_MEASUREMENT_ID=${NEXT_PUBLIC_GA_MEASUREMENT_ID} \
    NEXT_PUBLIC_CLARITY_PROJECT_ID=${NEXT_PUBLIC_CLARITY_PROJECT_ID} \
    NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=${NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION} \
    NEXT_PUBLIC_BING_SITE_VERIFICATION=${NEXT_PUBLIC_BING_SITE_VERIFICATION}
# prebuild renders the OG images; `next build` needs no Azure access.
RUN npm run build

FROM ${NODE_IMAGE} AS runtime
RUN apt-get update \
  && apt-get install -y --no-install-recommends tini \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app
# The container gets 0.5 GiB. Without a cap V8 grows the heap lazily under load (RSS peaked at
# ~400 MB in a local burst test, ~290 MB with a 192 MB cap); 256 MB keeps it well inside.
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    NODE_OPTIONS=--max-old-space-size=256 \
    PORTFOLIO_BIND=127.0.0.1 \
    PORT=3000

# Owned by root, read-only for the server: nothing is written at runtime.
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
COPY start.mjs ./

USER node
EXPOSE 3000
ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["node", "start.mjs"]
