import { PartialType, ApiPropertyOptional } from '@nestjs/swagger';
import { CreateMunicipalityDto } from './create-municipality.dto';
import { IsEnum, IsOptional } from 'class-validator';
import { MunicipalityStatus } from '../../../common/enums/ticket-status.enum';

export class UpdateMunicipalityDto extends PartialType(CreateMunicipalityDto) {
  @ApiPropertyOptional({
    enum: MunicipalityStatus,
    description: 'Estado de suscripción: ACTIVE, SUSPENDED, INACTIVE',
  })
  @IsEnum(MunicipalityStatus)
  @IsOptional()
  status?: MunicipalityStatus;
}
