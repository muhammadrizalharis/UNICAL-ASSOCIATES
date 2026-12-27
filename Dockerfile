FROM node:24-bookworm-slim AS web
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-fund --no-audit
COPY shared ./shared
COPY web/index.html web/tsconfig.json web/vite.config.js ./web/
COPY web/public ./web/public
COPY web/src ./web/src
RUN npm run build

# Server hanya memakai pustaka bawaan Node, jadi tidak ada node_modules di image akhir.
FROM node:24-bookworm-slim
WORKDIR /app
COPY package.json ./
COPY shared ./shared
COPY server/src ./server/src
COPY --from=web /app/web/dist ./web/dist
RUN mkdir /data && chown 1000:1000 /data
USER 1000:1000
# Di dalam container semua antarmuka didengarkan. Yang membatasinya ke 127.0.0.1 adalah compose.yaml.
ENV LISTEN_ADDRESS=0.0.0.0 NODE_ENV=production NODE_OPTIONS=--disable-warning=ExperimentalWarning DATABASE_PATH=/data/unical.db
EXPOSE 8000
HEALTHCHECK --interval=5s --timeout=3s CMD ["node", "-e", "fetch('http://127.0.0.1:8000/api/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "server/src/main.ts"]
