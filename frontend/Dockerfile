# =============================================================================
# ECOREPORTES FRONTEND WEB - DOCKERFILE (NO NGINX - NODE.JS SERVE RUNNER)
# =============================================================================
FROM node:18-alpine AS builder
WORKDIR /app

# Copiar manifiestos e instalar dependencias
COPY package*.json ./
RUN npm install

# Copiar código fuente y compilar bundle Vite
COPY . .
RUN npm run build

# Etapa final: Servidor Node.js ligero (sin NGINX)
FROM node:18-alpine AS runner
WORKDIR /app

# Instalar 'serve' globalmente para servir la SPA estática
RUN npm install -g serve

# Copiar únicamente los estáticos compilados
COPY --from=builder /app/dist ./dist

# Puerto 3006 expuesto para la aplicación web
EXPOSE 3006

# Ejecutar con serve en modo SPA (-s) escuchando en todas las interfaces (-l 3006)
CMD ["serve", "-s", "dist", "-l", "3006"]
