import { PartialType, ApiPropertyOptional } from '@nestjs/swagger';
import { CreateSquadDto } from './create-squad.dto';
import { IsBoolean, IsOptional } from 'class-validator';

export class UpdateSquadDto extends PartialType(CreateSquadDto) {
  @ApiPropertyOptional({
    example: true,
    description: 'Habilitar o inhabilitar la cuadrilla',
  })
  @IsBoolean()
  @IsOptional()
  is_active?: boolean;
}
