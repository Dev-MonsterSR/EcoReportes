# Multi-stage production build for EcoReportes Backend
FROM node:20-alpine AS builder

WORKDIR /app

# Install build dependencies for native modules (sharp, bcrypt)
RUN apk add --no-cache python3 make g++

COPY package*.json ./
RUN npm ci

COPY tsconfig*.json nest-cli.json ./
COPY src/ ./src/

RUN npm run build

# Production runtime stage
FROM node:20-alpine AS runner

WORKDIR /app

RUN apk add --no-cache vips-dev

COPY package*.json ./
RUN npm ci --only=production && npm cache clean --force

COPY --from=builder /app/dist ./dist
COPY src/database/migrations ./src/database/migrations

# Create uploads and frontend directories
RUN mkdir -p uploads frontend/dist && chown -R node:node /app

USER node

EXPOSE 3000

CMD ["node", "dist/main.js"]
