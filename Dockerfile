# One image = website + API.  Stage 1 builds React, stage 2 runs Express which serves the built site.
FROM node:22-alpine AS web
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend ./
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=4000
COPY backend/package*.json backend/
RUN cd backend && npm ci --omit=dev
COPY backend backend
COPY data/recipes.json data/recipes.json
COPY frontend/public/ingredients/index.json frontend/public/ingredients/index.json
COPY --from=web /app/frontend/dist frontend/dist
WORKDIR /app/backend
EXPOSE 4000
CMD ["sh", "-c", "node src/seed.js --if-empty && node src/server.js"]
