import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { CreateSquadDto } from './dto/create-squad.dto';
import { UpdateSquadDto } from './dto/update-squad.dto';

@Injectable()
export class SquadsService {
  constructor(private readonly dataSource: DataSource) {}

  /**
   * Crea una nueva cuadrilla SEGAT vinculada a la municipalidad
   */
  async create(municipalityId: string, dto: CreateSquadDto) {
    let quadrantClause = 'NULL';
    const params: any[] = [
      municipalityId,
      dto.name,
      dto.shift,
      dto.vehicle_plate || null,
      dto.supervisor_id || null,
    ];

    if (dto.quadrant) {
      const geoJsonStr =
        typeof dto.quadrant === 'string'
          ? dto.quadrant
          : JSON.stringify(dto.quadrant);
      params.push(geoJsonStr);
      quadrantClause = `ST_SetSRID(ST_GeomFromGeoJSON($${params.length}), 4326)`;
    }

    const sql = `
      INSERT INTO segat_squads (
        municipality_id, name, shift, vehicle_plate, supervisor_id, quadrant
      ) VALUES (
        $1, $2, $3, $4, $5, ${quadrantClause}
      )
      RETURNING id, municipality_id, name, shift, vehicle_plate, supervisor_id,
                ST_AsGeoJSON(quadrant) AS quadrant, is_active, created_at;
    `;

    try {
      const result = await this.dataSource.query(sql, params);
      const squad = result[0];
      if (squad && squad.quadrant) {
        squad.quadrant = JSON.parse(squad.quadrant);
      }
      return {
        success: true,
        message: 'Cuadrilla SEGAT creada exitosamente',
        data: squad,
      };
    } catch (err: any) {
      throw new BadRequestException(`Error creando cuadrilla: ${err.message}`);
    }
  }

  /**
   * Lista las cuadrillas de una municipalidad junto con su carga laboral activa
   */
  async findByMunicipality(municipalityId: string) {
    const sql = `
      SELECT s.id, s.municipality_id, s.name, s.shift, s.vehicle_plate, s.is_active,
             s.supervisor_id, u.name AS supervisor_name, u.email AS supervisor_email, u.phone AS supervisor_phone,
             ST_AsGeoJSON(s.quadrant) AS quadrant, s.created_at,
             (SELECT COUNT(*) FROM tickets t WHERE t.squad_id = s.id AND t.status IN ('RECEIVED', 'IN_REVIEW', 'IN_PROGRESS')) AS active_tickets_count,
             (SELECT COUNT(*) FROM tickets t WHERE t.squad_id = s.id AND t.status = 'RESOLVED') AS resolved_tickets_count
      FROM segat_squads s
      LEFT JOIN users u ON u.id = s.supervisor_id
      WHERE s.municipality_id = $1
      ORDER BY s.created_at ASC;
    `;

    const records = await this.dataSource.query(sql, [municipalityId]);
    const parsed = records.map((item: any) => ({
      ...item,
      active_tickets_count: parseInt(item.active_tickets_count, 10) || 0,
      resolved_tickets_count: parseInt(item.resolved_tickets_count, 10) || 0,
      quadrant: item.quadrant ? JSON.parse(item.quadrant) : null,
    }));

    return {
      success: true,
      count: parsed.length,
      data: parsed,
    };
  }

  /**
   * Obtiene una cuadrilla por su ID verificando aislamiento de inquilino
   */
  async findOne(municipalityId: string, squadId: string) {
    const sql = `
      SELECT s.id, s.municipality_id, s.name, s.shift, s.vehicle_plate, s.is_active,
             s.supervisor_id, u.name AS supervisor_name, u.email AS supervisor_email, u.phone AS supervisor_phone,
             ST_AsGeoJSON(s.quadrant) AS quadrant, s.created_at
      FROM segat_squads s
      LEFT JOIN users u ON u.id = s.supervisor_id
      WHERE s.id = $1 AND s.municipality_id = $2;
    `;

    const records = await this.dataSource.query(sql, [squadId, municipalityId]);
    if (!records || records.length === 0) {
      throw new NotFoundException('Cuadrilla no encontrada o no pertenece a su municipalidad');
    }

    const item = records[0];
    item.quadrant = item.quadrant ? JSON.parse(item.quadrant) : null;
    return {
      success: true,
      data: item,
    };
  }

  /**
   * Actualiza los datos de la cuadrilla o su cuadrante espacial
   */
  async update(municipalityId: string, squadId: string, dto: UpdateSquadDto) {
    await this.findOne(municipalityId, squadId);

    const setClauses: string[] = [];
    const params: any[] = [squadId, municipalityId];
    let pIdx = 3;

    if (dto.name) {
      setClauses.push(`name = $${pIdx++}`);
      params.push(dto.name);
    }
    if (dto.shift) {
      setClauses.push(`shift = $${pIdx++}`);
      params.push(dto.shift);
    }
    if (dto.vehicle_plate !== undefined) {
      setClauses.push(`vehicle_plate = $${pIdx++}`);
      params.push(dto.vehicle_plate);
    }
    if (dto.supervisor_id !== undefined) {
      setClauses.push(`supervisor_id = $${pIdx++}`);
      params.push(dto.supervisor_id);
    }
    if (dto.is_active !== undefined) {
      setClauses.push(`is_active = $${pIdx++}`);
      params.push(dto.is_active);
    }
    if (dto.quadrant) {
      const geoJsonStr =
        typeof dto.quadrant === 'string'
          ? dto.quadrant
          : JSON.stringify(dto.quadrant);
      setClauses.push(`quadrant = ST_SetSRID(ST_GeomFromGeoJSON($${pIdx++}), 4326)`);
      params.push(geoJsonStr);
    }

    if (setClauses.length === 0) {
      return this.findOne(municipalityId, squadId);
    }

    setClauses.push(`updated_at = NOW()`);

    const sql = `
      UPDATE segat_squads
      SET ${setClauses.join(', ')}
      WHERE id = $1 AND municipality_id = $2
      RETURNING id, municipality_id, name, shift, vehicle_plate, supervisor_id,
                ST_AsGeoJSON(quadrant) AS quadrant, is_active, updated_at;
    `;

    const result = await this.dataSource.query(sql, params);
    const updated = result[0];
    if (updated && updated.quadrant) {
      updated.quadrant = JSON.parse(updated.quadrant);
    }

    return {
      success: true,
      message: 'Cuadrilla actualizada exitosamente',
      data: updated,
    };
  }
}
