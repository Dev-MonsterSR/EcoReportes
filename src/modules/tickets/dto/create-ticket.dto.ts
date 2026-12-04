import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { Type, Transform } from 'class-transformer';

export class CreateTicketDto {
  @ApiProperty({
    example: -8.13845,
    description: 'Latitud GPS del incidente ambiental (WGS84)',
  })
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude: number;

  @ApiProperty({
    example: -79.04123,
    description: 'Longitud GPS del incidente ambiental (WGS84)',
  })
  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude: number;

  @ApiProperty({
    example: '11111111-1111-1111-1111-111111111101',
    description: 'UUID de la categoría de contaminación seleccionada',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  category_id: string;

  @ApiPropertyOptional({
    example: 'Av. Larco frente al parque Santa Edelmira, basura acumulada en berma central',
    description: 'Referencia visual o de dirección urbana',
  })
  @IsString()
  @IsOptional()
  address_reference?: string;

  @ApiPropertyOptional({
    example: 'Se observan bolsas rotas con residuos comerciales arrojadas en la mañana',
    description: 'Descripción breve de la denuncia (< 20s de reporte)',
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({
    example: false,
    description:
      'Modo Anónimo: Si es true, purga metadatos EXIF del archivo y oculta la identidad del ciudadano',
    default: false,
  })
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  @IsOptional()
  is_anonymous?: boolean;

  @ApiPropertyOptional({
    example: '+51 987654321',
    description:
      'Teléfono del ciudadano para tokens anti-spam o notificaciones SMS (se disocia en modo anónimo)',
  })
  @IsString()
  @IsOptional()
  phone?: string;
}
