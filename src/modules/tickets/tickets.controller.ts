import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Req,
  ParseUUIDPipe,
  Query,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiConsumes,
  ApiBody,
  ApiParam,
} from '@nestjs/swagger';
import { TicketsService } from './tickets.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { CloseTicketDto } from './dto/close-ticket.dto';
import { UpdateTicketStatusDto, RateTicketDto, ReassignSquadDto } from './dto/update-ticket-status.dto';
import { JwtAuthGuard, Public } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { TenantScoped } from '../../common/decorators/tenant-scoped.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/enums/role.enum';

@ApiTags('5. Tickets y Denuncias Ambientales (Core GIS)')
@Controller('tickets')
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  /**
   * =========================================================================
   * ENDPOINT CIUDADANO: CREAR REPORTE (< 20 SEGUNDOS)
   * =========================================================================
   */
  @Public()
  @Post()
  @UseInterceptors(FileInterceptor('photo_before'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: '1. Crear Reporte Ambiental Ciudadano (Zero-Friction + PostGIS)',
    description:
      'Registra un reporte en 3 pasos: Coordenadas GPS + Categoría + Foto del "Antes". ' +
      'El motor PostGIS enruta automáticamente el ticket a la municipalidad correspondiente y asigna la cuadrilla SEGAT del cuadrante o con menor carga activa.',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['latitude', 'longitude', 'category_id', 'photo_before'],
      properties: {
        latitude: { type: 'number', example: -8.13845 },
        longitude: { type: 'number', example: -79.04123 },
        category_id: { type: 'string', example: '11111111-1111-1111-1111-111111111101' },
        address_reference: { type: 'string', example: 'Av. Larco frente a parque Santa Edelmira' },
        description: { type: 'string', example: 'Basura acumulada en berma' },
        is_anonymous: { type: 'boolean', example: false },
        phone: { type: 'string', example: '+51 987654321' },
        photo_before: { type: 'string', format: 'binary', description: 'Foto del incidente ambiental' },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'Ticket creado y asignado por PostGIS' })
  @ApiResponse({ status: 400, description: 'Ubicación fuera de cobertura municipal' })
  @ApiResponse({ status: 403, description: 'Suscripción de municipalidad suspendida' })
  async createTicket(
    @Body() dto: CreateTicketDto,
    @UploadedFile() photoBefore: Express.Multer.File,
    @Req() req: any,
  ) {
    return this.ticketsService.createTicket(dto, photoBefore, req.user);
  }

  /**
   * =========================================================================
   * ENDPOINT SEGAT: CIERRE OPERATIVO CON VALIDACIÓN ANTIFRAUDE < 50M
   * =========================================================================
   */
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SEGAT, UserRole.MUNICIPALIDAD, UserRole.SUPER_ADMIN)
  @ApiBearerAuth('JWT-auth')
  @Post(':id/close')
  @UseInterceptors(FileInterceptor('photo_after'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: '2. Cierre Operativo de Ticket por SEGAT (Validación Antifraude < 50m)',
    description:
      'El supervisor de cuadrilla sube la foto del "Después" y sus coordenadas GPS en tiempo real. ' +
      'El servidor calcula la distancia ortodrómica PostGIS contra el reporte original. ' +
      'Si la distancia es > 50 metros, la solicitud es RECHAZADA con HTTP 422.',
  })
  @ApiParam({ name: 'id', description: 'UUID del ticket a cerrar' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['closure_latitude', 'closure_longitude', 'photo_after'],
      properties: {
        closure_latitude: { type: 'number', example: -8.13848 },
        closure_longitude: { type: 'number', example: -79.04126 },
        checklist_area_cleaned: { type: 'boolean', example: true },
        checklist_waste_disposed: { type: 'boolean', example: true },
        checklist_truck_weight_kg: { type: 'number', example: 350.0 },
        supervisor_notes: { type: 'string', example: 'Área completamente limpia y desinfectada' },
        photo_after: { type: 'string', format: 'binary', description: 'Foto del lugar limpio' },
      },
    },
  })
  @ApiResponse({ status: 200, description: 'Ticket cerrado y resuelto exitosamente' })
  @ApiResponse({
    status: 422,
    description: 'Error antifraude: Supervisor fuera del rango de 50 metros del incidente',
  })
  async closeTicket(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CloseTicketDto,
    @UploadedFile() photoAfter: Express.Multer.File,
    @CurrentUser() user: any,
  ) {
    return this.ticketsService.closeTicket(id, dto, photoAfter, user);
  }

  /**
   * =========================================================================
   * ENDPOINT SEGAT: MARCAR IN_PROGRESS AL LLEGAR AL SITIO
   * =========================================================================
   */
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SEGAT, UserRole.MUNICIPALIDAD, UserRole.SUPER_ADMIN)
  @ApiBearerAuth('JWT-auth')
  @Patch(':id/status')
  @ApiOperation({
    summary: '3. Actualizar Estado (ej: IN_PROGRESS al llegar al sitio)',
    description: 'Cambia el estado del ticket y genera registro inmutable en ticket_status_logs.',
  })
  async updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTicketStatusDto,
    @CurrentUser() user: any,
  ) {
    return this.ticketsService.updateStatus(id, dto, user);
  }

  /**
   * =========================================================================
   * ENDPOINT MUNICIPALIDAD: TABLERO KANBAN DE DESPACHO
   * =========================================================================
   */
  @UseGuards(JwtAuthGuard, RolesGuard, TenantGuard)
  @TenantScoped()
  @Roles(UserRole.MUNICIPALIDAD, UserRole.SUPER_ADMIN)
  @ApiBearerAuth('JWT-auth')
  @Get('kanban')
  @ApiOperation({
    summary: '4. Tablero Kanban de Despacho (MUNICIPALIDAD)',
    description:
      'Devuelve los tickets organizados por columnas: RECEIVED, IN_REVIEW, IN_PROGRESS, RESOLVED, REJECTED.',
  })
  async getKanban(@Req() req: any) {
    return this.ticketsService.getKanbanTickets(req.tenantId);
  }

  /**
   * =========================================================================
   * ENDPOINT MUNICIPALIDAD: REASIGNACIÓN MANUAL EN KANBAN
   * =========================================================================
   */
  @UseGuards(JwtAuthGuard, RolesGuard, TenantGuard)
  @TenantScoped()
  @Roles(UserRole.MUNICIPALIDAD, UserRole.SUPER_ADMIN)
  @ApiBearerAuth('JWT-auth')
  @Patch(':id/reassign')
  @ApiOperation({
    summary: '5. Reasignar Ticket a otra Cuadrilla SEGAT (MUNICIPALIDAD)',
    description: 'Reasigna el ticket entre cuadrillas operativas en el tablero Kanban.',
  })
  async reassignSquad(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReassignSquadDto,
    @CurrentUser() user: any,
  ) {
    return this.ticketsService.reassignSquad(id, dto, user);
  }

  /**
   * =========================================================================
   * ENDPOINT MUNICIPALIDAD: MAPA DE CALOR GIS
   * =========================================================================
   */
  @UseGuards(JwtAuthGuard, RolesGuard, TenantGuard)
  @TenantScoped()
  @Roles(UserRole.MUNICIPALIDAD, UserRole.SUPER_ADMIN)
  @ApiBearerAuth('JWT-auth')
  @Get('heatmap')
  @ApiOperation({
    summary: '6. Mapa de Calor e Interactivo GIS (GeoJSON FeatureCollection)',
    description:
      'Retorna puntos geográficos con categoría y estado para renderizado en Mapbox / Leaflet.',
  })
  async getHeatmap(@Req() req: any) {
    return this.ticketsService.getHeatmapPoints(req.tenantId);
  }

  /**
   * =========================================================================
   * ENDPOINT SEGAT: BANDEJA MÓVIL DE RUTA DIARIA
   * =========================================================================
   */
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SEGAT)
  @ApiBearerAuth('JWT-auth')
  @Get('squad-route')
  @ApiOperation({
    summary: '7. Bandeja Operativa Móvil del Supervisor SEGAT',
    description:
      'Lista los tickets activos asignados a la cuadrilla del supervisor autenticado, con coordenadas para navegación en Waze / Google Maps.',
  })
  async getSquadRoute(@CurrentUser() user: any) {
    return this.ticketsService.getSquadTickets(user.id);
  }

  /**
   * =========================================================================
   * ENDPOINT PÚBLICO: IMPACTO COMUNITARIO / CASOS RESUELTOS (Antes vs Después)
   * =========================================================================
   */
  @Public()
  @Get('public/community-impact')
  @ApiOperation({
    summary: '8. Mapa Público de Casos Resueltos (Impacto Comunitario Antes vs Después)',
    description:
      'Endpoint abierto para la ciudadanía que muestra reportes resueltos, fotografías Antes vs Después y tiempo promedio de respuesta.',
  })
  async getCommunityImpact(@Query('limit') limit = 20) {
    return this.ticketsService.getCommunityImpact(Number(limit) || 20);
  }

  /**
   * =========================================================================
   * ENDPOINT CIUDADANO: CALIFICAR ATENCIÓN (1 A 5 ESTRELLAS)
   * =========================================================================
   */
  @Public()
  @Post(':id/rate')
  @ApiOperation({
    summary: '9. Calificar Atención de la Cuadrilla (1 a 5 estrellas)',
    description: 'Permite al ciudadano evaluar el servicio una vez resuelto el ticket.',
  })
  async rateTicket(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RateTicketDto,
  ) {
    return this.ticketsService.rateTicket(id, dto);
  }

  /**
   * =========================================================================
   * ENDPOINT GENERAL: DETALLE DE TICKET CON HISTORIAL DE ESTADOS
   * =========================================================================
   */
  @Public()
  @Get(':id')
  @ApiOperation({
    summary: '10. Detalle de Ticket con Historial de Auditoría',
    description: 'Devuelve toda la información del ticket junto a su bitácora de transiciones.',
  })
  async getDetail(@Param('id', ParseUUIDPipe) id: string) {
    return this.ticketsService.getTicketDetail(id);
  }
}
