import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MinLength,
} from 'class-validator';
import { UserRole } from '../../../common/enums/role.enum';

export class RegisterUserDto {
  @ApiProperty({
    example: 'Carlos Mendoza',
    description: 'Nombre completo del usuario',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    example: 'carlos.mendoza@segat.gob.pe',
    description: 'Correo electrónico único',
  })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiPropertyOptional({
    example: '+51 987654321',
    description: 'Teléfono celular para alertas SMS',
  })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiProperty({
    example: 'EcoReportes2026!',
    description: 'Contraseña de acceso',
  })
  @IsString()
  @MinLength(6)
  password: string;

  @ApiProperty({
    enum: UserRole,
    example: UserRole.CIUDADANO,
    description: 'Rol del usuario en el sistema',
  })
  @IsEnum(UserRole)
  role: UserRole;

  @ApiPropertyOptional({
    example: '22222222-2222-2222-2222-222222222201',
    description: 'UUID de la municipalidad (Requerido para MUNICIPALIDAD y SEGAT)',
  })
  @IsString()
  @IsOptional()
  municipality_id?: string;
}
