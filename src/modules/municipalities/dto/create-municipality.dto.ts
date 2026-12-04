import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
} from 'class-validator';
import { MunicipalityStatus } from '../../../common/enums/ticket-status.enum';

export class CreateMunicipalityDto {
  @ApiProperty({
    example: 'Municipalidad Distrital de El Porvenir',
    description: 'Nombre institucional del Tenant',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    example: 'MUN_EL_PORVENIR',
    description: 'Código alfanumérico único para identificación de la entidad',
  })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiPropertyOptional({
    enum: MunicipalityStatus,
    default: MunicipalityStatus.ACTIVE,
  })
  @IsEnum(MunicipalityStatus)
  @IsOptional()
  status?: MunicipalityStatus;

  @ApiPropertyOptional({
    example: 'ENTERPRISE',
    default: 'ENTERPRISE',
  })
  @IsString()
  @IsOptional()
  subscription_plan?: string;

  @ApiProperty({
    example: 'contacto@munielporvenir.gob.pe',
    description: 'Correo de contacto administrativo',
  })
  @IsEmail()
  @IsNotEmpty()
  contact_email: string;

  @ApiPropertyOptional({
    example: '+51 044 445566',
  })
  @IsString()
  @IsOptional()
  contact_phone?: string;

  @ApiProperty({
    description:
      'Polígono geográfico en formato GeoJSON Geometry (Polygon) o WKT de la geocerca municipal (SRID 4326)',
    example: {
      type: 'Polygon',
      coordinates: [
        [
          [-79.010, -8.090],
          [-78.980, -8.090],
          [-78.980, -8.060],
          [-79.010, -8.060],
          [-79.010, -8.090],
        ],
      ],
    },
  })
  @IsNotEmpty()
  geofence: any;
}
