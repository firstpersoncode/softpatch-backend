FROM node:18-alpine AS base

RUN apk add --no-cache libc6-compat

FROM base AS deps
WORKDIR /deps

COPY . .
RUN npm ci

FROM base AS builder
WORKDIR /builder

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nestjs

COPY . .
COPY --chown=nestjs:nodejs --from=deps /deps/node_modules ./node_modules
RUN npm run build

FROM base AS runner
WORKDIR /runner

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nestjs

COPY --chown=nestjs:nodejs --from=builder /builder/node_modules ./node_modules
COPY --chown=nestjs:nodejs --from=builder /builder/dist ./dist
# COPY --chown=nestjs:nodejs --from=builder /builder/.env ./

ENV NODE_ENV production

ENV NODE_OPTIONS="--max-old-space-size=1024 --max-semi-space-size=128"

EXPOSE 8000

ENV PORT 8000

ENV HOSTNAME "0.0.0.0"

USER nestjs

# CMD ["node", "dist/src/main.js"]