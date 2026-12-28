
# Stage 1: Build Site
FROM node:20-alpine AS site-build
WORKDIR /app

COPY site/package*.json ./
RUN npm install --no-audit --no-fund

COPY site/ ./
RUN npm run build


# Stage 2: Build Admin
FROM node:20-alpine AS admin-build
WORKDIR /app

COPY admin/package*.json ./
RUN npm install --no-audit --no-fund

COPY admin/ ./
ENV VITE_BASE=/admin/
RUN npm run build


# Stage 3: Production Backend
FROM node:20-alpine AS production
WORKDIR /app/backend

COPY backend/package*.json ./
RUN npm install --omit=dev --no-audit --no-fund

COPY backend/src ./src

COPY --from=site-build /app/dist /app/site/dist
COPY --from=admin-build /app/dist /app/admin/dist
COPY web /app/web

RUN mkdir -p /app/backend/data /app/backend/uploads \
    && chown -R node:node /app/backend

ENV NODE_ENV=production \
    PORT=3000 \
    DATA_FILE=/app/backend/data/db.json \
    SITE_DIR=/app/site/dist \
    ADMIN_DIR=/app/admin/dist \
    PUBLIC_DIR=/app/web \
    UPLOAD_DIR=/app/backend/uploads

USER node

EXPOSE 3000

VOLUME ["/app/backend/data", "/app/backend/uploads"]

CMD ["node", "src/server.js"]
