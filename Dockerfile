FROM node:24-bookworm-slim AS build
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends git ca-certificates \
    && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
# A-Frame's pinned transitive dependency uses an SSH URL. Fetch the same commit over HTTPS.
RUN git config --global --add url."https://github.com/".insteadOf "ssh://git@github.com/" \
    && git config --global --add url."https://github.com/".insteadOf "git@github.com:" \
    && npm ci --no-audit --no-fund
COPY tsconfig.json vite.config.ts tailwind.config.ts postcss.config.js ./
COPY client ./client
COPY server ./server
COPY shared ./shared
COPY attached_assets ./attached_assets
RUN npm run build

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production PORT=8080
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./
COPY migrations ./migrations
USER node
EXPOSE 8080
CMD ["node", "dist/index.js"]
