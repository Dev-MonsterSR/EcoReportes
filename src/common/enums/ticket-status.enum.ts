/**
 * Estados del ciclo de vida de un Ticket / Denuncia Ambiental
 * RECEIVED: Recibido por el motor geoespacial
 * IN_REVIEW: En revisión por la municipalidad o despachado a cuadrilla
 * IN_PROGRESS: Cuadrilla en sitio atendiendo el incidente
 * RESOLVED: Cierre operativo validado con foto del Después y < 50m
 * REJECTED: Desestimado (duplicado, broma o fuera de competencia)
 */
export enum TicketStatus {
  RECEIVED = 'RECEIVED',
  IN_REVIEW = 'IN_REVIEW',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
  REJECTED = 'REJECTED',
}

export enum TicketPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

export enum MunicipalityStatus {
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
  INACTIVE = 'INACTIVE',
}

export enum SquadShift {
  MANANA = 'MAÑANA',
  TARDE = 'TARDE',
  NOCHE = 'NOCHE',
}
