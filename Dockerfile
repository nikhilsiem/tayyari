# syntax=docker/dockerfile:1
# Brightor (Vigya) — production image. `docker compose up` builds this and serves on :3000.
# Starts with no .env at all: without keys the app runs its free in-browser fallbacks and shows a
# "key not set" banner. Note: next/font downloads Google Fonts at build time, so the build needs internet.
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=secret,id=ca,required=false NODE_EXTRA_CA_CERTS=/run/secrets/ca npm ci --no-audit --no-fund --loglevel=error

FROM node:22-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 NEXT_OUTPUT=standalone
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Build-time public flags (optional); everything secret is read at runtime.
ARG NEXT_PUBLIC_AVATAR=canvas
ARG NEXT_PUBLIC_VOICE_ACK=1
ARG NEXT_PUBLIC_STREAMING_STT=
ENV NEXT_PUBLIC_AVATAR=$NEXT_PUBLIC_AVATAR NEXT_PUBLIC_VOICE_ACK=$NEXT_PUBLIC_VOICE_ACK NEXT_PUBLIC_STREAMING_STT=$NEXT_PUBLIC_STREAMING_STT
# The optional "ca" secret only matters behind a TLS-intercepting proxy; normal builds ignore it.
RUN --mount=type=secret,id=ca,required=false NODE_EXTRA_CA_CERTS=/run/secrets/ca npm run build

FROM node:22-alpine AS run
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
# Standalone server: only the traced node_modules, plus static assets and the curriculum JSON read at runtime.
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/content ./content
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD wget -qO- http://127.0.0.1:3000/api/config >/dev/null || exit 1
CMD ["node", "server.js"]
