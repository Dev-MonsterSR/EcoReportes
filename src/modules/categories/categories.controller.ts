import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { CategoriesService } from './categories.service';
import { JwtAuthGuard, Public } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums/role.enum';

@ApiTags('4. Catálogo Global de Categorías')
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Public()
  @Get()
  @ApiOperation({
    summary: 'Listar Categorías de Contaminación (Público / Móvil / Web)',
    description:
      'Retorna el catálogo activo para que el ciudadano seleccione el tipo de problema ambiental en menos de 20 segundos.',
  })
  async findAll() {
    return this.categoriesService.findAll();
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Obtener detalle de una categoría' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.categoriesService.findOne(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN)
  @ApiBearerAuth('JWT-auth')
  @Post()
  @ApiOperation({
    summary: 'Crear nueva Categoría de Denuncia (SUPER_ADMIN)',
    description: 'Permite agregar un nuevo tipo de residuo o infracción ambiental al catálogo global.',
  })
  async create(
    @Body()
    dto: {
      code: string;
      name: string;
      description?: string;
      sla_hours?: number;
      icon?: string;
    },
  ) {
    return this.categoriesService.create(dto);
  }
}
