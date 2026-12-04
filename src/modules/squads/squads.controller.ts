import {
  Controller,
  Get,
  Post,
  Put,
  Param,
  Body,
  UseGuards,
  Req,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { SquadsService } from './squads.service';
import { CreateSquadDto } from './dto/create-squad.dto';
import { UpdateSquadDto } from './dto/update-squad.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { TenantScoped } from '../../common/decorators/tenant-scoped.decorator';
import { UserRole } from '../../common/enums/role.enum';

@ApiTags('3. Cuadrillas SEGAT y Despacho (MUNICIPALIDAD)')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard, TenantGuard)
@TenantScoped()
@Controller('squads')
export class SquadsController {
  constructor(private readonly squadsService: SquadsService) {}

  @Post()
  @Roles(UserRole.MUNICIPALIDAD, UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Crear nueva Cuadrilla de Limpieza SEGAT (MUNICIPALIDAD)',
    description:
      'Registra un grupo operativo, su supervisor, vehículo y su cuadrante geográfico de cobertura (PostGIS Polygon).',
  })
  @ApiResponse({ status: 201, description: 'Cuadrilla creada exitosamente' })
  async create(@Req() req: any, @Body() dto: CreateSquadDto) {
    return this.squadsService.create(req.tenantId, dto);
  }

  @Get()
  @Roles(UserRole.MUNICIPALIDAD, UserRole.SUPER_ADMIN, UserRole.SEGAT)
  @ApiOperation({
    summary: 'Listar Cuadrillas de la Municipalidad con carga de trabajo activa',
    description:
      'Retorna las cuadrillas del municipio con su supervisor asignado, cuadrante y número de reportes pendientes.',
  })
  async findAll(@Req() req: any) {
    return this.squadsService.findByMunicipality(req.tenantId);
  }

  @Get(':id')
  @Roles(UserRole.MUNICIPALIDAD, UserRole.SUPER_ADMIN, UserRole.SEGAT)
  @ApiOperation({
    summary: 'Obtener detalle de una cuadrilla',
  })
  async findOne(@Req() req: any, @Param('id', ParseUUIDPipe) id: string) {
    return this.squadsService.findOne(req.tenantId, id);
  }

  @Put(':id')
  @Roles(UserRole.MUNICIPALIDAD, UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Actualizar cuadrilla o reasignar supervisor / cuadrante',
  })
  async update(
    @Req() req: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSquadDto,
  ) {
    return this.squadsService.update(req.tenantId, id, dto);
  }
}
