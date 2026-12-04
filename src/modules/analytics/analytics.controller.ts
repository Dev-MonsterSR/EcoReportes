import { Controller, Get, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { TenantScoped } from '../../common/decorators/tenant-scoped.decorator';
import { UserRole } from '../../common/enums/role.enum';

@ApiTags('6. Analítica y KPIs Operativos')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @UseGuards(TenantGuard)
  @TenantScoped()
  @Roles(UserRole.MUNICIPALIDAD, UserRole.SUPER_ADMIN)
  @Get('municipality-kpis')
  @ApiOperation({
    summary: 'Panel de KPIs de la Municipalidad (MUNICIPALIDAD)',
    description:
      'Calcula tiempo promedio de resolución (horas), calificación ciudadana (estrellas), distribución por categorías y rendimiento por cuadrilla SEGAT.',
  })
  async getMunicipalityKpis(@Req() req: any) {
    return this.analyticsService.getMunicipalityKpis(req.tenantId);
  }

  @Roles(UserRole.SUPER_ADMIN)
  @Get('global-metrics')
  @ApiOperation({
    summary: 'Métricas Técnicas Globales (SUPER_ADMIN)',
    description:
      'Salud de la API, conexión PostGIS, consumo de memoria, volumen de reportes global y desglose por tenant.',
  })
  async getGlobalMetrics() {
    return this.analyticsService.getGlobalMetrics();
  }
}
