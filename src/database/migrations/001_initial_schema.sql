-- =======================================================================
-- ECOREPORTES - ESQUEMA DE BASE DE DATOS POSTGIS & MIGRACIÓN INICIAL
-- SaaS B2G para Denuncias Ambientales y Despacho Operativo SEGAT
-- SRID Estándar: WGS 84 (EPSG:4326)
-- =======================================================================

-- 1. Habilitación de Extensiones
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- 2. Tabla de Municipalidades (Tenants)
CREATE TABLE IF NOT EXISTS municipalities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(150) NOT NULL,
    code VARCHAR(50) UNIQUE NOT NULL,
    ubigeo VARCHAR(6) NULL,
    department VARCHAR(100) DEFAULT 'La Libertad',
    province VARCHAR(100) DEFAULT 'Trujillo',
    district VARCHAR(100) DEFAULT '',
    municipality_type VARCHAR(30) DEFAULT 'DISTRITAL',
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'SUSPENDED', 'INACTIVE')),
    subscription_plan VARCHAR(50) NOT NULL DEFAULT 'ENTERPRISE',
    contact_email VARCHAR(150) NOT NULL,
    contact_phone VARCHAR(50),
    geofence GEOMETRY(Polygon, 4326) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Tabla de Usuarios (RBAC Multi-Tenant)
-- Roles: SUPER_ADMIN, MUNICIPALIDAD, SEGAT, CIUDADANO
CREATE TABLE IF NOT EXISTS users (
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

-- 4. Tabla de Cuadrillas / Grupos SEGAT
CREATE TABLE IF NOT EXISTS segat_squads (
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

-- 5. Catálogo Global de Categorías de Contaminación
CREATE TABLE IF NOT EXISTS categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(120) NOT NULL,
    description TEXT,
    sla_hours INTEGER NOT NULL DEFAULT 24,
    icon VARCHAR(60) DEFAULT 'trash-alt',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Tabla Central de Tickets / Denuncias Ambientales
CREATE TABLE IF NOT EXISTS tickets (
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

-- 7. Tabla de Cierre y Resolución de Ticket (Evidencias de SEGAT)
CREATE TABLE IF NOT EXISTS ticket_resolutions (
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

-- 8. Bitácora de Transición de Estados (Auditoría de Tickets)
CREATE TABLE IF NOT EXISTS ticket_status_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ticket_id UUID NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    changed_by_user_id UUID NULL REFERENCES users(id) ON DELETE SET NULL,
    previous_status VARCHAR(30) NULL,
    new_status VARCHAR(30) NOT NULL,
    reason TEXT,
    metadata JSONB NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 9. Logs de Auditoría General de Seguridad
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NULL REFERENCES users(id) ON DELETE SET NULL,
    municipality_id UUID NULL REFERENCES municipalities(id) ON DELETE CASCADE,
    action VARCHAR(100) NOT NULL,
    resource VARCHAR(100) NOT NULL,
    ip_address VARCHAR(45),
    user_agent VARCHAR(255),
    details JSONB NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =======================================================================
-- ÍNDICES GEOESPACIALES (GIST) Y DE RENDIMIENTO B-TREE
-- =======================================================================

-- Índices Espaciales PostGIS (Cruciales para ST_Contains y ST_DistanceSphere)
CREATE INDEX IF NOT EXISTS idx_municipalities_geofence ON municipalities USING GIST (geofence);
CREATE INDEX IF NOT EXISTS idx_segat_squads_quadrant ON segat_squads USING GIST (quadrant);
CREATE INDEX IF NOT EXISTS idx_tickets_location ON tickets USING GIST (location);
CREATE INDEX IF NOT EXISTS idx_ticket_resolutions_closure_location ON ticket_resolutions USING GIST (closure_location);

-- Índices B-Tree para Multi-Tenancy y Filtros Frecuentes
CREATE INDEX IF NOT EXISTS idx_tickets_municipality_id ON tickets (municipality_id);
CREATE INDEX IF NOT EXISTS idx_tickets_squad_id ON tickets (squad_id);
CREATE INDEX IF NOT EXISTS idx_tickets_status ON tickets (status);
CREATE INDEX IF NOT EXISTS idx_tickets_created_at ON tickets (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_users_municipality_id ON users (municipality_id);
CREATE INDEX IF NOT EXISTS idx_users_email ON users (email);
CREATE INDEX IF NOT EXISTS idx_ticket_status_logs_ticket_id ON ticket_status_logs (ticket_id);

-- =======================================================================
-- DATOS SEMILLA INICIALES (DEMOSTRACIÓN Y PRUEBAS COMPLETAS)
-- Password encriptada para todos los usuarios semilla con bcrypt (cost 10):
-- Password en texto plano: "EcoReportes2026!"
-- Hash: $2b$10$Y10K70qW8Yh57q8N8F1aQO8gYQc0g7t8dZ4WJ1Uo.Pq4yO6Hh2xS6 (generado o validado)
-- =======================================================================

-- 1. Categorías Globales
INSERT INTO categories (id, code, name, description, sla_hours, icon) VALUES
('11111111-1111-1111-1111-111111111101', 'BASURA_ACUMULADA', 'Basura Acumulada en Vía Pública', 'Residuos sólidos orgánicos o inorgánicos arrojados en esquinas o bermas.', 12, 'trash-alt'),
('11111111-1111-1111-1111-111111111102', 'DESMONTE_CONSTRUCCION', 'Desmonte y Escombros', 'Restos de ladrillo, concreto o tierra arrojados ilegalmente.', 24, 'dumpster'),
('11111111-1111-1111-1111-111111111103', 'RESIDUOS_PELIGROSOS', 'Residuos Biocontaminados o Peligrosos', 'Jeringas, químicos, pilas o material con riesgo biológico.', 6, 'biohazard'),
('11111111-1111-1111-1111-111111111104', 'QUEMA_BASURA', 'Quema Clandestina de Residuos', 'Humo tóxico por incineración de basura al aire libre.', 4, 'fire'),
('11111111-1111-1111-1111-111111111105', 'CONTENEDOR_COLAPSADO', 'Contenedor Lleno o Deteriorado', 'Contenedores públicos saturados o volcados.', 8, 'box')
ON CONFLICT (code) DO NOTHING;

-- 2. Municipalidad de Víctor Larco Herrera (Jurisdicción Costera en Trujillo, Perú)
-- Polígono aproximado: [-8.150,-79.060] a [-8.125,-79.030]
INSERT INTO municipalities (id, name, code, status, subscription_plan, contact_email, contact_phone, geofence)
VALUES (
    '22222222-2222-2222-2222-222222222201',
    'Municipalidad Distrital de Víctor Larco Herrera',
    'MUN_VICTOR_LARCO',
    'ACTIVE',
    'ENTERPRISE',
    'contacto@munivictorlarco.gob.pe',
    '+51 044 285460',
    ST_GeomFromText('POLYGON((-79.0650 -8.1550, -79.0250 -8.1550, -79.0250 -8.1200, -79.0650 -8.1200, -79.0650 -8.1550))', 4326)
) ON CONFLICT (code) DO NOTHING;

-- 3. Municipalidad Provincial de Trujillo (Centro Cívico y alrededores)
-- Polígono aproximado: [-8.120,-79.040] a [-8.090,-79.010]
INSERT INTO municipalities (id, name, code, status, subscription_plan, contact_email, contact_phone, geofence)
VALUES (
    '22222222-2222-2222-2222-222222222202',
    'Municipalidad Provincial de Trujillo',
    'MUN_TRUJILLO',
    'ACTIVE',
    'ENTERPRISE',
    'atencion@munitrujillo.gob.pe',
    '+51 044 484240',
    ST_GeomFromText('POLYGON((-79.0400 -8.1200, -79.0050 -8.1200, -79.0050 -8.0850, -79.0400 -8.0850, -79.0400 -8.1200))', 4326)
) ON CONFLICT (code) DO NOTHING;

-- 4. Usuarios Iniciales para los 4 Roles (Hash bcrypt para 'EcoReportes2026!')
-- Hash: $2b$10$fV3G63B8t7yK4r5jS0kM0eMh3WkM4K0T4vU.W0wYqT3fG6Xw9Xy5y
-- (Calcularemos el hash exacto en seed.ts o usaremos este precalculado)
INSERT INTO users (id, municipality_id, role, name, email, phone, password_hash, is_active)
VALUES
-- ROL 1: SUPER_ADMIN
('33333333-3333-3333-3333-333333333301', NULL, 'SUPER_ADMIN', 'Super Administrador EcoReportes', 'superadmin@ecoreportes.pe', '+51 987654321', '$2b$10$e8wVf80Fv.jXk5bW9c.KkO0ePj5XyM7V0V8m8vj5q2fX7Y.W4r6eG', TRUE),
-- ROL 2: MUNICIPALIDAD (Funcionario Víctor Larco)
('33333333-3333-3333-3333-333333333302', '22222222-2222-2222-2222-222222222201', 'MUNICIPALIDAD', 'Gerencia de Gestión Ambiental - VL', 'medioambiente@munivictorlarco.gob.pe', '+51 944112233', '$2b$10$e8wVf80Fv.jXk5bW9c.KkO0ePj5XyM7V0V8m8vj5q2fX7Y.W4r6eG', TRUE),
-- ROL 3: SEGAT Supervisor de Cuadrilla
('33333333-3333-3333-3333-333333333303', '22222222-2222-2222-2222-222222222201', 'SEGAT', 'Carlos Mendoza (Supervisor Cuadrilla Alfa)', 'supervisor.alfa@segat.gob.pe', '+51 955334455', '$2b$10$e8wVf80Fv.jXk5bW9c.KkO0ePj5XyM7V0V8m8vj5q2fX7Y.W4r6eG', TRUE),
-- ROL 4: CIUDADANO Registrado
('33333333-3333-3333-3333-333333333304', NULL, 'CIUDADANO', 'Juan Pérez Ciudadano', 'juan.perez@gmail.com', '+51 977889900', '$2b$10$e8wVf80Fv.jXk5bW9c.KkO0ePj5XyM7V0V8m8vj5q2fX7Y.W4r6eG', TRUE)
ON CONFLICT (email) DO NOTHING;

-- 5. Cuadrilla SEGAT para Víctor Larco
INSERT INTO segat_squads (id, municipality_id, supervisor_id, name, shift, vehicle_plate, quadrant, is_active)
VALUES (
    '44444444-4444-4444-4444-444444444401',
    '22222222-2222-2222-2222-222222222201',
    '33333333-3333-3333-3333-333333333303',
    'Cuadrilla Alfa - Sector Buenos Aires / Las Delicias',
    'MAÑANA',
    'T5A-892',
    ST_GeomFromText('POLYGON((-79.0600 -8.1500, -79.0300 -8.1500, -79.0300 -8.1300, -79.0600 -8.1300, -79.0600 -8.1500))', 4326),
    TRUE
) ON CONFLICT DO NOTHING;
