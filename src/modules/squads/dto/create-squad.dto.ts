import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { SquadShift } from '../../../common/enums/ticket-status.enum';

export class CreateSquadDto {
  @ApiProperty({
    example: 'Cuadrilla Alfa - Sector Centro',
    description: 'Nombre de la cuadrilla operativa de limpieza',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({
    example: '33333333-3333-3333-3333-333333333303',
    description: 'UUID del usuario supervisor SEGAT responsable de la cuadrilla',
  })
  @IsString()
  @IsOptional()
  supervisor_id?: string;

  @ApiProperty({
    enum: SquadShift,
    example: SquadShift.MANANA,
    description: 'Turno de trabajo: MAÑANA, TARDE, NOCHE',
  })
  @IsEnum(SquadShift)
  shift: SquadShift;

  @ApiPropertyOptional({
    example: 'T5A-892',
    description: 'Placa del camión compactador o furgón asignado',
  })
  @IsString()
  @IsOptional()
  vehicle_plate?: string;

  @ApiPropertyOptional({
    description:
      'Polígono PostGIS (GeoJSON Polygon) que define el cuadrante geográfico de patrullaje prioritario de la cuadrilla',
    example: {
      type: 'Polygon',
      coordinates: [
        [
          [-79.060, -8.150],
          [-79.030, -8.150],
          [-79.030, -8.130],
          [-79.060, -8.130],
          [-79.060, -8.150],
        ],
      ],
    },
  })
  @IsOptional()
  quadrant?: any;
}
