# LernSchwarm: Next.js (standalone) + Prisma/SQLite + Claude Code CLI
FROM node:22-bookworm-slim AS base
ENV NEXT_TELEMETRY_DISABLED=1

# 1) Abhängigkeiten
FROM base AS deps
WORKDIR /app
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
RUN npm ci --no-audit --no-fund

# 2) App bauen
FROM base AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate && npm run build

# 3) Prisma-CLI nur für Migrationen
FROM base AS migrate
WORKDIR /migrate
RUN npm init -y >/dev/null && npm install prisma@7.10.1 --no-audit --no-fund

# 4) Laufzeit
FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    DATA_DIR=/data \
    DATABASE_URL=file:/data/lernschwarm.db \
    DISABLE_AUTOUPDATER=1

# Claude Code CLI global installieren
RUN npm install -g @anthropic-ai/claude-code --no-audit --no-fund && npm cache clean --force \
    && claude --version

# Nicht-root-User
RUN useradd -m -u 1001 app && mkdir -p /data && chown app:app /data

COPY --from=migrate /migrate/node_modules /migrate/node_modules
COPY prisma /migrate/prisma
COPY docker/prisma.config.mjs /migrate/prisma.config.mjs
COPY --from=build --chown=app:app /app/.next/standalone ./
COPY --from=build --chown=app:app /app/.next/static ./.next/static
COPY --from=build --chown=app:app /app/public ./public
COPY docker/entrypoint.sh /entrypoint.sh


VOLUME ["/data"]
EXPOSE 3000
ENTRYPOINT ["/entrypoint.sh"]
