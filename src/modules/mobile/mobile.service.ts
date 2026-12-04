import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  UnprocessableEntityException,
  Logger,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { StorageService } from '../storage/storage.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateTicketDto } from '../tickets/dto/create-ticket.dto';
import { CloseTicketDto } from '../tickets/dto/close-ticket.dto';
import { RateTicketDto } from '../tickets/dto/update-ticket-status.dto';
import { TicketStatus, MunicipalityStatus } from '../../common/enums/ticket-status.enum';
import { UserRole } from '../../common/enums/role.enum';
import * as crypto from 'crypto';

@Injectable()
export class MobileService {
  private readonly logger = new Logger(MobileService.name);
  private readonly MAX_PROXIMITY_METERS = 50;

  constructor(
    private readonly dataSource: DataSource,
    private readonly storageService: StorageService,
    private readonly notificationsService: NotificationsService,
  ) {}

  // =========================================================================
  // 1. ENDPOINTS MÓVILES CIUDADANO
  // =========================================================================

  /**
   * Creación de denuncia ciudadana (< 20s, purga EXIF y enrutamiento PostGIS)
   */
  async createCitizenTicket(
    dto: CreateTicketDto,
    photoBeforeFile: Express.Multer.File,
    citizenUser?: any,
  ) {
    if (!photoBeforeFile) {
      throw new BadRequestException('La fotografía del "Antes" es obligatoria');
    }

    const { latitude, longitude, category_id, address_reference, description, is_anonymous } = dto;

    // 1. Guardar y purgar metadatos EXIF si es anónimo
    const uploadResult = await this.storageService.processAndSaveImage(
      photoBeforeFile,
      { subfolder: 'tickets', isAnonymous: !!is_anonymous },
    );

    // 2. Enrutamiento PostGIS con ST_Contains
    const findMuniSql = `
      SELECT id, name, code, status, subscription_plan
      FROM municipalities
      WHERE ST_Contains(geofence, ST_SetSRID(ST_MakePoint($1, $2), 4326))
      LIMIT 1;
    `;
    const muniRows = await this.dataSource.query(findMuniSql, [longitude, latitude]);

    if (!muniRows || muniRows.length === 0) {
      throw new BadRequestException(
        `La ubicación [Lat: ${latitude}, Lon: ${longitude}] no pertenece a la cobertura de ninguna municipalidad suscrita`,
      );
    }

    const municipality = muniRows[0];
    if (municipality.status !== MunicipalityStatus.ACTIVE) {
      throw new ForbiddenException(
        `La Municipalidad de '${municipality.name}' tiene su suscripción ${municipality.status}. Temporalmente no disponible.`,
      );
    }

    // 3. Despacho a cuadrilla SEGAT
    const findSquadSql = `
      SELECT s.id, s.name, s.supervisor_id,
             (SELECT COUNT(*) FROM tickets t WHERE t.squad_id = s.id AND t.status IN ('RECEIVED', 'IN_REVIEW', 'IN_PROGRESS')) AS load
      FROM segat_squads s
      WHERE s.municipality_id = $1 AND s.is_active = true
        AND (s.quadrant IS NOT NULL AND ST_Contains(s.quadrant, ST_SetSRID(ST_MakePoint($2, $3), 4326)))
      ORDER BY load ASC LIMIT 1;
    `;
    let assignedSquad: any = (await this.dataSource.query(findSquadSql, [municipality.id, longitude, latitude]))[0];

    if (!assignedSquad) {
      const fallbackSql = `
        SELECT s.id, s.name, s.supervisor_id,
               (SELECT COUNT(*) FROM tickets t WHERE t.squad_id = s.id AND t.status IN ('RECEIVED', 'IN_REVIEW', 'IN_PROGRESS')) AS load
        FROM segat_squads s
        WHERE s.municipality_id = $1 AND s.is_active = true
        ORDER BY load ASC LIMIT 1;
      `;
      assignedSquad = (await this.dataSource.query(fallbackSql, [municipality.id]))[0];
    }

    const year = new Date().getFullYear();
    const randomCode = crypto.randomBytes(3).toString('hex').toUpperCase();
    const ticketNumber = `ECO-${year}-${randomCode}`;

    const citizenId = is_anonymous ? null : citizenUser?.id || null;
    const citizenPhoneHash = dto.phone
      ? crypto.createHash('sha256').update(dto.phone).digest('hex')
      : null;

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

    await this.dataSource.query(
      `INSERT INTO ticket_status_logs (ticket_id, changed_by_user_id, previous_status, new_status, reason, metadata)
       VALUES ($1, $2, NULL, $3, $4, $5)`,
      [
        createdTicket.id,
        citizenId,
        TicketStatus.RECEIVED,
        'Reporte ambiental móvil registrado y enrutado por PostGIS',
        JSON.stringify({
          municipality_name: municipality.name,
          squad_assigned: assignedSquad?.name || 'Despacho central',
          is_anonymous: !!is_anonymous,
        }),
      ],
    );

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
      message: 'Denuncia registrada y despachada con éxito',
      data: {
        ticket: createdTicket,
        municipality: { id: municipality.id, name: municipality.name },
        squad: assignedSquad ? { id: assignedSquad.id, name: assignedSquad.name } : null,
      },
    };
  }

  /**
   * Seguimiento en tiempo real de un ticket por número (para app móvil)
   */
  async trackTicketByNumber(ticketNumber: string) {
    const cleanNumber = ticketNumber.trim().toUpperCase();

    const sql = `
      SELECT t.id, t.ticket_number, t.status, t.priority, t.latitude, t.longitude,
             t.address_reference, t.description, t.photo_before_url, t.citizen_rating, t.citizen_feedback,
             t.created_at, t.resolved_at,
             m.name AS municipality_name,
             c.name AS category_name, c.icon AS category_icon, c.sla_hours,
             s.name AS squad_name,
             r.photo_after_url, r.distance_to_incident_meters, r.checklist_area_cleaned, r.supervisor_notes
      FROM tickets t
      JOIN municipalities m ON m.id = t.municipality_id
      JOIN categories c ON c.id = t.category_id
      LEFT JOIN segat_squads s ON s.id = t.squad_id
      LEFT JOIN ticket_resolutions r ON r.ticket_id = t.id
      WHERE t.ticket_number = $1;
    `;

    const records = await this.dataSource.query(sql, [cleanNumber]);
    if (!records || records.length === 0) {
      throw new NotFoundException(`Ticket con número ${cleanNumber} no encontrado`);
    }

    const ticket = records[0];

    // Obtener timeline de auditoría
    const logs = await this.dataSource.query(
      `SELECT l.id, l.previous_status, l.new_status, l.reason, l.created_at
       FROM ticket_status_logs l
       WHERE l.ticket_id = $1
       ORDER BY l.created_at ASC;`,
      [ticket.id],
    );

    // Etapas estandarizadas para renderizar la barra de progreso en Flutter / React Native
    const stages = [
      { key: 'RECEIVED', label: 'Reporte Recibido', completed: true },
      {
        key: 'IN_REVIEW',
        label: 'En Despacho / Asignado',
        completed: ['IN_REVIEW', 'IN_PROGRESS', 'RESOLVED'].includes(ticket.status),
      },
      {
        key: 'IN_PROGRESS',
        label: 'Cuadrilla en Sitio',
        completed: ['IN_PROGRESS', 'RESOLVED'].includes(ticket.status),
      },
      {
        key: 'RESOLVED',
        label: 'Limpieza Culminada',
        completed: ticket.status === 'RESOLVED',
      },
    ];

    return {
      success: true,
      data: {
        ticket,
        stages,
        timeline: logs,
      },
    };
  }

  /**
   * Listar denuncias del ciudadano autenticado
   */
  async getCitizenTickets(userId: string) {
    const sql = `
      SELECT t.id, t.ticket_number, t.status, t.priority, t.latitude, t.longitude,
             t.address_reference, t.photo_before_url, t.created_at, t.resolved_at,
             m.name AS municipality_name, c.name AS category_name, c.icon AS category_icon,
             r.photo_after_url
      FROM tickets t
      JOIN municipalities m ON m.id = t.municipality_id
      JOIN categories c ON c.id = t.category_id
      LEFT JOIN ticket_resolutions r ON r.ticket_id = t.id
      WHERE t.citizen_id = $1
      ORDER BY t.created_at DESC;
    `;
    const records = await this.dataSource.query(sql, [userId]);
    return {
      success: true,
      count: records.length,
      data: records,
    };
  }

  /**
   * Guías y cápsulas educativas ambientales para la App Ciudadana
   */
  async getEducationalGuides() {
    return {
      success: true,
      data: [
        {
          id: 'guide-01',
          title: 'Segregación Correcta en Fuente',
          category: 'Reciclaje',
          icon: 'recycle',
          readTime: '2 min',
          summary: 'Separa botellas plásticas (PET), latas y cartones limpios y secos en bolsas verdes.',
          content: 'Al separar tus residuos inorgánicos aprovechables permites que los recicladores formalizados recolecten material limpio y reduzcas en un 40% el volumen que va al botadero.',
        },
        {
          id: 'guide-02',
          title: 'Horarios de Recojo de Residuos en tu Distrito',
          category: 'Limpieza Pública',
          icon: 'clock',
          readTime: '1 min',
          summary: 'Saca tus bolsas 30 minutos antes de la hora programada para evitar roturas por animales.',
          content: 'El camión compactador de SEGAT realiza el recorrido de lunes a sábado según el turno asignado a tu sector. No saques basura fuera de hora para evitar multas municipales.',
        },
        {
          id: 'guide-03',
          title: '¿Qué hacer con el desmonte de construcción?',
          category: 'Escombros',
          icon: 'truck',
          readTime: '3 min',
          summary: 'Está prohibido arrojar desmonte en bermas y parques. Solicita el servicio de volquete municipal.',
          content: 'Arrojar restos de ladrillo o concreto en la vía pública acarrea una sanción equivalente al 50% de la UIT. Coordina con la gerencia de medio ambiente de tu municipalidad.',
        },
        {
          id: 'guide-04',
          title: 'Peligro: Prohibida la Quema de Basura',
          category: 'Salud y Aire Limpio',
          icon: 'flame',
          readTime: '2 min',
          summary: 'La combustión de plástico emite dioxinas cancerígenas que afectan a niños y ancianos.',
          content: 'Quemar hojas secas o basura en descampados contamina el aire comunitario y está tipificado como delito ambiental. Denúncialo de inmediato con EcoReportes.',
        },
      ],
    };
  }

  // =========================================================================
  // 2. ENDPOINTS MÓVILES SEGAT (SUPERVISOR DE CUADRILLA)
  // =========================================================================

  /**
   * Ruta diaria con enlaces de navegación Waze y Google Maps
   */
  async getSegatRoute(supervisorId: string) {
    const sql = `
      SELECT t.id, t.ticket_number, t.status, t.priority, t.latitude, t.longitude,
             t.address_reference, t.description, t.photo_before_url, t.created_at,
             c.name AS category_name, c.icon AS category_icon, c.sla_hours,
             s.name AS squad_name, s.vehicle_plate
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

    // Enriquecer cada ticket con enlaces de navegación GPS profunda
    const enriched = records.map((t: any) => ({
      ...t,
      waze_deep_link: `https://waze.com/ul?ll=${t.latitude},${t.longitude}&navigate=yes`,
      google_maps_link: `https://www.google.com/maps/dir/?api=1&destination=${t.latitude},${t.longitude}`,
    }));

    return {
      success: true,
      count: enriched.length,
      data: enriched,
    };
  }

  /**
   * Supervisor marca IN_PROGRESS al llegar físicamente al lugar
   */
  async startWork(ticketId: string, supervisorUser: any) {
    const ticketRows = await this.dataSource.query(
      `SELECT t.id, t.ticket_number, t.status, t.municipality_id, m.name AS municipality_name
       FROM tickets t
       JOIN municipalities m ON m.id = t.municipality_id
       WHERE t.id = $1;`,
      [ticketId]
    );

    if (!ticketRows || ticketRows.length === 0) {
      throw new NotFoundException(`Ticket ${ticketId} no encontrado`);
    }

    const ticket = ticketRows[0];

    if (ticket.status === TicketStatus.RESOLVED) {
      throw new BadRequestException('El ticket ya está en estado RESOLVED');
    }

    await this.dataSource.query(
      `UPDATE tickets SET status = 'IN_PROGRESS', updated_at = NOW() WHERE id = $1`,
      [ticketId]
    );

    await this.dataSource.query(
      `INSERT INTO ticket_status_logs (ticket_id, changed_by_user_id, previous_status, new_status, reason)
       VALUES ($1, $2, $3, 'IN_PROGRESS', 'Cuadrilla SEGAT arribó al sitio e inició labores de limpieza')`,
      [ticketId, supervisorUser.id, ticket.status]
    );

    this.notificationsService.sendStatusChangeNotification({
      ticketNumber: ticket.ticket_number,
      previousStatus: ticket.status,
      newStatus: TicketStatus.IN_PROGRESS,
      municipalityName: ticket.municipality_name,
      message: `La cuadrilla de SEGAT ha llegado al lugar y está trabajando en el reporte ${ticket.ticket_number}`,
    });

    return {
      success: true,
      message: `Ticket ${ticket.ticket_number} puesto en marcha (IN_PROGRESS)`,
      data: { ticket_id: ticketId, status: TicketStatus.IN_PROGRESS },
    };
  }

  /**
   * Cierre Operativo Móvil con validación PostGIS < 50m
   */
  async closeTicketMobile(
    ticketId: string,
    dto: CloseTicketDto,
    photoAfterFile: Express.Multer.File,
    supervisorUser: any,
  ) {
    if (!photoAfterFile) {
      throw new BadRequestException('La foto del "Después" (lugar limpio) es obligatoria');
    }

    const ticketRows = await this.dataSource.query(
      `SELECT t.id, t.ticket_number, t.municipality_id, t.status, t.latitude, t.longitude, m.name AS municipality_name
       FROM tickets t
       JOIN municipalities m ON m.id = t.municipality_id
       WHERE t.id = $1;`,
      [ticketId]
    );

    if (!ticketRows || ticketRows.length === 0) {
      throw new NotFoundException(`Ticket ${ticketId} no encontrado`);
    }
    const ticket = ticketRows[0];

    if (ticket.status === TicketStatus.RESOLVED) {
      throw new BadRequestException('Este ticket ya fue cerrado previamente');
    }

    const { closure_latitude, closure_longitude } = dto;

    // Validación PostGIS ST_DistanceSphere
    const distResult = await this.dataSource.query(
      `SELECT ST_DistanceSphere(location, ST_SetSRID(ST_MakePoint($1, $2), 4326)) AS distance_meters
       FROM tickets WHERE id = $3;`,
      [closure_longitude, closure_latitude, ticketId]
    );

    const distanceMeters = parseFloat(distResult[0]?.distance_meters || '999999');

    if (distanceMeters > this.MAX_PROXIMITY_METERS) {
      throw new UnprocessableEntityException({
        statusCode: 422,
        error: 'Unprocessable Entity',
        message: `Validación antifraude fallida: El supervisor se encuentra a ${distanceMeters.toFixed(1)} metros del incidente. El cierre operativo exige estar a menos de 50 metros.`,
        distance_meters: Math.round(distanceMeters * 10) / 10,
        max_allowed_meters: this.MAX_PROXIMITY_METERS,
      });
    }

    const uploadResult = await this.storageService.processAndSaveImage(photoAfterFile, {
      subfolder: 'resolutions',
      isAnonymous: false,
    });

    const resolutionResult = await this.dataSource.query(
      `INSERT INTO ticket_resolutions (
        ticket_id, supervisor_id, photo_after_url, closure_latitude, closure_longitude,
        closure_location, distance_to_incident_meters, checklist_area_cleaned,
        checklist_waste_disposed, checklist_truck_weight_kg, supervisor_notes
      ) VALUES (
        $1, $2, $3, $4, $5, ST_SetSRID(ST_MakePoint($5, $4), 4326),
        $6, $7, $8, $9, $10
      ) RETURNING id, photo_after_url, distance_to_incident_meters, created_at;`,
      [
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
      ]
    );

    await this.dataSource.query(
      `UPDATE tickets SET status = 'RESOLVED', resolved_at = NOW(), updated_at = NOW() WHERE id = $1`,
      [ticketId]
    );

    await this.dataSource.query(
      `INSERT INTO ticket_status_logs (ticket_id, changed_by_user_id, previous_status, new_status, reason, metadata)
       VALUES ($1, $2, $3, 'RESOLVED', 'Cierre operativo verificado en campo con foto del Después y validación GPS < 50m', $4)`,
      [
        ticketId,
        supervisorUser.id,
        ticket.status,
        JSON.stringify({
          distance_meters: Math.round(distanceMeters * 10) / 10,
          checklist: {
            cleaned: dto.checklist_area_cleaned !== false,
            disposed: dto.checklist_waste_disposed !== false,
            weight_kg: dto.checklist_truck_weight_kg,
          },
        }),
      ]
    );

    this.notificationsService.sendStatusChangeNotification({
      ticketNumber: ticket.ticket_number,
      previousStatus: ticket.status,
      newStatus: TicketStatus.RESOLVED,
      municipalityName: ticket.municipality_name,
      message: `¡Tu reporte ${ticket.ticket_number} ha sido resuelto por la cuadrilla SEGAT! Puedes revisar la foto del Antes y Después y calificar la atención.`,
    });

    return {
      success: true,
      message: `Ticket ${ticket.ticket_number} cerrado con éxito. Distancia validada: ${distanceMeters.toFixed(1)}m.`,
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
   * Sincronización offline en lote para cuando la cuadrilla recupera cobertura
   */
  async offlineSyncClosures(
    closures: Array<{
      ticket_id: string;
      closure_latitude: number;
      closure_longitude: number;
      photo_after_url?: string;
      checklist_area_cleaned?: boolean;
      checklist_waste_disposed?: boolean;
      supervisor_notes?: string;
    }>,
    supervisorUser: any
  ) {
    const results: any[] = [];

    for (const item of closures) {
      try {
        const distResult = await this.dataSource.query(
          `SELECT ST_DistanceSphere(location, ST_SetSRID(ST_MakePoint($1, $2), 4326)) AS distance_meters
           FROM tickets WHERE id = $3;`,
          [item.closure_longitude, item.closure_latitude, item.ticket_id]
        );
        const distanceMeters = parseFloat(distResult[0]?.distance_meters || '999999');

        if (distanceMeters <= this.MAX_PROXIMITY_METERS) {
          await this.dataSource.query(
            `INSERT INTO ticket_resolutions (
              ticket_id, supervisor_id, photo_after_url, closure_latitude, closure_longitude,
              closure_location, distance_to_incident_meters, checklist_area_cleaned, checklist_waste_disposed, supervisor_notes
            ) VALUES (
              $1, $2, $3, $4, $5, ST_SetSRID(ST_MakePoint($5, $4), 4326), $6, $7, $8, $9
            ) ON CONFLICT (ticket_id) DO NOTHING;`,
            [
              item.ticket_id,
              supervisorUser.id,
              item.photo_after_url || '/uploads/resolutions/default_resolution.webp',
              item.closure_latitude,
              item.closure_longitude,
              distanceMeters,
              item.checklist_area_cleaned !== false,
              item.checklist_waste_disposed !== false,
              item.supervisor_notes || 'Sincronizado vía offline-sync',
            ]
          );

          await this.dataSource.query(
            `UPDATE tickets SET status = 'RESOLVED', resolved_at = NOW() WHERE id = $1`,
            [item.ticket_id]
          );

          results.push({ ticket_id: item.ticket_id, status: 'SYNCED', distance_meters: distanceMeters });
        } else {
          results.push({
            ticket_id: item.ticket_id,
            status: 'REJECTED_DISTANCE',
            distance_meters: distanceMeters,
          });
        }
      } catch (err: any) {
        results.push({ ticket_id: item.ticket_id, status: 'ERROR', error: err.message });
      }
    }

    return {
      success: true,
      message: `Sincronización procesada para ${closures.length} cierres`,
      results,
    };
  }
}
