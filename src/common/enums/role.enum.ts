/**
 * Roles del sistema EcoReportes
 * SUPER_ADMIN: Dueño de la plataforma SaaS (Acceso Web)
 * MUNICIPALIDAD: Cliente institucional por jurisdicción (Acceso Web)
 * SEGAT: Cuadrilla operativa de limpieza / Supervisor (Acceso Móvil)
 * CIUDADANO: Usuario reportante con o sin cuenta registrada (Acceso Móvil / Web)
 */
export enum UserRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  MUNICIPALIDAD = 'MUNICIPALIDAD',
  SEGAT = 'SEGAT',
  CIUDADANO = 'CIUDADANO',
}
