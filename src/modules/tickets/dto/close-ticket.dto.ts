import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { Type, Transform } from 'class-transformer';

export class CloseTicketDto {
  @ApiProperty({
    example: -8.13848,
    description:
      'Latitud GPS en tiempo real capturada por el supervisor en el momento exacto del cierre',
  })
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  closure_latitude: number;

  @ApiProperty({
    example: -79.04126,
    description:
      'Longitud GPS en tiempo real capturada por el supervisor en el momento exacto del cierre',
  })
  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  closure_longitude: number;

  @ApiPropertyOptional({
    example: true,
    description: 'Checklist: ¿Se realizó el barrido y desinfección completa del área?',
    default: true,
  })
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  @IsOptional()
  checklist_area_cleaned?: boolean;

  @ApiPropertyOptional({
    example: true,
    description: 'Checklist: ¿Se dispusieron los residuos en el camión compactador autorizado?',
    default: true,
  })
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  @IsOptional()
  checklist_waste_disposed?: boolean;

  @ApiPropertyOptional({
    example: 450.5,
    description: 'Peso aproximado en kilogramos de residuos retirados (opcional)',
  })
  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  checklist_truck_weight_kg?: number;

  @ApiPropertyOptional({
    example: 'Se recogieron 5 bolsas de escombros y se desinfectó la berma',
    description: 'Notas técnicas del supervisor de cuadrilla',
  })
  @IsString()
  @IsOptional()
  supervisor_notes?: string;
}
