import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  UnprocessableEntityException,
  Logger,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { CloseTicketDto } from './dto/close-ticket.dto';
import { UpdateTicketStatusDto, RateTicketDto, ReassignSquadDto } from './dto/update-ticket-status.dto';
import { StorageService } from '../storage/storage.service';
import { NotificationsService } from '../notifications/notifications.service';
import { TicketStatus, MunicipalityStatus } from '../../common/enums/ticket-status.enum';
import { UserRole } from '../../common/enums/role.enum';
import * as crypto from 'crypto';

@Injectable()
export class TicketsService {
  private readonly logger = new Logger(TicketsService.name);
  private readonly MAX_PROXIMITY_METERS = 50;

  constructor(
    private readonly dataSource: DataSource,
    private readonly storageService: StorageService,
    private readonly notificationsService: NotificationsService,
  ) {}

  /**
   * =========================================================================
   * SERVICIO CORE 1: CREACIÓN DE TICKET CIUDADANO (ENRUTAMIENTO POSTGIS 100%)
   * =========================================================================
   * 1. Determina automáticamente la municipalidad mediante ST_Contains(geofence, Point).
   * 2. Valida suscripción activa del Tenant.
   * 3. Asigna automáticamente a la cuadrilla SEGAT del cuadrante o menor carga activa.
   * 4. Soporta Modo Anónimo con purga de metadatos EXIF sensibles.
   */
  async createTicket(
    dto: CreateTicketDto,
    photoBeforeFile: Express.Multer.File,
    citizenUser?: any,
  ) {
    if (!photoBeforeFile) {
      throw new BadRequestException('La fotografía del "Antes" es obligatoria');
    }

    const { latitude, longitude, category_id, address_reference, description, is_anonymous } = dto;

    // 1. Guardar y procesar fotografía (Purgando EXIF si es anónimo)
    const uploadResult = await this.storageService.processAndSaveImage(
      photoBeforeFile,
      {
        subfolder: 'tickets',
        isAnonymous: !!is_anonymous,
      },
    );

    // 2. ENRUTAMIENTO GEOESPACIAL: Buscar qué Municipalidad contiene el punto GPS (ST_Contains)
    // Nota PostGIS: ST_MakePoint(longitude, latitude) -> X = lon, Y = lat
    const findMuniSql = `
      SELECT id, name, code, status, subscription_plan
      FROM municipalities
      WHERE ST_Contains(geofence, ST_SetSRID(ST_MakePoint($1, $2), 4326))
      LIMIT 1;
    `;

    const muniRows = await this.dataSource.query(findMuniSql, [longitude, latitude]);

    if (!muniRows || muniRows.length === 0) {
      throw new BadRequestException(
        `La ubicación [Lat: ${latitude}, Lon: ${longitude}] se encuentra fuera de la cobertura geográfica de cualquier municipalidad suscrita a EcoReportes`,
      );
    }

    const municipality = muniRows[0];

    // Verificar si la suscripción de la Municipalidad está activa
    if (municipality.status !== MunicipalityStatus.ACTIVE) {
      throw new ForbiddenException(
        `La Municipalidad de '${municipality.name}' tiene su suscripción en estado ${municipality.status}. Temporalmente no puede recibir nuevos reportes ciudadanos.`,
      );
    }

    // 3. ASIGNACIÓN AUTOMÁTICA DE CUADRILLA SEGAT:
    // Prioridad A: Cuadrilla cuyo cuadrante espacial contenga el punto
    const findSquadQuadrantSql = `
      SELECT s.id, s.name, s.supervisor_id,
             (SELECT COUNT(*) FROM tickets t WHERE t.squad_id = s.id AND t.status IN ('RECEIVED', 'IN_REVIEW', 'IN_PROGRESS')) AS active_load
      FROM segat_squads s
      WHERE s.municipality_id = $1
        AND s.is_active = true
        AND s.quadrant IS NOT NULL
        AND ST_Contains(s.quadrant, ST_SetSRID(ST_MakePoint($2, $3), 4326))
      ORDER BY active_load ASC
      LIMIT 1;
    `;

    let assignedSquad: any = null;
    const quadrantSquadRows = await this.dataSource.query(findSquadQuadrantSql, [
      municipality.id,
      longitude,
      latitude,
    ]);

    if (quadrantSquadRows && quadrantSquadRows.length > 0) {
      assignedSquad = quadrantSquadRows[0];
    } else {
      // Prioridad B: Si no hay cuadrante específico, asignar a la cuadrilla activa con menor carga
      const findLowestLoadSquadSql = `
        SELECT s.id, s.name, s.supervisor_id,
               (SELECT COUNT(*) FROM tickets t WHERE t.squad_id = s.id AND t.status IN ('RECEIVED', 'IN_REVIEW', 'IN_PROGRESS')) AS active_load
        FROM segat_squads s
        WHERE s.municipality_id = $1 AND s.is_active = true
        ORDER BY active_load ASC
        LIMIT 1;
      `;
      const lowestLoadSquadRows = await this.dataSource.query(findLowestLoadSquadSql, [
        municipality.id,
      ]);
      if (lowestLoadSquadRows && lowestLoadSquadRows.length > 0) {
        assignedSquad = lowestLoadSquadRows[0];
      }
    }

    // 4. Generar Ticket Number único (ej: ECO-2026-X892)
    const year = new Date().getFullYear();
    const randomCode = crypto.randomBytes(3).toString('hex').toUpperCase();
    const ticketNumber = `ECO-${year}-${randomCode}`;

    // Disociación de identidad si es anónimo
    const citizenId = is_anonymous ? null : citizenUser?.id || null;
    const citizenPhoneHash = dto.phone
      ? crypto.createHash('sha256').update(dto.phone).digest('hex')
      : null;

    // 5. Inserción del Ticket con PostGIS Point
    const insertTicketSql = `
      INSERT INTO tickets (
        ticket_number, municipality_id, squad_id, category_id,
        citizen_id, is_anonymous, citizen_phone_hash, status, priority,
        location, latitude, longitude, address_reference, description, photo_before_url
      ) VALUES (
        $1, $2, $3, $4,
        $5, $6, $7, $8, $9,
        ST_SetSRID(ST_MakePoint($10, $11), 4326), $11, $10, $12, $13, $14
      )
      RETURNING id, ticket_number, municipality_id, squad_id, category_id,
                status, priority, latitude, longitude, address_reference,
                description, photo_before_url, is_anonymous, created_at;
    `;

    const ticketResult = await this.dataSource.query(insertTicketSql, [
      ticketNumber,
      municipality.id,
      assignedSquad?.id || null,
      category_id,
      citizenId,
      !!is_anonymous,
      citizenPhoneHash,
      TicketStatus.RECEIVED,
      'MEDIUM',
      longitude,
      latitude,
      address_reference || null,
      description || null,
      uploadResult.url,
    ]);

    const createdTicket = ticketResult[0];

    // 6. Registro en historial de auditoría de estados
    await this.dataSource.query(
      `INSERT INTO ticket_status_logs (ticket_id, changed_by_user_id, previous_status, new_status, reason, metadata)
       VALUES ($1, $2, NULL, $3, $4, $5)`,
      [
        createdTicket.id,
        citizenId,
        TicketStatus.RECEIVED,
        'Reporte ambiental registrado por ciudadano y enrutado por PostGIS',
        JSON.stringify({
          municipality_name: municipality.name,
          squad_assigned: assignedSquad?.name || 'Pendiente de despacho',
          is_anonymous: !!is_anonymous,
        }),
      ],
    );

    // 7. Notificación asíncrona
    this.notificationsService.sendStatusChangeNotification({
      ticketNumber: createdTicket.ticket_number,
      newStatus: TicketStatus.RECEIVED,
      municipalityName: municipality.name,
      squadName: assignedSquad?.name,
      recipientPhoneOrToken: dto.phone,
      message: `Tu reporte ${createdTicket.ticket_number} fue recibido y asignado a ${assignedSquad?.name || municipality.name}`,
    });

    return {
      success: true,
      message: 'Reporte ambiental registrado y enrutado automáticamente con éxito',
      data: {
        ticket: createdTicket,
        routing: {
          municipality: {
            id: municipality.id,
            name: municipality.name,
          },
          squad: assignedSquad
            ? {
                id: assignedSquad.id,
                name: assignedSquad.name,
              }
            : null,
        },
      },
    };
  }

  /**
   * =========================================================================
   * SERVICIO CORE 2: CIERRE DE TICKET SEGAT (VALIDACIÓN ANTIFRAUDE < 50M)
   * =========================================================================
   * 1. Comprueba distancia entre ubicación del reporte y GPS actual del supervisor.
   * 2. Si distancia > 50 metros, rechaza de forma estricta con HTTP 422.
   * 3. Almacena foto del Después y checklist operativo.
   * 4. Cambia estado a RESOLVED, registra log y notifica al ciudadano.
   */
  async closeTicket(
    ticketId: string,
    dto: CloseTicketDto,
    photoAfterFile: Express.Multer.File,
    supervisorUser: any,
  ) {
    if (!photoAfterFile) {
      throw new BadRequestException('La fotografía del "Después" (lugar limpio) es obligatoria');
    }

    // 1. Obtener datos del ticket y verificar estado
    const ticketQuery = `
      SELECT t.id, t.ticket_number, t.municipality_id, t.squad_id, t.status,
             t.latitude, t.longitude, t.is_anonymous, t.citizen_id,
             m.name AS municipality_name
      FROM tickets t
      INNER JOIN municipalities m ON m.id = t.municipality_id
      WHERE t.id = $1;
    `;

    const ticketRows = await this.dataSource.query(ticketQuery, [ticketId]);
    if (!ticketRows || ticketRows.length === 0) {
      throw new NotFoundException(`Ticket con ID ${ticketId} no encontrado`);
    }

    const ticket = ticketRows[0];

    if (ticket.status === TicketStatus.RESOLVED) {
      throw new BadRequestException(`El ticket ${ticket.ticket_number} ya fue cerrado y resuelto previamente`);
    }

    // Validar aislamiento: El supervisor debe pertenecer a la misma municipalidad
    if (
      supervisorUser.role !== UserRole.SUPER_ADMIN &&
      supervisorUser.municipality_id !== ticket.municipality_id
    ) {
      throw new ForbiddenException(
        'No tiene permisos para cerrar tickets pertenecientes a otra municipalidad',
      );
    }

    const { closure_latitude, closure_longitude } = dto;

    // 2. VALIDACIÓN ANTIFRAUDE POSTGIS: Calcular distancia exacta en metros
    // ST_DistanceSphere devuelve la distancia ortodrómica en metros entre 2 puntos en SRID 4326
    const distanceSql = `
      SELECT ST_DistanceSphere(
        location,
        ST_SetSRID(ST_MakePoint($1, $2), 4326)
      ) AS distance_meters
      FROM tickets
      WHERE id = $3;
    `;

    const distResult = await this.dataSource.query(distanceSql, [
      closure_longitude,
      closure_latitude,
      ticketId,
    ]);

    const distanceMeters = parseFloat(distResult[0]?.distance_meters || '999999');

    this.logger.log(
      `[Antifraude] Ticket: ${ticket.ticket_number} | Distancia al sitio: ${distanceMeters.toFixed(2)} m | Máximo: ${this.MAX_PROXIMITY_METERS} m`,
    );

    // RECHAZO ESTRICTO SI LA DISTANCIA ES SUPERIOR A 50 METROS
    if (distanceMeters > this.MAX_PROXIMITY_METERS) {
      throw new UnprocessableEntityException({
        statusCode: 422,
        error: 'Unprocessable Entity',
        message: `Validación antifraude fallida: El supervisor se encuentra a ${distanceMeters.toFixed(1)} metros del punto original del reporte. El cierre operativo exige estar a menos de 50 metros.`,
        distance_meters: Math.round(distanceMeters * 10) / 10,
        max_allowed_meters: this.MAX_PROXIMITY_METERS,
        ticket_coordinates: {
          latitude: ticket.latitude,
          longitude: ticket.longitude,
        },
        supervisor_coordinates: {
          latitude: closure_latitude,
          longitude: closure_longitude,
        },
      });
    }

    // 3. Procesar y guardar fotografía del "Después"
    const uploadResult = await this.storageService.processAndSaveImage(
      photoAfterFile,
      { subfolder: 'resolutions', isAnonymous: false },
    );

    // 4. Inserción en tabla ticket_resolutions
    const insertResolutionSql = `
      INSERT INTO ticket_resolutions (
        ticket_id, supervisor_id, photo_after_url,
        closure_latitude, closure_longitude, closure_location,
        distance_to_incident_meters, checklist_area_cleaned,
        checklist_waste_disposed, checklist_truck_weight_kg, supervisor_notes
      ) VALUES (
        $1, $2, $3,
        $4, $5, ST_SetSRID(ST_MakePoint($5, $4), 4326),
        $6, $7, $8, $9, $10
      )
      RETURNING id, ticket_id, photo_after_url, distance_to_incident_meters, created_at;
    `;

    const resolutionResult = await this.dataSource.query(insertResolutionSql, [
      ticketId,
      supervisorUser.id,
      uploadResult.url,
      closure_latitude,
      closure_longitude,
      distanceMeters,
      dto.checklist_area_cleaned !== false,
      dto.checklist_waste_disposed !== false,
      dto.checklist_truck_weight_kg || null,
      dto.supervisor_notes || null,
    ]);

    // 5. Actualizar estado del ticket a RESOLVED
    const updateTicketSql = `
      UPDATE tickets
      SET status = $1, resolved_at = NOW(), updated_at = NOW()
      WHERE id = $2
      RETURNING id, ticket_number, status, resolved_at;
    `;

    await this.dataSource.query(updateTicketSql, [TicketStatus.RESOLVED, ticketId]);

    // 6. Registrar en bitácora de auditoría de estados
    await this.dataSource.query(
      `INSERT INTO ticket_status_logs (ticket_id, changed_by_user_id, previous_status, new_status, reason, metadata)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        ticketId,
        supervisorUser.id,
        ticket.status,
        TicketStatus.RESOLVED,
        'Cierre operativo verificado en campo con foto del Después y validación GPS < 50m',
        JSON.stringify({
          distance_meters: Math.round(distanceMeters * 10) / 10,
          checklist: {
            area_cleaned: dto.checklist_area_cleaned !== false,
            waste_disposed: dto.checklist_waste_disposed !== false,
            weight_kg: dto.checklist_truck_weight_kg,
          },
        }),
      ],
    );

    // 7. Notificación asíncrona de ticket resuelto
    this.notificationsService.sendStatusChangeNotification({
      ticketNumber: ticket.ticket_number,
      previousStatus: ticket.status,
      newStatus: TicketStatus.RESOLVED,
      municipalityName: ticket.municipality_name,
      message: `¡Tu reporte ${ticket.ticket_number} ha sido resuelto por la cuadrilla SEGAT! Puedes consultar la foto del Antes y Después y calificar el servicio.`,
    });

    return {
      success: true,
      message: `Ticket ${ticket.ticket_number} cerrado y resuelto exitosamente. Distancia verificada: ${distanceMeters.toFixed(1)}m.`,
      data: {
        ticket_id: ticketId,
        ticket_number: ticket.ticket_number,
        status: TicketStatus.RESOLVED,
        distance_meters: Math.round(distanceMeters * 10) / 10,
        resolution: resolutionResult[0],
      },
    };
  }

  /**
   * Cambia el estado del ticket a IN_PROGRESS (cuadrilla en sitio) o IN_REVIEW
   */
  async updateStatus(ticketId: string, dto: UpdateTicketStatusDto, user: any) {
    if (dto.status === TicketStatus.RESOLVED) {
      throw new BadRequestException(
        'El estado RESOLVED no se puede asignar directamente. Requiere el endpoint formal de cierre operativo con foto del Después y validación antifraude GPS < 50m.',
      );
    }

    const ticketQuery = `
      SELECT id, ticket_number, municipality_id, status FROM tickets WHERE id = $1;
    `;
    const rows = await this.dataSource.query(ticketQuery, [ticketId]);
    if (!rows || rows.length === 0) {
      throw new NotFoundException(`Ticket ${ticketId} no encontrado`);
    }

    const ticket = rows[0];

    await this.dataSource.query(
      `UPDATE tickets SET status = $1, updated_at = NOW() WHERE id = $2`,
      [dto.status, ticketId],
    );

    await this.dataSource.query(
      `INSERT INTO ticket_status_logs (ticket_id, changed_by_user_id, previous_status, new_status, reason)
       VALUES ($1, $2, $3, $4, $5)`,
      [ticketId, user.id, ticket.status, dto.status, dto.reason || 'Actualización de estado'],
    );

    return {
      success: true,
      message: `Estado actualizado a ${dto.status}`,
      data: { ticket_id: ticketId, previous_status: ticket.status, new_status: dto.status },
    };
  }

  /**
   * Reasigna manualmente un ticket a otra cuadrilla (Tablero Kanban MUNICIPALIDAD)
   */
  async reassignSquad(ticketId: string, dto: ReassignSquadDto, user: any) {
    const ticket = await this.dataSource.query(
      `SELECT id, ticket_number, municipality_id, squad_id FROM tickets WHERE id = $1`,
      [ticketId],
    );

    if (!ticket || ticket.length === 0) {
      throw new NotFoundException('Ticket no encontrado');
    }

    const squad = await this.dataSource.query(
      `SELECT id, name, municipality_id FROM segat_squads WHERE id = $1`,
      [dto.squad_id],
    );

    if (!squad || squad.length === 0) {
      throw new NotFoundException('Cuadrilla de destino no encontrada');
    }

    if (ticket[0].municipality_id !== squad[0].municipality_id) {
      throw new BadRequestException('No se puede reasignar a una cuadrilla de otra municipalidad');
    }

    await this.dataSource.query(
      `UPDATE tickets SET squad_id = $1, updated_at = NOW() WHERE id = $2`,
      [dto.squad_id, ticketId],
    );

    await this.dataSource.query(
      `INSERT INTO ticket_status_logs (ticket_id, changed_by_user_id, previous_status, new_status, reason, metadata)
       VALUES ($1, $2, $3, $3, $4, $5)`,
      [
        ticketId,
        user.id,
        ticket[0].status,
        dto.reason || 'Reasignación manual en tablero Kanban',
        JSON.stringify({ previous_squad_id: ticket[0].squad_id, new_squad_id: dto.squad_id }),
      ],
    );

    return {
      success: true,
      message: `Ticket reasignado exitosamente a ${squad[0].name}`,
    };
  }

  /**
   * Calificación del servicio por parte del ciudadano
   */
  async rateTicket(ticketId: string, dto: RateTicketDto) {
    const ticket = await this.dataSource.query(
      `SELECT id, status FROM tickets WHERE id = $1`,
      [ticketId],
    );

    if (!ticket || ticket.length === 0) {
      throw new NotFoundException('Ticket no encontrado');
    }

    if (ticket[0].status !== TicketStatus.RESOLVED) {
      throw new BadRequestException('Solo se pueden calificar tickets que se encuentren en estado RESOLVED');
    }

    await this.dataSource.query(
      `UPDATE tickets SET citizen_rating = $1, citizen_feedback = $2, updated_at = NOW() WHERE id = $3`,
      [dto.rating, dto.feedback || null, ticketId],
    );

    return {
      success: true,
      message: '¡Gracias por calificar la atención de tu cuadrilla municipal!',
    };
  }

  /**
   * Consulta para Tablero Kanban de Despacho (MUNICIPALIDAD)
   */
  async getKanbanTickets(municipalityId: string) {
    const sql = `
      SELECT t.id, t.ticket_number, t.status, t.priority, t.latitude, t.longitude,
             t.address_reference, t.description, t.photo_before_url, t.created_at, t.resolved_at,
             c.name AS category_name, c.icon AS category_icon, c.sla_hours,
             s.id AS squad_id, s.name AS squad_name, s.vehicle_plate,
             r.photo_after_url, r.distance_to_incident_meters
      FROM tickets t
      LEFT JOIN categories c ON c.id = t.category_id
      LEFT JOIN segat_squads s ON s.id = t.squad_id
      LEFT JOIN ticket_resolutions r ON r.ticket_id = t.id
      WHERE t.municipality_id = $1
      ORDER BY t.created_at DESC;
    `;

    const records = await this.dataSource.query(sql, [municipalityId]);

    // Agrupación por columnas Kanban
    const kanban = {
      RECEIVED: [] as any[],
      IN_REVIEW: [] as any[],
      IN_PROGRESS: [] as any[],
      RESOLVED: [] as any[],
      REJECTED: [] as any[],
    };

    records.forEach((r: any) => {
      if (kanban[r.status]) {
        kanban[r.status].push(r);
      }
    });

    return {
      success: true,
      total: records.length,
      data: kanban,
    };
  }

  /**
   * Consulta para Mapa de Calor e interactivo (MUNICIPALIDAD)
   */
  async getHeatmapPoints(municipalityId: string) {
    const sql = `
      SELECT t.id, t.ticket_number, t.latitude, t.longitude, t.status, t.priority,
             t.address_reference, t.photo_before_url,
             t.citizen_rating, t.citizen_feedback, t.created_at, t.resolved_at,
             c.name AS category_name, c.icon AS category_icon,
             r.photo_after_url,
             r.distance_to_incident_meters AS closure_distance_meters,
             r.checklist_truck_weight_kg AS truck_weight_kg
      FROM tickets t
      JOIN categories c ON c.id = t.category_id
      LEFT JOIN ticket_resolutions r ON r.ticket_id = t.id
      WHERE t.municipality_id = $1;
    `;

    const records = await this.dataSource.query(sql, [municipalityId]);

    // GeoJSON FeatureCollection para visualización en Leaflet / Mapbox
    const geoJson = {
      type: 'FeatureCollection',
      features: records.map((r: any) => ({
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [Number(r.longitude), Number(r.latitude)],
        },
        properties: {
          id: r.id,
          ticket_number: r.ticket_number,
          status: r.status,
          priority: r.priority,
          category: r.category_name,
          category_name: r.category_name,
          icon: r.category_icon,
          address_reference: r.address_reference,
          photo_before_url: r.photo_before_url,
          photo_after_url: r.photo_after_url,
          closure_distance_meters: r.closure_distance_meters != null ? Number(r.closure_distance_meters) : null,
          citizen_rating: r.citizen_rating != null ? Number(r.citizen_rating) : null,
          citizen_feedback: r.citizen_feedback,
          truck_weight_kg: r.truck_weight_kg != null ? Number(r.truck_weight_kg) : null,
          created_at: r.created_at,
          resolved_at: r.resolved_at,
        },
      })),
    };

    return {
      success: true,
      data: geoJson,
    };
  }

  /**
   * Bandeja operativa móvil para el Supervisor de SEGAT
   */
  async getSquadTickets(supervisorId: string) {
    const sql = `
      SELECT t.id, t.ticket_number, t.status, t.priority, t.latitude, t.longitude,
             t.address_reference, t.description, t.photo_before_url, t.created_at,
             c.name AS category_name, c.sla_hours,
             s.name AS squad_name
      FROM tickets t
      JOIN segat_squads s ON s.id = t.squad_id
      JOIN categories c ON c.id = t.category_id
      WHERE s.supervisor_id = $1 AND t.status IN ('RECEIVED', 'IN_REVIEW', 'IN_PROGRESS')
      ORDER BY 
        CASE t.priority 
          WHEN 'CRITICAL' THEN 1 
          WHEN 'HIGH' THEN 2 
          WHEN 'MEDIUM' THEN 3 
          ELSE 4 
        END,
        t.created_at ASC;
    `;

    const records = await this.dataSource.query(sql, [supervisorId]);
    return {
      success: true,
      count: records.length,
      data: records,
    };
  }

  /**
   * Catálogo Público de Impacto Comunitario / Casos Resueltos (Antes vs Después)
   */
  async getCommunityImpact(limit = 20) {
    const sql = `
      SELECT t.id, t.ticket_number, t.latitude, t.longitude, t.address_reference,
             t.photo_before_url, r.photo_after_url, r.distance_to_incident_meters,
             t.citizen_rating, t.citizen_feedback, t.created_at, t.resolved_at,
             ROUND(EXTRACT(EPOCH FROM (t.resolved_at - t.created_at))/3600.0, 1) AS hours_to_resolve,
             m.name AS municipality_name, c.name AS category_name
      FROM tickets t
      JOIN ticket_resolutions r ON r.ticket_id = t.id
      JOIN municipalities m ON m.id = t.municipality_id
      JOIN categories c ON c.id = t.category_id
      WHERE t.status = 'RESOLVED'
      ORDER BY t.resolved_at DESC
      LIMIT $1;
    `;

    const records = await this.dataSource.query(sql, [limit]);
    return {
      success: true,
      count: records.length,
      data: records,
    };
  }

  /**
   * Obtiene detalle completo de un ticket con su trazabilidad de estados
   */
  async getTicketDetail(ticketId: string) {
    const ticketSql = `
      SELECT t.id, t.ticket_number, t.municipality_id, t.squad_id, t.category_id,
             t.status, t.priority, t.latitude, t.longitude, t.address_reference,
             t.description, t.photo_before_url, t.citizen_rating, t.citizen_feedback,
             t.created_at, t.updated_at, t.resolved_at,
             m.name AS municipality_name,
             c.name AS category_name, c.sla_hours,
             s.name AS squad_name,
             r.photo_after_url, r.distance_to_incident_meters, r.closure_latitude, r.closure_longitude,
             r.checklist_area_cleaned, r.checklist_waste_disposed, r.supervisor_notes
      FROM tickets t
      JOIN municipalities m ON m.id = t.municipality_id
      JOIN categories c ON c.id = t.category_id
      LEFT JOIN segat_squads s ON s.id = t.squad_id
      LEFT JOIN ticket_resolutions r ON r.ticket_id = t.id
      WHERE t.id = $1;
    `;

    const rows = await this.dataSource.query(ticketSql, [ticketId]);
    if (!rows || rows.length === 0) {
      throw new NotFoundException('Ticket no encontrado');
    }

    const logs = await this.dataSource.query(
      `SELECT l.id, l.previous_status, l.new_status, l.reason, l.metadata, l.created_at,
              u.name AS changed_by_name, u.role AS changed_by_role
       FROM ticket_status_logs l
       LEFT JOIN users u ON u.id = l.changed_by_user_id
       WHERE l.ticket_id = $1
       ORDER BY l.created_at ASC;`,
      [ticketId],
    );

    return {
      success: true,
      data: {
        ...rows[0],
        status_logs: logs,
      },
    };
  }
}
