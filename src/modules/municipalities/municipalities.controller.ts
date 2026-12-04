import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { MunicipalitiesService } from './municipalities.service';
import { CreateMunicipalityDto } from './dto/create-municipality.dto';
import { UpdateMunicipalityDto } from './dto/update-municipality.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums/role.enum';
import { MunicipalityStatus } from '../../common/enums/ticket-status.enum';

@ApiTags('2. Gestión de Municipalidades / Tenants (SUPER_ADMIN)')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('municipalities')
export class MunicipalitiesController {
  constructor(private readonly municipalitiesService: MunicipalitiesService) {}

  @Get('directory')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Directorio Nacional de Municipalidades del Perú (SUPER_ADMIN)',
    description:
      'Catálogo completo de municipalidades peruanas con paginación, búsqueda por UBIGEO/nombre, y filtros por departamento, provincia y estado de suscripción.',
  })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 20 })
  @ApiQuery({ name: 'search', required: false, example: 'Trujillo' })
  @ApiQuery({ name: 'department', required: false, example: 'La Libertad' })
  @ApiQuery({ name: 'province', required: false, example: 'Trujillo' })
  @ApiQuery({ name: 'status', required: false, enum: MunicipalityStatus })
  async getDirectory(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
    @Query('department') department?: string,
    @Query('province') province?: string,
    @Query('status') status?: MunicipalityStatus,
    @Query('type') type?: 'PROVINCIAL' | 'DISTRITAL',
  ) {
    return this.municipalitiesService.getDirectory({
      page,
      limit,
      search,
      department,
      province,
      status,
      type,
    });
  }

  @Patch(':id/subscription')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Activar/Suspender Suscripción y Cambiar Plan en 1 Clic (SUPER_ADMIN)',
    description:
      'Habilita o suspende la suscripción de una municipalidad en tiempo real y asigna su plan comercial (PILOT_FREE, ANNUAL_B2G, ENTERPRISE).',
  })
  @ApiParam({ name: 'id', description: 'UUID de la municipalidad' })
  async updateSubscription(
    @Param('id', ParseUUIDPipe) id: string,
    @Body()
    dto: {
      status: MunicipalityStatus;
      subscription_plan?: string;
    },
  ) {
    return this.municipalitiesService.updateSubscription(id, dto);
  }

  @Post(':id/create-admin')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Crear Usuario Administrador Municipal Inicial (SUPER_ADMIN)',
    description:
      'Genera una cuenta de acceso institucional (role: MUNICIPALIDAD) para la entidad habilitada.',
  })
  @ApiParam({ name: 'id', description: 'UUID de la municipalidad' })
  async createAdmin(
    @Param('id', ParseUUIDPipe) id: string,
    @Body()
    dto: {
      name: string;
      email: string;
      password?: string;
      phone?: string;
    },
  ) {
    return this.municipalitiesService.createAdminUser(id, dto);
  }

  @Post()
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Registrar nueva Municipalidad con Geocerca (SUPER_ADMIN)',
    description:
      'Registra un nuevo inquilino municipal especificando su polígono PostGIS (SRID 4326) y datos de contacto.',
  })
  @ApiResponse({ status: 201, description: 'Municipalidad creada exitosamente' })
  async create(@Body() dto: CreateMunicipalityDto) {
    return this.municipalitiesService.create(dto);
  }

  @Get()
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Listar todas las Municipalidades con Métricas Globales (SUPER_ADMIN)',
    description:
      'Devuelve el listado de municipios con sus polígonos GeoJSON, cuadrillas activas y volumen de tickets.',
  })
  async findAll() {
    return this.municipalitiesService.findAll();
  }

  @Get(':id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.MUNICIPALIDAD)
  @ApiOperation({
    summary: 'Obtener detalle y polígono de una Municipalidad',
    description: 'Permite consultar el estado, polígono y estadísticas de una municipalidad.',
  })
  @ApiParam({ name: 'id', description: 'UUID de la municipalidad' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.municipalitiesService.findOne(id);
  }

  @Put(':id')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Actualizar Municipalidad y Geocerca (SUPER_ADMIN)',
    description: 'Modifica polígono geográfico, datos de suscripción o contacto.',
  })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateMunicipalityDto,
  ) {
    return this.municipalitiesService.update(id, dto);
  }

  @Patch(':id/status/:status')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Habilitar o Suspender Municipalidad (SUPER_ADMIN)',
    description:
      'Cambia el estado de la suscripción (ACTIVE, SUSPENDED, INACTIVE). Si se suspende, se bloquea el acceso a sus funcionarios y reportes.',
  })
  async updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('status') status: MunicipalityStatus,
  ) {
    return this.municipalitiesService.updateStatus(id, status);
  }
}
