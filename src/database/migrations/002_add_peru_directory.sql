-- Migration 002: Add Peru UBIGEO & Territorial fields to municipalities
ALTER TABLE municipalities 
ADD COLUMN IF NOT EXISTS ubigeo VARCHAR(6) NULL,
ADD COLUMN IF NOT EXISTS department VARCHAR(100) DEFAULT 'La Libertad',
ADD COLUMN IF NOT EXISTS province VARCHAR(100) DEFAULT 'Trujillo',
ADD COLUMN IF NOT EXISTS district VARCHAR(100) DEFAULT '',
ADD COLUMN IF NOT EXISTS municipality_type VARCHAR(30) DEFAULT 'DISTRITAL';

CREATE INDEX IF NOT EXISTS idx_municipalities_ubigeo ON municipalities (ubigeo);
CREATE INDEX IF NOT EXISTS idx_municipalities_department ON municipalities (department);
CREATE INDEX IF NOT EXISTS idx_municipalities_province ON municipalities (province);
