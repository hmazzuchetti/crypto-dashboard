# ============================================
# Stage 1: Base image
# ============================================
FROM node:20-alpine AS base
RUN corepack enable
WORKDIR /app

# ============================================
# Stage 2: Install dependencies
# ============================================
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY apps/backend/package.json ./apps/backend/
COPY apps/frontend/package.json ./apps/frontend/
COPY packages/shared-types/package.json ./packages/shared-types/
RUN pnpm install --frozen-lockfile

# ============================================
# Stage 3: Build all packages
# ============================================
FROM deps AS build
COPY . .
RUN pnpm build

# ============================================
# Stage 4: Backend production
# ============================================
FROM base AS backend
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/apps/backend/node_modules ./apps/backend/node_modules
COPY --from=build /app/apps/backend/dist ./apps/backend/dist
COPY --from=build /app/apps/backend/package.json ./apps/backend/
COPY --from=build /app/packages/shared-types ./packages/shared-types
COPY --from=build /app/package.json ./
COPY --from=build /app/pnpm-workspace.yaml ./

RUN mkdir -p /app/apps/backend/data

EXPOSE 3001

CMD ["node", "apps/backend/dist/main.js"]

# ============================================
# Stage 5: Frontend production (nginx)
# ============================================
FROM nginx:alpine AS frontend
COPY --from=build /app/apps/frontend/dist /usr/share/nginx/html
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
