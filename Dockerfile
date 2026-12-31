# SPDX-License-Identifier: Apache-2.0
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build
FROM node:24-alpine
LABEL org.opencontainers.image.title="Ledgink" \
      org.opencontainers.image.description="Double-entry books in permanent ink. Global local-first open-source accounting." \
      org.opencontainers.image.licenses="Apache-2.0" \
      org.opencontainers.image.source="https://github.com/InamAliSher/ledgink"
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && mkdir -p /data && chown node:node /data
COPY --from=build /app/dist ./dist
COPY server ./server
COPY LICENSE NOTICE THIRD_PARTY_NOTICES.md ./
ENV PORT=8080 LEDGINK_DB=/data/ledgink.db
VOLUME ["/data"]
EXPOSE 8080
USER node
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/api/health || exit 1
CMD ["node", "server/index.mjs"]
