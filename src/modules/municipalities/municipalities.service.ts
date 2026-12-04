import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Municipality } from '../../database/entities/municipality.entity';
import { User } from '../../database/entities/user.entity';
import { CreateMunicipalityDto } from './dto/create-municipality.dto';
import { UpdateMunicipalityDto } from './dto/update-municipality.dto';
import { MunicipalityStatus } from '../../common/enums/ticket-status.enum';
import { UserRole } from '../../common/enums/role.enum';

export interface DirectoryFilterDto {
  page?: number;
  limit?: number;
  search?: string;
  department?: string;
  province?: string;
  status?: MunicipalityStatus;
  type?: 'PROVINCIAL' | 'DISTRITAL';
}

@Injectable()
export class MunicipalitiesService {
  constructor(
    @InjectRepository(Municipality)
    private readonly municipalityRepo: Repository<Municipality>,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * Directorio Nacional de Municipalidades del Perú con filtros avanzados y paginación
   */
  async getDirectory(filter: DirectoryFilterDto) {
    const page = Math.max(1, Number(filter.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(filter.limit) || 20));
    const offset = (page - 1) * limit;

    const conditions: string[] = [];
    const params: any[] = [];

    if (filter.search) {
      params.push(`%${filter.search.trim().toLowerCase()}%`);
      const pIdx = params.length;
      conditions.push(`(
        LOWER(m.name) LIKE $${pIdx} OR 
        LOWER(m.code) LIKE $${pIdx} OR 
        LOWER(m.district) LIKE $${pIdx} OR 
        m.ubigeo LIKE $${pIdx}
      )`);
    }

    if (filter.department && filter.department !== 'ALL') {
      params.push(filter.department);
      conditions.push(`m.department = $${params.length}`);
    }

    if (filter.province && filter.province !== 'ALL') {
      params.push(filter.province);
      conditions.push(`m.province = $${params.length}`);
    }

    if (filter.status && (filter.status as any) !== 'ALL') {
      params.push(filter.status);
      conditions.push(`m.status = $${params.length}`);
    }

    if (filter.type && (filter.type as any) !== 'ALL') {
      params.push(filter.type);
      conditions.push(`m.municipality_type = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // Consulta de registros con GeoJSON y métricas
    const countSql = `SELECT COUNT(*) AS total FROM municipalities m ${whereClause};`;
    const countResult = await this.dataSource.query(countSql, params);
    const total = parseInt(countResult[0]?.total || '0', 10);

    const dataSql = `
      SELECT m.id, m.name, m.code, m.ubigeo, m.department, m.province, m.district,
             m.municipality_type, m.status, m.subscription_plan, m.contact_email, m.contact_phone,
             ST_AsGeoJSON(m.geofence) AS geofence, m.created_at, m.updated_at,
             (SELECT COUNT(*) FROM segat_squads s WHERE s.municipality_id = m.id AND s.is_active = true) AS active_squads_count,
             (SELECT COUNT(*) FROM tickets t WHERE t.municipality_id = m.id) AS total_tickets_count,
             (SELECT COUNT(*) FROM tickets t WHERE t.municipality_id = m.id AND t.status = 'RESOLVED') AS resolved_tickets_count
      FROM municipalities m
      ${whereClause}
      ORDER BY 
        CASE m.status WHEN 'ACTIVE' THEN 1 WHEN 'SUSPENDED' THEN 2 ELSE 3 END,
        m.department ASC, m.name ASC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2};
    `;

    const records = await this.dataSource.query(dataSql, [...params, limit, offset]);
    const parsedRecords = records.map((item: any) => ({
      ...item,
      active_squads_count: parseInt(item.active_squads_count, 10) || 0,
      total_tickets_count: parseInt(item.total_tickets_count, 10) || 0,
      resolved_tickets_count: parseInt(item.resolved_tickets_count, 10) || 0,
      geofence: item.geofence ? JSON.parse(item.geofence) : null,
    }));

    // Obtener listas únicas de departamentos y provincias para filtros
    const departmentsResult = await this.dataSource.query(
      `SELECT DISTINCT department FROM municipalities WHERE department IS NOT NULL ORDER BY department ASC;`
    );
    const departments = departmentsResult.map((r: any) => r.department);

    // Contadores de estado
    const statsResult = await this.dataSource.query(`
      SELECT 
        COUNT(*) AS total_national,
        COUNT(*) FILTER (WHERE status = 'ACTIVE') AS total_active,
        COUNT(*) FILTER (WHERE status = 'SUSPENDED') AS total_suspended,
        COUNT(*) FILTER (WHERE status = 'INACTIVE') AS total_inactive
      FROM municipalities;
    `);

    return {
      success: true,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      stats: statsResult[0],
      departments,
      data: parsedRecords,
    };
  }

  /**
   * Habilita, suspende o modifica suscripción en un solo clic
   */
  async updateSubscription(
    id: string,
    dto: { status: MunicipalityStatus; subscription_plan?: string }
  ) {
    const muni = await this.findOne(id);

    const updateFields: string[] = ['status = $2'];
    const params: any[] = [id, dto.status];

    if (dto.subscription_plan) {
      updateFields.push('subscription_plan = $3');
      params.push(dto.subscription_plan);
    }
    updateFields.push('updated_at = NOW()');

    const sql = `
      UPDATE municipalities 
      SET ${updateFields.join(', ')}
      WHERE id = $1
      RETURNING id, name, code, ubigeo, department, province, district, status, subscription_plan, updated_at;
    `;

    const result = await this.dataSource.query(sql, params);
    return {
      success: true,
      message: `Suscripción de '${muni.data.name}' actualizada a ${dto.status} (${dto.subscription_plan || muni.data.subscription_plan})`,
      data: result[0],
    };
  }

  /**
   * Crea el usuario administrador institucional para una municipalidad
   */
  async createAdminUser(
    municipalityId: string,
    dto: { name?: string; full_name?: string; email: string; password?: string; phone?: string }
  ) {
    const muni = await this.findOne(municipalityId);

    const userRepo = this.dataSource.getRepository(User);
    const existing = await userRepo.findOne({
      where: { email: dto.email.toLowerCase().trim() },
    });

    if (existing) {
      throw new ConflictException(`Ya existe un usuario con el correo ${dto.email}`);
    }

    const plainPassword = dto.password || 'EcoReportes2026!';
    const password_hash = await bcrypt.hash(plainPassword, 10);
    const adminName = dto.name || dto.full_name || `Admin ${muni.data.name}`;

    const newUser = userRepo.create({
      name: adminName,
      email: dto.email.toLowerCase().trim(),
      phone: dto.phone || muni.data.contact_phone || null,
      role: UserRole.MUNICIPALIDAD,
      municipality_id: municipalityId,
      password_hash,
      is_active: true,
    });

    const saved = await userRepo.save(newUser);

    return {
      success: true,
      message: `Usuario Administrador creado para ${muni.data.name}`,
      data: {
        id: saved.id,
        name: saved.name,
        email: saved.email,
        role: saved.role,
        municipality_id: saved.municipality_id,
        initial_password: plainPassword,
      },
    };
  }

  /**
   * Crea un nuevo Tenant municipal con su polígono PostGIS (SRID 4326)
   */
  async create(dto: CreateMunicipalityDto): Promise<any> {
    const existing = await this.municipalityRepo.findOne({
      where: { code: dto.code.toUpperCase().trim() },
    });

    if (existing) {
      throw new ConflictException(`Ya existe una municipalidad con el código ${dto.code}`);
    }

    const geoJsonString =
      typeof dto.geofence === 'string'
        ? dto.geofence
        : JSON.stringify(dto.geofence);

    const query = `
      INSERT INTO municipalities (
        name, code, status, subscription_plan, contact_email, contact_phone, geofence
      ) VALUES (
        $1, $2, $3, $4, $5, $6, ST_SetSRID(ST_GeomFromGeoJSON($7), 4326)
      )
      RETURNING id, name, code, status, subscription_plan, contact_email, contact_phone,
                ST_AsGeoJSON(geofence) AS geofence, created_at, updated_at;
    `;

    try {
      const result = await this.dataSource.query(query, [
        dto.name,
        dto.code.toUpperCase().trim(),
        dto.status || MunicipalityStatus.ACTIVE,
        dto.subscription_plan || 'ENTERPRISE',
        dto.contact_email,
        dto.contact_phone || null,
        geoJsonString,
      ]);

      const inserted = result[0];
      if (inserted && inserted.geofence) {
        inserted.geofence = JSON.parse(inserted.geofence);
      }
      return {
        success: true,
        message: 'Municipalidad creada exitosamente',
        data: inserted,
      };
    } catch (err: any) {
      throw new BadRequestException(
        `Error procesando geometría del polígono geofence: ${err.message}`,
      );
    }
  }

  /**
   * Lista todas las municipalidades (Con soporte de GeoJSON para el visor de SuperAdmin)
   */
  async findAll(): Promise<any> {
    const query = `
      SELECT m.id, m.name, m.code, m.ubigeo, m.department, m.province, m.district,
             m.status, m.subscription_plan, m.contact_email, m.contact_phone,
             ST_AsGeoJSON(m.geofence) AS geofence, m.created_at, m.updated_at,
             (SELECT COUNT(*) FROM segat_squads s WHERE s.municipality_id = m.id AND s.is_active = true) AS active_squads_count,
             (SELECT COUNT(*) FROM tickets t WHERE t.municipality_id = m.id) AS total_tickets_count,
             (SELECT COUNT(*) FROM tickets t WHERE t.municipality_id = m.id AND t.status = 'RESOLVED') AS resolved_tickets_count
      FROM municipalities m
      ORDER BY m.department ASC, m.name ASC;
    `;

    const records = await this.dataSource.query(query);
    const parsed = records.map((item: any) => ({
      ...item,
      active_squads_count: parseInt(item.active_squads_count, 10) || 0,
      total_tickets_count: parseInt(item.total_tickets_count, 10) || 0,
      resolved_tickets_count: parseInt(item.resolved_tickets_count, 10) || 0,
      geofence: item.geofence ? JSON.parse(item.geofence) : null,
    }));

    return {
      success: true,
      count: parsed.length,
      data: parsed,
    };
  }

  /**
   * Obtiene el detalle de una municipalidad por UUID
   */
  async findOne(id: string): Promise<any> {
    const query = `
      SELECT m.id, m.name, m.code, m.ubigeo, m.department, m.province, m.district,
             m.status, m.subscription_plan, m.contact_email, m.contact_phone,
             ST_AsGeoJSON(m.geofence) AS geofence, m.created_at, m.updated_at,
             (SELECT COUNT(*) FROM segat_squads s WHERE s.municipality_id = m.id) AS squads_count,
             (SELECT COUNT(*) FROM tickets t WHERE t.municipality_id = m.id) AS total_tickets
      FROM municipalities m
      WHERE m.id = $1;
    `;

    const records = await this.dataSource.query(query, [id]);
    if (!records || records.length === 0) {
      throw new NotFoundException(`Municipalidad con ID ${id} no encontrada`);
    }

    const item = records[0];
    item.geofence = item.geofence ? JSON.parse(item.geofence) : null;
    return {
      success: true,
      data: item,
    };
  }

  /**
   * Actualiza el estado o polígono de una municipalidad
   */
  async update(id: string, dto: UpdateMunicipalityDto): Promise<any> {
    await this.findOne(id);

    const setClauses: string[] = [];
    const params: any[] = [id];
    let pIdx = 2;

    if (dto.name) {
      setClauses.push(`name = $${pIdx++}`);
      params.push(dto.name);
    }
    if (dto.code) {
      setClauses.push(`code = $${pIdx++}`);
      params.push(dto.code.toUpperCase().trim());
    }
    if (dto.status) {
      setClauses.push(`status = $${pIdx++}`);
      params.push(dto.status);
    }
    if (dto.subscription_plan) {
      setClauses.push(`subscription_plan = $${pIdx++}`);
      params.push(dto.subscription_plan);
    }
    if (dto.contact_email) {
      setClauses.push(`contact_email = $${pIdx++}`);
      params.push(dto.contact_email);
    }
    if (dto.contact_phone) {
      setClauses.push(`contact_phone = $${pIdx++}`);
      params.push(dto.contact_phone);
    }
    if (dto.geofence) {
      const geoJsonString =
        typeof dto.geofence === 'string'
          ? dto.geofence
          : JSON.stringify(dto.geofence);
      setClauses.push(`geofence = ST_SetSRID(ST_GeomFromGeoJSON($${pIdx++}), 4326)`);
      params.push(geoJsonString);
    }

    if (setClauses.length === 0) {
      return this.findOne(id);
    }

    setClauses.push(`updated_at = NOW()`);

    const sql = `
      UPDATE municipalities
      SET ${setClauses.join(', ')}
      WHERE id = $1
      RETURNING id, name, code, ubigeo, department, province, district, status, subscription_plan, contact_email, contact_phone,
                ST_AsGeoJSON(geofence) AS geofence, updated_at;
    `;

    const result = await this.dataSource.query(sql, params);
    const updated = result[0];
    if (updated && updated.geofence) {
      updated.geofence = JSON.parse(updated.geofence);
    }

    return {
      success: true,
      message: 'Municipalidad actualizada correctamente',
      data: updated,
    };
  }

  async updateStatus(id: string, status: MunicipalityStatus): Promise<any> {
    return this.update(id, { status });
  }
}
