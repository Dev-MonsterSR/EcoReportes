import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  Get,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LoginDto, RefreshTokenDto } from './dto/login.dto';
import { RegisterUserDto } from './dto/register.dto';
import { JwtAuthGuard, Public } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('1. Autenticación y Cuentas (Auth)')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Iniciar Sesión (Universal para los 4 Roles)',
    description:
      'Valida credenciales para SUPER_ADMIN, MUNICIPALIDAD, SEGAT o CIUDADANO. Retorna Access Token, Refresh Token y metadatos del inquilino si aplica.',
  })
  @ApiResponse({
    status: 200,
    description: 'Login exitoso con tokens JWT y datos del usuario',
  })
  @ApiResponse({
    status: 401,
    description: 'Credenciales inválidas o suscripción de municipalidad suspendida',
  })
  async login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  @Public()
  @Post('register')
  @ApiOperation({
    summary: 'Registro de Usuario (Ciudadano o Personal Autorizado)',
    description:
      'Crea una nueva cuenta. Requiere municipality_id si el rol es MUNICIPALIDAD o SEGAT.',
  })
  @ApiResponse({ status: 201, description: 'Usuario creado exitosamente' })
  @ApiResponse({ status: 409, description: 'El correo electrónico ya está registrado' })
  async register(@Body() registerDto: RegisterUserDto) {
    return this.authService.register(registerDto);
  }

  @Public()
  @Post('refresh-token')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Refrescar Access Token',
    description: 'Genera un nuevo Access Token a partir de un Refresh Token válido.',
  })
  async refreshToken(@Body() dto: RefreshTokenDto) {
    return this.authService.refreshToken(dto);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @Get('me')
  @ApiOperation({
    summary: 'Perfil del Usuario Autenticado',
    description: 'Obtiene los datos del usuario actual y su rol a través del JWT.',
  })
  async getProfile(@CurrentUser() user: any) {
    return {
      success: true,
      data: user,
    };
  }
}
