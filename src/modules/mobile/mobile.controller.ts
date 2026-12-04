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
  ApiParam,
} from '@nestjs/swagger';
import { MobileService } from './mobile.service';
import { TicketsService } from '../tickets/tickets.service';
import { CreateTicketDto } from '../tickets/dto/create-ticket.dto';
import { CloseTicketDto } from '../tickets/dto/close-ticket.dto';
import { RateTicketDto } from '../tickets/dto/update-ticket-status.dto';
import { JwtAuthGuard, Public } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/enums/role.enum';

@ApiTags('7. App Móvil: Ciudadano y SEGAT (Mobile REST)')
@Controller('mobile')
export class MobileController {
  constructor(
    private readonly mobileService: MobileService,
    private readonly ticketsService: TicketsService,
  ) {}

  // =========================================================================
  // SECCIÓN 1: CIUDADANO (CERO FRICCIÓN Y MODO ANÓNIMO)
  // =========================================================================

  @Public()
  @Post('citizen/tickets')
  @UseInterceptors(FileInterceptor('photo_before'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Móvil: 1. Crear Denuncia Ciudadana (< 20s + PostGIS)',
    description:
      'Envío en 3 pasos: Coordenadas GPS + Categoría + Foto del Antes + Flag is_anonymous. ' +
      'Purga metadatos EXIF sensibles con Sharp y enruta automáticamente a la municipalidad y cuadrilla SEGAT.',
  })
  async createTicket(
    @Body() dto: CreateTicketDto,
    @UploadedFile() photoBefore: Express.Multer.File,
    @Req() req: any,
  ) {
    return this.mobileService.createCitizenTicket(dto, photoBefore, req.user);
  }

  @Public()
  @Get('citizen/track/:ticketNumber')
  @ApiOperation({
    summary: 'Móvil: 2. Seguir Estado de Ticket por Código (Sin login requerido)',
    description:
      'Permite al ciudadano rastrear el progreso de su denuncia (ECO-2026-XXXX) a través de las 4 etapas con línea de tiempo y fotos Antes/Después.',
  })
  @ApiParam({ name: 'ticketNumber', example: 'ECO-2026-49C03E' })
  async trackTicket(@Param('ticketNumber') ticketNumber: string) {
    return this.mobileService.trackTicketByNumber(ticketNumber);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @Get('citizen/my-tickets')
  @ApiOperation({
    summary: 'Móvil: 3. Mis Denuncias Registradas (Ciudadano Logueado)',
    description: 'Devuelve la lista de reportes asociados a la cuenta del ciudadano.',
  })
  async getMyTickets(@CurrentUser() user: any) {
    return this.mobileService.getCitizenTickets(user.id);
  }

  @Public()
  @Get('citizen/community-impact')
  @ApiOperation({
    summary: 'Móvil: 4. Mapa de Impacto Comunitario y Casos Resueltos (Público)',
    description:
      'Devuelve el listado de casos resueltos con fotos Antes vs Después, tiempo de atención y coordenadas para el mapa comunitario de la app móvil.',
  })
  async getCommunityImpact(@Query('limit') limit = 25) {
    return this.ticketsService.getCommunityImpact(Number(limit) || 25);
  }

  @Public()
  @Post('citizen/tickets/:id/rate')
  @ApiOperation({
    summary: 'Móvil: 5. Calificar Limpieza Realizada (1 a 5 Estrellas)',
    description: 'Permite al vecino puntuar el trabajo de la cuadrilla SEGAT y dejar comentarios.',
  })
  @ApiParam({ name: 'id', description: 'UUID del ticket resuelto' })
  async rateTicket(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RateTicketDto,
  ) {
    return this.ticketsService.rateTicket(id, dto);
  }

  @Public()
  @Get('citizen/educational-guides')
  @ApiOperation({
    summary: 'Móvil: 6. Guías y Cápsulas Educativas Ambientales',
    description:
      'Cápsulas sobre horarios de recolección, segregación de residuos, reciclaje y prohibición de quema de basura.',
  })
  async getEducationalGuides() {
    return this.mobileService.getEducationalGuides();
  }

  // =========================================================================
  // SECCIÓN 2: SEGAT (SUPERVISOR DE CUADRILLA EN CAMPO)
  // =========================================================================

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SEGAT, UserRole.MUNICIPALIDAD, UserRole.SUPER_ADMIN)
  @ApiBearerAuth('JWT-auth')
  @Get('segat/my-route')
  @ApiOperation({
    summary: 'Móvil: 7. Bandeja de Ruta Diaria con Deep Links de Waze y Google Maps',
    description:
      'Devuelve los tickets asignados a la cuadrilla del supervisor. Cada ticket incluye enlaces directos waze_deep_link y google_maps_link para navegación vehicular asistida.',
  })
  async getMyRoute(@CurrentUser() user: any) {
    return this.mobileService.getSegatRoute(user.id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SEGAT, UserRole.MUNICIPALIDAD, UserRole.SUPER_ADMIN)
  @ApiBearerAuth('JWT-auth')
  @Patch('segat/tickets/:id/start-work')
  @ApiOperation({
    summary: 'Móvil: 8. Marcar IN_PROGRESS al Llegar al Sitio',
    description:
      'Registra que la cuadrilla llegó físicamente al punto del incidente y comenzó las labores de limpieza.',
  })
  @ApiParam({ name: 'id', description: 'UUID del ticket' })
  async startWork(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: any,
  ) {
    return this.mobileService.startWork(id, user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SEGAT, UserRole.MUNICIPALIDAD, UserRole.SUPER_ADMIN)
  @ApiBearerAuth('JWT-auth')
  @Post('segat/tickets/:id/close')
  @UseInterceptors(FileInterceptor('photo_after'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Móvil: 9. Cierre Operativo con Validación Antifraude PostGIS (< 50m)',
    description:
      'Recibe la foto del Después y las coordenadas GPS actuales del supervisor. ' +
      'Si ST_DistanceSphere supera 50 metros del punto original, rechaza de forma estricta con HTTP 422.',
  })
  @ApiParam({ name: 'id', description: 'UUID del ticket a cerrar' })
  async closeTicketMobile(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CloseTicketDto,
    @UploadedFile() photoAfter: Express.Multer.File,
    @CurrentUser() user: any,
  ) {
    return this.mobileService.closeTicketMobile(id, dto, photoAfter, user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SEGAT, UserRole.MUNICIPALIDAD, UserRole.SUPER_ADMIN)
  @ApiBearerAuth('JWT-auth')
  @Post('segat/offline-sync')
  @ApiOperation({
    summary: 'Móvil: 10. Sincronización en Lote para Cierres Offline',
    description:
      'Permite enviar un array de resoluciones capturadas sin conexión para que se procesen y validen con PostGIS una vez que la cuadrilla recupera conectividad.',
  })
  async offlineSync(
    @Body()
    body: {
      closures: Array<{
        ticket_id: string;
        closure_latitude: number;
        closure_longitude: number;
        photo_after_url?: string;
        checklist_area_cleaned?: boolean;
        checklist_waste_disposed?: boolean;
        supervisor_notes?: string;
      }>;
    },
    @CurrentUser() user: any,
  ) {
    return this.mobileService.offlineSyncClosures(body.closures || [], user);
  }
}
