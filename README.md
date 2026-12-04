# 🌿 EcoReportes - Backend Central y Motor Geoespacial PostGIS
> **Plataforma SaaS B2G (Business-to-Government) para Gestión de Denuncias Ambientales y Despacho Operativo SEGAT.**

![EcoReportes Palette](https://img.shields.io/badge/EcoReportes-Blanco%20y%20Verde-059669?style=for-the-badge)
![NestJS](https://img.shields.io/badge/Framework-NestJS%20TypeScript-E0234E?style=for-the-badge&logo=nestjs)
![PostGIS](https://img.shields.io/badge/GIS-PostgreSQL%20%2B%20PostGIS-336791?style=for-the-badge&logo=postgresql)
![Docker](https://img.shields.io/badge/Docker-Compose%20(Sin%20Nginx)-2496ED?style=for-the-badge&logo=docker)
![Swagger](https://img.shields.io/badge/API%20Docs-Swagger%20OpenAPI-85EA2D?style=for-the-badge&logo=swagger)

---

## 📌 Tabla de Contenidos
1. [Resumen Ejecutivo y Arquitectura](#-1-resumen-ejecutivo-y-arquitectura)
2. [Matriz de Roles y Aislamiento Multi-Tenant](#-2-matriz-de-roles-y-aislamiento-multi-tenant)
3. [Motor Geoespacial PostGIS (Reglas Críticas de Negocio)](#-3-motor-geoespacial-postgis-reglas-críticas-de-negocio)
4. [Árbol de Directorios (Clean Architecture)](#-4-árbol-de-directorios-clean-architecture)
5. [Esquema de Base de Datos y Migración SQL PostGIS](#-5-esquema-de-base-de-datos-y-migración-sql-postgis)
6. [Catálogo Documentado de Endpoints (API Contract)](#-6-catálogo-documentado-de-endpoints-api-contract)
7. [Guía de Despliegue con Docker (Puertos Seguros y Sin Nginx)](#-7-guía-de-despliegue-con-docker-puertos-seguros-y-sin-nginx)
8. [Credenciales Demo y Pruebas con cURL](#-8-credenciales-demo-y-pruebas-con-curl)

---

## 🏛️ 1. Resumen Ejecutivo y Arquitectura

**EcoReportes** es una solución de ingeniería cloud diseñada para cerrar la brecha entre el reporte ciudadano de contaminación urbana (residuos arrojados en vía pública, desmonte ilegal, focos infecciosos) y la capacidad de respuesta operativa de las municipalidades y sus cuadrillas de limpieza pública (**SEGAT**).

### Principios de Diseño:
- **Clean Architecture & Domain-Driven Design (DDD):** Desacoplamiento total entre controladores HTTP, servicios de dominio, adaptadores de infraestructura (TypeORM, PostGIS, Multer/Sharp) y capas de seguridad.
- **Geospatial-First:** Enrutamiento espacial determinista (`ST_Contains`) y validación antifraude métrica (`ST_DistanceSphere` con umbral `< 50m`) ejecutados a nivel de motor espacial C-level en PostGIS (EPSG:4326 / WGS 84).
- **Aislamiento Multi-Inquilino Estricto:** Cada municipalidad tiene un entorno de datos segregado a través de `TenantGuard`, impidiendo fugas de información inter-institucional.
- **Privacidad Ciudadana y Cero Fricción:** Reportes en menos de 20 segundos con **Modo Anónimo** que purga metadatos EXIF sensibles (cámara, números de serie y geotags físicos) mediante pipelines en memoria con Sharp.
- **Diseño Visual EcoReportes:** Toda la documentación Swagger y el portal de visualización web incorporan una identidad visual limpia en **Blanco y Verde Esmeralda** (`#059669`, `#10B981`, `#ECFDF5`, `#064E3B`, `#FFFFFF`).

---

## 👥 2. Matriz de Roles y Aislamiento Multi-Tenant

| Rol | Entorno Cliente | Responsabilidades Clave | Mecanismo de Seguridad |
|---|---|---|---|
| `SUPER_ADMIN` | **Frontend Web** (Consola SaaS) | Propietario de la plataforma. Crea, habilita o suspende municipalidades (`ACTIVE`, `SUSPENDED`, `INACTIVE`), define sus geocercas poligonales, gestiona el catálogo de categorías y monitorea logs y salud global. | `@Roles(UserRole.SUPER_ADMIN)` |
| `MUNICIPALIDAD` | **Frontend Web** (Portal Institucional) | Cliente municipal (ej. Víctor Larco, Trujillo). Visualiza Heatmap GIS, Tablero Kanban de despacho, reasigna tickets entre cuadrillas, consulta KPIs de tiempos de respuesta y satisfacción. | `@Roles(UserRole.MUNICIPALIDAD)` + `@TenantScoped()` + `TenantGuard` |
| `SEGAT` | **App Móvil** (Cuadrilla en Campo) | Supervisor operativo. Recibe tickets de su ruta diaria con coordenadas para Waze/Google Maps. Marca `IN_PROGRESS` al llegar al sitio y realiza el **Cierre Operativo** con foto del Después y checklist. | `@Roles(UserRole.SEGAT)` + Validación antifraude obligatoria `< 50m` |
| `CIUDADANO` | **App Móvil / Web** (Cero Fricción) | Usuario general. Reporta en 3 pasos (< 20s): Foto Antes + GPS + Categoría. Soporta **Modo Anónimo** (sin almacenar identidad frente a la municipalidad). Recibe notificaciones push, califica (1-5★) y ve mapa público de casos resueltos. | `@Public()` o `@Roles(UserRole.CIUDADANO)` |

---

## 🌐 3. Motor Geoespacial PostGIS (Reglas Críticas de Negocio)

### 3.1. Enrutamiento Geoespacial 100% Automático (`ST_Contains`)
Cuando el ciudadano envía una denuncia con latitud y longitud, el backend ejecuta en tiempo real:

```sql
-- 1. Identificar la municipalidad competente
SELECT id, name, status, subscription_plan
FROM municipalities
WHERE ST_Contains(geofence, ST_SetSRID(ST_MakePoint(:longitude, :latitude), 4326))
LIMIT 1;
```

1. Si no existe cobertura para el punto GPS: retorna `400 Bad Request` indicando que la coordenada está fuera de cualquier municipalidad suscrita.
2. Si la municipalidad está `SUSPENDED` o `INACTIVE`: retorna `403 Forbidden` bloqueando el reporte hasta la regularización de la suscripción.
3. Asignación automática a la cuadrilla de SEGAT:
   - **Prioridad A:** Busca la cuadrilla cuyo polígono de patrullaje (`quadrant`) contenga el punto GPS:
     ```sql
     SELECT id, name, supervisor_id FROM segat_squads
     WHERE municipality_id = :municipalityId AND is_active = true
       AND ST_Contains(quadrant, ST_SetSRID(ST_MakePoint(:longitude, :latitude), 4326))
     LIMIT 1;
     ```
   - **Prioridad B (Fallback por menor carga laboral):** Si no hay cuadrante asignado, despacha a la cuadrilla activa con menor cantidad de tickets en estado `RECEIVED`, `IN_REVIEW` o `IN_PROGRESS`.

### 3.2. Validación Antifraude de Proximidad Obligatoria (`< 50 metros`)
Para garantizar que las cuadrillas no cierren tickets desde la base o sin acudir al lugar físico:

```sql
SELECT ST_DistanceSphere(
  location,
  ST_SetSRID(ST_MakePoint(:closureLongitude, :closureLatitude), 4326)
) AS distance_meters
FROM tickets
WHERE id = :ticketId;
```

- Si `distance_meters > 50.0`: El servidor rechaza la solicitud arrojando **HTTP 422 Unprocessable Entity**:
  ```json
  {
    "success": false,
    "statusCode": 422,
    "error": "Unprocessable Entity",
    "message": "Validación antifraude fallida: El supervisor se encuentra a 83.4 metros del punto original del reporte. El cierre operativo exige estar a menos de 50 metros.",
    "details": {
      "distance_meters": 83.4,
      "max_allowed_meters": 50,
      "ticket_coordinates": { "latitude": -8.13845, "longitude": -79.04123 },
      "supervisor_coordinates": { "latitude": -8.1392, "longitude": -79.04123 }
    }
  }
  ```
- Si `distance_meters <= 50.0`: Se almacena la foto del "Después", se registra en `ticket_resolutions`, se actualiza el ticket a `RESOLVED`, se guarda la auditoría en `ticket_status_logs` y se emite la notificación push.

---

## 📂 4. Árbol de Directorios (Clean Architecture)

```
EcoReportes/
├── Dockerfile                      # Build multi-etapa producción NestJS
├── Dockerfile.postgis              # Imagen multi-arquitectura PostGIS (ARM64 & AMD64)
├── docker-compose.yml              # Orquestación de PostGIS y NestJS (Sin Nginx)
├── package.json
├── tsconfig.json
├── .env.example
├── .env
├── src/
│   ├── app.module.ts               # Módulo raíz con configuración global
│   ├── main.ts                     # Bootstrap, Helmet, CORS, Swagger UI blanco y verde
│   ├── common/
│   │   ├── constants/
│   │   ├── decorators/
│   │   │   ├── current-user.decorator.ts    # Extrae el usuario autenticado del JWT
│   │   │   ├── roles.decorator.ts           # Metadatos para RBAC (@Roles)
│   │   │   └── tenant-scoped.decorator.ts   # Aislamiento multi-inquilino (@TenantScoped)
│   │   ├── enums/
│   │   │   ├── role.enum.ts                 # SUPER_ADMIN, MUNICIPALIDAD, SEGAT, CIUDADANO
│   │   │   └── ticket-status.enum.ts        # RECEIVED, IN_REVIEW, IN_PROGRESS, RESOLVED, REJECTED
│   │   ├── filters/
│   │   │   └── global-exception.filter.ts   # Formateo JSON estándar de errores HTTP
│   │   └── guards/
│   │       ├── jwt-auth.guard.ts            # Validación JWT con soporte para @Public()
│   │       ├── roles.guard.ts               # Verificación de roles RBAC
│   │       └── tenant.guard.ts              # Aislamiento de municipio y suscripción activa
│   ├── config/
│   │   └── configuration.ts        # Mapeo de variables de entorno tipadas
│   ├── database/
│   │   ├── entities/
│   │   │   ├── municipality.entity.ts       # PostGIS Polygon geofence
│   │   │   ├── user.entity.ts               # Usuarios de los 4 roles
│   │   │   ├── segat-squad.entity.ts        # Cuadrillas con cuadrante espacial
│   │   │   ├── category.entity.ts           # Catálogo global de contaminación
│   │   │   ├── ticket.entity.ts             # Ticket con PostGIS Point
│   │   │   ├── ticket-resolution.entity.ts  # Cierre operativo, foto Después y distancia
│   │   │   ├── ticket-status-log.entity.ts  # Trazabilidad inmutable de estados
│   │   │   └── audit-log.entity.ts          # Registro de auditoría
│   │   ├── migrations/
│   │   │   └── 001_initial_schema.sql       # Script DDL PostGIS con índices GIST y semillas
│   │   └── seeds/
│   │       └── seed.ts                      # Siembra automatizada con contraseñas bcrypt
│   └── modules/
│       ├── auth/                   # Login universal, registro y refresh token
│       ├── municipalities/         # CRUD de municipios y geocercas (SUPER_ADMIN)
│       ├── squads/                 # Cuadrillas SEGAT y cuadrantes (MUNICIPALIDAD)
│       ├── categories/             # Catálogo de categorías ambientales
│       ├── tickets/                # Core GIS: Enrutamiento, Cierre <50m, Kanban, Heatmap
│       ├── storage/                # Multer + Sharp con purga de metadatos EXIF
│       ├── notifications/          # Despachador asíncrono de eventos Push/SMS
│       ├── analytics/              # KPIs, SLA, satisfacción ciudadana y métricas globales
│       └── portal/                 # Portal web interactivo y simulador visual
```

---

## 🗄️ 5. Esquema de Base de Datos y Migración SQL PostGIS

La estructura está definida en `src/database/migrations/001_initial_schema.sql` y cuenta con índices espaciales **GIST** de alto rendimiento:

```sql
-- Extensiones obligatorias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- 1. Municipalidades (Tenants)
CREATE TABLE municipalities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(150) NOT NULL,
    code VARCHAR(50) UNIQUE NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'SUSPENDED', 'INACTIVE')),
    subscription_plan VARCHAR(50) NOT NULL DEFAULT 'ENTERPRISE',
    contact_email VARCHAR(150) NOT NULL,
    contact_phone VARCHAR(50),
    geofence GEOMETRY(Polygon, 4326) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Usuarios con RBAC
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    municipality_id UUID NULL REFERENCES municipalities(id) ON DELETE CASCADE,
    role VARCHAR(30) NOT NULL CHECK (role IN ('SUPER_ADMIN', 'MUNICIPALIDAD', 'SEGAT', 'CIUDADANO')),
    name VARCHAR(150) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    phone VARCHAR(50),
    password_hash VARCHAR(255) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Cuadrillas SEGAT
CREATE TABLE segat_squads (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    municipality_id UUID NOT NULL REFERENCES municipalities(id) ON DELETE CASCADE,
    supervisor_id UUID NULL REFERENCES users(id) ON DELETE SET NULL,
    name VARCHAR(120) NOT NULL,
    shift VARCHAR(50) NOT NULL DEFAULT 'MAÑANA' CHECK (shift IN ('MAÑANA', 'TARDE', 'NOCHE')),
    vehicle_plate VARCHAR(20),
    quadrant GEOMETRY(Polygon, 4326) NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Tickets / Denuncias
CREATE TABLE tickets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ticket_number VARCHAR(50) UNIQUE NOT NULL,
    municipality_id UUID NOT NULL REFERENCES municipalities(id) ON DELETE CASCADE,
    squad_id UUID NULL REFERENCES segat_squads(id) ON DELETE SET NULL,
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    citizen_id UUID NULL REFERENCES users(id) ON DELETE SET NULL,
    is_anonymous BOOLEAN NOT NULL DEFAULT FALSE,
    citizen_phone_hash VARCHAR(255) NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'RECEIVED' 
        CHECK (status IN ('RECEIVED', 'IN_REVIEW', 'IN_PROGRESS', 'RESOLVED', 'REJECTED')),
    priority VARCHAR(20) NOT NULL DEFAULT 'MEDIUM' 
        CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    location GEOMETRY(Point, 4326) NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    address_reference TEXT,
    description TEXT,
    photo_before_url VARCHAR(500) NOT NULL,
    citizen_rating INTEGER NULL CHECK (citizen_rating BETWEEN 1 AND 5),
    citizen_feedback TEXT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    resolved_at TIMESTAMP WITH TIME ZONE NULL
);

-- 5. Cierres y Evidencias de Cuadrilla (Antes vs Después)
CREATE TABLE ticket_resolutions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ticket_id UUID UNIQUE NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    supervisor_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    photo_after_url VARCHAR(500) NOT NULL,
    closure_latitude DOUBLE PRECISION NOT NULL,
    closure_longitude DOUBLE PRECISION NOT NULL,
    closure_location GEOMETRY(Point, 4326) NOT NULL,
    distance_to_incident_meters DOUBLE PRECISION NOT NULL,
    checklist_area_cleaned BOOLEAN NOT NULL DEFAULT TRUE,
    checklist_waste_disposed BOOLEAN NOT NULL DEFAULT TRUE,
    checklist_truck_weight_kg DOUBLE PRECISION NULL,
    supervisor_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices Espaciales PostGIS (GIST)
CREATE INDEX idx_municipalities_geofence ON municipalities USING GIST (geofence);
CREATE INDEX idx_segat_squads_quadrant ON segat_squads USING GIST (quadrant);
CREATE INDEX idx_tickets_location ON tickets USING GIST (location);
CREATE INDEX idx_ticket_resolutions_closure_location ON ticket_resolutions USING GIST (closure_location);
```

---

## 📡 6. Catálogo Documentado de Endpoints (API Contract)

| Módulo | Método | Endpoint | Rol Requerido | Payload / Descripción | Código Éxito |
|---|---|---|---|---|---|
| **Auth** | `POST` | `/api/v1/auth/login` | Público | `{ email, password }` | `200 OK` |
| **Auth** | `POST` | `/api/v1/auth/register` | Público / Admin | `{ name, email, password, role, municipality_id? }` | `201 Created` |
| **Auth** | `GET` | `/api/v1/auth/me` | Bearer Token | Retorna perfil del usuario y su inquilino | `200 OK` |
| **Municipalities**| `POST` | `/api/v1/municipalities` | `SUPER_ADMIN` | `{ name, code, contact_email, geofence (GeoJSON) }` | `201 Created` |
| **Municipalities**| `GET` | `/api/v1/municipalities` | `SUPER_ADMIN` | Lista todas las municipalidades y polígonos | `200 OK` |
| **Municipalities**| `PATCH`| `/api/v1/municipalities/:id/status/:status` | `SUPER_ADMIN` | Habilita o suspende la suscripción de un municipio | `200 OK` |
| **Squads** | `POST` | `/api/v1/squads` | `MUNICIPALIDAD` | `{ name, shift, vehicle_plate, supervisor_id, quadrant? }` | `201 Created` |
| **Squads** | `GET` | `/api/v1/squads` | `MUNICIPALIDAD` | Lista cuadrillas con su carga de tickets activa | `200 OK` |
| **Categories** | `GET` | `/api/v1/categories` | Público | Lista catálogo global de problemas ambientales | `200 OK` |
| **Tickets** | `POST` | `/api/v1/tickets` | Público / `CIUDADANO` | `multipart/form-data`: `latitude`, `longitude`, `category_id`, `photo_before`, `is_anonymous` | `201 Created` |
| **Tickets** | `POST` | `/api/v1/tickets/:id/close` | `SEGAT` | `multipart/form-data`: `closure_latitude`, `closure_longitude`, `photo_after`, checklist | `200 OK` (o `422` si >50m) |
| **Tickets** | `PATCH`| `/api/v1/tickets/:id/status`| `SEGAT` / `MUNI` | `{ status: "IN_PROGRESS", reason }` | `200 OK` |
| **Tickets** | `GET` | `/api/v1/tickets/kanban` | `MUNICIPALIDAD` | Tablero de columnas (RECEIVED, IN_REVIEW, IN_PROGRESS, RESOLVED) | `200 OK` |
| **Tickets** | `PATCH`| `/api/v1/tickets/:id/reassign` | `MUNICIPALIDAD` | `{ squad_id, reason }` reasigna cuadrilla | `200 OK` |
| **Tickets** | `GET` | `/api/v1/tickets/heatmap` | `MUNICIPALIDAD` | Retorna GeoJSON FeatureCollection para visor GIS | `200 OK` |
| **Tickets** | `GET` | `/api/v1/tickets/squad-route`| `SEGAT` | Bandeja de tickets asignados al supervisor en su turno | `200 OK` |
| **Tickets** | `GET` | `/api/v1/tickets/public/community-impact`| Público | Casos resueltos con fotos Antes vs Después | `200 OK` |
| **Tickets** | `POST` | `/api/v1/tickets/:id/rate` | Público / `CIUDADANO` | `{ rating: 1..5, feedback }` | `200 OK` |
| **Tickets** | `GET` | `/api/v1/tickets/:id` | Público | Detalle del ticket y su bitácora de auditoría | `200 OK` |
| **Analytics** | `GET` | `/api/v1/analytics/municipality-kpis` | `MUNICIPALIDAD` | Tiempos de respuesta, satisfacción y rendimiento | `200 OK` |
| **Analytics** | `GET` | `/api/v1/analytics/global-metrics` | `SUPER_ADMIN` | Uptime, salud técnica, memoria y conteo global | `200 OK` |
| **Portal** | `GET` | `/portal` | Público | Portal web blanco y verde con simulador interactivo | `200 OK` |
| **Health** | `GET` | `/health` | Público | Healthcheck para monitores de infraestructura | `200 OK` |

---

## 🚀 7. Guía de Despliegue con Docker (Puertos Seguros y Sin Nginx)

Por requerimiento expreso, **NO SE UTILIZA NGINX**, exponiendo directamente el servicio Node.js / NestJS con protección nativa vía **Helmet**, **Rate Limiting** (`@nestjs/throttler`) y **CORS**.

### Verificación de Puertos Libres del Host (Sin Conflictos)
Para evitar colisiones con otros contenedores o bases de datos existentes en el host:
- **Base de Datos PostGIS:** Mapeada al puerto host **`5435`** (interno en contenedor `5432`).
- **Servidor NestJS API:** Mapeado al puerto host **`3005`** (interno en contenedor `3000`).
- **Frontend Web SPA (React + Vite):** Mapeado al puerto host **`3006`** (**ESTRICTAMENTE SIN NGINX** - servido por Node.js runner con `serve -s dist -l 3006`).

### Paso 1: Configurar Variables de Entorno
```bash
cp .env.example .env
```

### Paso 2: Levantar el Ecosistema Completo con Docker Compose
```bash
# Construye y levanta PostGIS, la API y el Frontend Web en segundo plano
docker-compose up -d --build
```

### Paso 3: Verificar Estado de los Contenedores
```bash
docker ps --filter "name=ecoreportes"
```
Salida esperada:
- `ecoreportes_frontend` (Up, puerto `3006->3006`, Node.js runner)
- `ecoreportes_api` (Up, puerto `3005->3000`, NestJS)
- `ecoreportes_postgis` (healthy, puerto `5435->5432`, PostgreSQL 15 + PostGIS 3.3)

### Accesos Inmediatos:
- 🖥️ **Frontend Web (Portales SuperAdmin y Municipalidad):** `http://localhost:3006`
- 🌐 **Portal de Bienvenida y Demostración:** `http://localhost:3005/portal`
- 📘 **Documentación Swagger OpenAPI (45+ Endpoints):** `http://localhost:3005/docs`
- ⚡ **Health Check del Sistema:** `http://localhost:3005/health`

---

## 🇵🇪 8. Directorio Nacional de Municipalidades del Perú (UBIGEO)

El sistema cuenta con una base de datos territorial precargada mediante PostGIS (`SRID 4326`) que incluye:
- **100% de los distritos de Trujillo y La Libertad:**
  * Trujillo (`130101`), El Porvenir (`130102`), Florencia de Mora (`130103`), Huanchaco (`130104`), La Esperanza (`130105`), Laredo (`130106`), Víctor Larco Herrera (`130107`), Moche (`130108`), Salaverry (`130109`), Poroto (`130110`), Simbal (`130111`), más Chepén, Pacasmayo, Virú, Otuzco y Sánchez Carrión.
- **Municipalidades representativas de los 24 Departamentos del Perú:** Lima Metropolitana (Miraflores, San Isidro, Surco, San Borja, etc.), Callao, Arequipa, Cusco, Piura, Lambayeque (Chiclayo), Cajamarca, Áncash (Huaraz, Chimbote), Junín (Huancayo), Loreto (Maynas/Iquitos), Tacna, Puno, San Martín, etc.
- **Geocercas Poligonales PostGIS:** Cada distrito posee su cuadrante perimetral cerrado para que `ST_Contains` funcione automáticamente en cuanto el `SUPER_ADMIN` active la suscripción.

### Endpoints del Directorio para `SUPER_ADMIN`:
- `GET /api/v1/municipalities/directory?department=La%20Libertad&search=Trujillo&page=1&limit=15`: Directorio con paginación, contadores nacionales, filtros por departamento, provincia y estado.
- `PATCH /api/v1/municipalities/:id/subscription`: Habilita o suspende la suscripción en 1 solo clic (`ACTIVE`, `SUSPENDED`, `INACTIVE`) y define el plan (`PILOT_FREE`, `ANNUAL_B2G`, `ENTERPRISE`).
- `POST /api/v1/municipalities/:id/create-admin`: Crea la cuenta de Administrador Municipal inicial para la entidad habilitada.

---

## 📱 9. Endpoints Móviles Especializados (`CIUDADANO` y `SEGAT`)

Diseñados específicamente para clientes móviles (Flutter, React Native, Expo, PWA) con CORS abierto, compresión y optimización EXIF en `http://localhost:3005/api/v1/mobile`:

### A. Para el rol `CIUDADANO` (Cero Fricción):
1. `POST /api/v1/mobile/citizen/tickets`: Envío en 3 pasos (< 20 segundos) con foto del "Antes", GPS, categoría y flag `is_anonymous`. Purga metadatos EXIF con Sharp si es anónimo y responde enrutando a la municipalidad y cuadrilla competente por PostGIS.
2. `GET /api/v1/mobile/citizen/my-tickets`: Lista denuncias del usuario autenticado.
3. `GET /api/v1/mobile/citizen/track/:ticketNumber`: Seguimiento de denuncia por código (ej. `ECO-2026-TRU001`) con su línea de tiempo en 4 etapas:
   * `RECEIVED` (Recibido) -> `IN_REVIEW` (En Revisión) -> `IN_PROGRESS` (En Atención) -> `RESOLVED` (Resuelto).
4. `GET /api/v1/mobile/citizen/community-impact`: Alimenta el mapa público de casos resueltos, devolviendo fotos comparativas (`photo_before_url` vs `photo_after_url`), peso recolectado en kg, tiempo de atención y coordenadas.
5. `POST /api/v1/mobile/citizen/tickets/:id/rate`: Calificación vecinal de 1 a 5 estrellas y comentario post-limpieza.
6. `GET /api/v1/mobile/citizen/educational-guides`: Cápsulas educativas sobre manejo de residuos domiciliarios, segregación en fuente, reciclaje y horarios de recolección municipal.

### B. Para el rol `SEGAT` (Supervisor Operativo en Campo):
1. `GET /api/v1/mobile/segat/my-route`: Bandeja de tickets asignados en su turno, ordenados por cercanía y prioridad. Cada ticket incluye las URLs de navegación profunda:
   * `waze_deep_link`: `https://waze.com/ul?ll=-8.13845,-79.04123&navigate=yes`
   * `google_maps_link`: `https://www.google.com/maps/dir/?api=1&destination=-8.13845,-79.04123`
2. `PATCH /api/v1/mobile/segat/tickets/:id/start-work`: Cambia el estado a `IN_PROGRESS` ("En atención") cuando la cuadrilla llega al lugar y emite la notificación al vecino.
3. `POST /api/v1/mobile/segat/tickets/:id/close`: Cierre operativo en campo. Recibe la foto del "Después", checklist (`area_cleaned`, `waste_disposed`, `truck_weight_kg`), notas del supervisor y coordenadas GPS.
   * **Validación Antifraude Obligatoria:** PostGIS `ST_DistanceSphere` rechaza la solicitud arrojando **HTTP 422** si el supervisor está a más de 50 metros del punto original.
4. `POST /api/v1/mobile/segat/offline-sync`: Permite enviar un lote (array) de cierres de tickets capturados sin conexión cuando la cuadrilla recupera cobertura 4G/5G.

---

## 💻 10. Frontend Web SPA (`http://localhost:3006`)

Aplicación moderna construida en **React 18 + Vite + TailwindCSS + React-Leaflet + Lucide Icons**, servida mediante un runner ligero de Node.js (**Sin Nginx**) y diseñada en la paleta corporativa **Blanco y Verde Esmeralda** (`#059669`, `#10B981`, `#064E3B`, `#ECFDF5`, `#FFFFFF`).

Posee pantalla de **Login con botones de acceso rápido** según el rol:

### Plataforma 1: Consola Nacional del `SUPER_ADMIN`
- **Directorio Nacional (UBIGEO):**
  * Buscador interactivo por nombre, UBIGEO, departamento (24 departamentos) y estado.
  * Botones de 1 clic para **Habilitar o Suspender Suscripciones** y cambiar plan comercial (`PILOT_FREE`, `ANNUAL_B2G`, `ENTERPRISE`).
  * Modal para crear el Administrador Municipal inicial de cualquier distrito habilitado.
- **Visor GIS de Geocercas:** Mapa Leaflet que dibuja los polígonos PostGIS (`SRID 4326`) de cobertura territorial de las municipalidades del Perú.
- **Catálogo & Guías Educativas:** CRUD de tipos de denuncia ambiental, tiempos SLA configurables y editor de cápsulas educativas ciudadanas.
- **Salud del Clúster & Auditoría:** Monitor de latencia, memoria heap, pool PostGIS y bitácora inmutable de auditoría.

### Plataforma 2: Portal Institucional de la `MUNICIPALIDAD`
- **KPIs & Reportes Oficiales:**
  * Tarjetas de métricas en vivo: Total de denuncias, % de casos resueltos, tiempo promedio de atención y satisfacción ciudadana (1-5★).
  * **Descarga Real de Excel (CSV):** Exporta el libro de cumplimiento ambiental con un clic.
  * **Reporte Oficial Imprimible:** Certificado institucional oficial para guardar en **PDF** con membrete, métricas y firmas para auditorías de OEFA / MINAM.
- **Mapa GIS & Antes/Después:**
  * Mapa Leaflet interactivo con puntos críticos filtrables por estado.
  * Modal de auditoría con comparativa visual **"Antes vs. Después"**, distancia antifraude registrada en metros y estrellas del vecino.
- **Tablero Kanban de Despacho:**
  * 4 columnas de flujo operativo (`Recibida`, `En Revisión`, `En Atención`, `Resuelta`).
  * Selector modal para **reasignar cualquier ticket a otra cuadrilla de SEGAT** en tiempo real.
- **Cuadrillas & Supervisores SEGAT:**
  * Formulario para dar de alta cuentas de usuario para **Supervisores de SEGAT** (rol `SEGAT`).
  * Formulario y tabla de Cuadrillas de Limpieza: turno (`MAÑANA`, `TARDE`, `NOCHE`), placa del compactador, supervisor a cargo y conteo de tickets activos.

---

## 🔑 11. Credenciales Demo y Pruebas Rápidas

Todas las cuentas demo utilizan la contraseña: **`EcoReportes2026!`**

| Rol | Correo Electrónico | Contraseña | Portal de Destino |
|---|---|---|---|
| **1. SUPER_ADMIN** | `superadmin@ecoreportes.pe` | `EcoReportes2026!` | `http://localhost:3006` -> Consola Nacional |
| **2. MUNICIPALIDAD** | `medioambiente@munivictorlarco.gob.pe` | `EcoReportes2026!` | `http://localhost:3006` -> Portal Víctor Larco |
| **3. MUNICIPALIDAD** | `atencion@munitrujillo.gob.pe` | `EcoReportes2026!` | `http://localhost:3006` -> Portal Mun. Trujillo |
| **4. SEGAT** | `supervisor.alfa@segat.gob.pe` | `EcoReportes2026!` | App Móvil / Bandeja de Ruta Waze |
| **5. CIUDADANO** | `juan.perez@gmail.com` | `EcoReportes2026!` | App Móvil / Reporte Cero Fricción |

---
*EcoReportes SaaS B2G - Arquitectura Cloud y Sistemas Geoespaciales (GIS) para el Perú* 🌱

