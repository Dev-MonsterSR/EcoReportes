import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Injectable()
export class AnalyticsService {
  constructor(private readonly dataSource: DataSource) {}

  /**
   * Panel de KPIs y Tiempos de Respuesta para MUNICIPALIDAD
   */
  async getMunicipalityKpis(municipalityId: string) {
    // 1. Estadísticas de tickets por estado
    const statusCountsSql = `
      SELECT status, COUNT(*) AS count
      FROM tickets
      WHERE municipality_id = $1
      GROUP BY status;
    `;
    const statusRows = await this.dataSource.query(statusCountsSql, [municipalityId]);

    // 2. Tiempo promedio de respuesta y resolución en horas
    const responseTimeSql = `
      SELECT
        COALESCE(ROUND(AVG(EXTRACT(EPOCH FROM (resolved_at - created_at))/3600.0)::numeric, 1), 0) AS avg_resolution_hours,
        COALESCE(ROUND(AVG(citizen_rating)::numeric, 2), 0) AS avg_citizen_rating,
        COUNT(citizen_rating) AS total_rated_tickets
      FROM tickets
      WHERE municipality_id = $1 AND status = 'RESOLVED';
    `;
    const responseTimeRows = await this.dataSource.query(responseTimeSql, [municipalityId]);

    // 3. Distribución por Categorías
    const categoryDistSql = `
      SELECT c.name, c.icon, COUNT(t.id) AS count
      FROM tickets t
      JOIN categories c ON c.id = t.category_id
      WHERE t.municipality_id = $1
      GROUP BY c.name, c.icon
      ORDER BY count DESC;
    `;
    const categoryRows = await this.dataSource.query(categoryDistSql, [municipalityId]);

    // 4. Rendimiento por Cuadrilla SEGAT
    const squadPerfSql = `
      SELECT s.id, s.name, s.shift, s.vehicle_plate,
             COUNT(t.id) FILTER (WHERE t.status = 'RESOLVED') AS resolved_tickets,
             COUNT(t.id) FILTER (WHERE t.status IN ('RECEIVED', 'IN_REVIEW', 'IN_PROGRESS')) AS pending_tickets,
             COALESCE(ROUND(AVG(EXTRACT(EPOCH FROM (t.resolved_at - t.created_at))/3600.0)::numeric, 1), 0) AS avg_hours
      FROM segat_squads s
      LEFT JOIN tickets t ON t.squad_id = s.id
      WHERE s.municipality_id = $1
      GROUP BY s.id, s.name, s.shift, s.vehicle_plate
      ORDER BY resolved_tickets DESC;
    `;
    const squadRows = await this.dataSource.query(squadPerfSql, [municipalityId]);

    return {
      success: true,
      data: {
        status_distribution: statusRows,
        performance_kpis: responseTimeRows[0] || {
          avg_resolution_hours: 0,
          avg_citizen_rating: 0,
          total_rated_tickets: 0,
        },
        category_distribution: categoryRows,
        squad_performance: squadRows,
      },
    };
  }

  /**
   * Métricas Globales para SUPER_ADMIN (Salud, Almacenamiento, Volumen Total)
   */
  async getGlobalMetrics() {
    const totalTicketsSql = `
      SELECT
        COUNT(*) AS total_tickets,
        COUNT(*) FILTER (WHERE status = 'RESOLVED') AS total_resolved,
        COUNT(*) FILTER (WHERE status = 'IN_PROGRESS') AS total_in_progress,
        COUNT(*) FILTER (WHERE status = 'RECEIVED') AS total_pending,
        COUNT(DISTINCT municipality_id) AS total_active_tenants
      FROM tickets;
    `;
    const ticketStats = await this.dataSource.query(totalTicketsSql);

    const municipalitiesSql = `
      SELECT id, name, code, status, subscription_plan,
             (SELECT COUNT(*) FROM tickets t WHERE t.municipality_id = m.id) AS tickets_count
      FROM municipalities m
      ORDER BY tickets_count DESC;
    `;
    const muniList = await this.dataSource.query(municipalitiesSql);

    return {
      success: true,
      system_health: {
        api_status: 'UP',
        postgis_database: 'CONNECTED',
        uptime_seconds: process.uptime(),
        memory_usage_mb: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
      },
      global_counters: ticketStats[0],
      tenants: muniList,
    };
  }
}
