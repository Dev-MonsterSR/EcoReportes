import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { TicketStatus } from '../../../common/enums/ticket-status.enum';

export class UpdateTicketStatusDto {
  @ApiProperty({
    enum: TicketStatus,
    example: TicketStatus.IN_PROGRESS,
    description: 'Nuevo estado del ticket (ej: IN_PROGRESS al llegar al sitio)',
  })
  @IsEnum(TicketStatus)
  @IsNotEmpty()
  status: TicketStatus;

  @ApiPropertyOptional({
    example: 'Cuadrilla Alfa llegó al lugar con camión compactador T5A-892',
    description: 'Motivo o detalle de la transición de estado',
  })
  @IsString()
  @IsOptional()
  reason?: string;
}

export class RateTicketDto {
  @ApiProperty({
    example: 5,
    description: 'Calificación de 1 a 5 estrellas otorgada por el ciudadano',
    minimum: 1,
    maximum: 5,
  })
  @IsNotEmpty()
  rating: number;

  @ApiPropertyOptional({
    example: 'Excelente y rápida atención de la cuadrilla, dejaron la calle impecable.',
    description: 'Comentario o retroalimentación del ciudadano',
  })
  @IsString()
  @IsOptional()
  feedback?: string;
}

export class ReassignSquadDto {
  @ApiProperty({
    example: '44444444-4444-4444-4444-444444444401',
    description: 'UUID de la nueva cuadrilla SEGAT a la cual se reasigna el ticket',
  })
  @IsNotEmpty()
  squad_id: string;

  @ApiPropertyOptional({
    example: 'Reasignado por cercanía de la cuadrilla Alfa en su ruta actual',
    description: 'Motivo de la reasignación en el tablero Kanban',
  })
  @IsString()
  @IsOptional()
  reason?: string;
}
