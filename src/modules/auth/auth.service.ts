import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from '../../database/entities/user.entity';
import { Municipality } from '../../database/entities/municipality.entity';
import { LoginDto, RefreshTokenDto } from './dto/login.dto';
import { RegisterUserDto } from './dto/register.dto';
import { UserRole } from '../../common/enums/role.enum';
import { MunicipalityStatus } from '../../common/enums/ticket-status.enum';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Municipality)
    private readonly municipalityRepository: Repository<Municipality>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Autenticación universal para los 4 roles
   */
  async login(loginDto: LoginDto) {
    const user = await this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.password_hash')
      .leftJoinAndSelect('user.municipality', 'municipality')
      .where('user.email = :email', { email: loginDto.email.toLowerCase().trim() })
      .getOne();

    if (!user) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    if (!user.is_active) {
      throw new UnauthorizedException('Su cuenta de usuario ha sido suspendida');
    }

    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      user.password_hash,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    // Si el usuario pertenece a una Municipalidad o SEGAT, validar estado del Tenant
    if (user.municipality) {
      if (user.municipality.status !== MunicipalityStatus.ACTIVE) {
        throw new UnauthorizedException(
          `La suscripción de la entidad '${user.municipality.name}' se encuentra ${user.municipality.status}`,
        );
      }
    }

    const tokens = await this.generateTokens(user);

    return {
      success: true,
      message: 'Autenticación exitosa',
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone,
          municipality: user.municipality
            ? {
                id: user.municipality.id,
                name: user.municipality.name,
                code: user.municipality.code,
                status: user.municipality.status,
              }
            : null,
        },
        tokens,
      },
    };
  }

  /**
   * Registro de nuevos usuarios
   */
  async register(registerDto: RegisterUserDto) {
    const existing = await this.userRepository.findOne({
      where: { email: registerDto.email.toLowerCase().trim() },
    });

    if (existing) {
      throw new ConflictException('Ya existe un usuario registrado con este correo');
    }

    if (
      (registerDto.role === UserRole.MUNICIPALIDAD ||
        registerDto.role === UserRole.SEGAT) &&
      !registerDto.municipality_id
    ) {
      throw new BadRequestException(
        'Los roles MUNICIPALIDAD y SEGAT requieren obligatoriamente municipality_id',
      );
    }

    let municipality: Municipality | null = null;
    if (registerDto.municipality_id) {
      municipality = await this.municipalityRepository.findOne({
        where: { id: registerDto.municipality_id },
      });
      if (!municipality) {
        throw new BadRequestException('La municipalidad especificada no existe');
      }
    }

    const saltRounds = Number(this.configService.get('BCRYPT_SALT_ROUNDS', 10));
    const password_hash = await bcrypt.hash(registerDto.password, saltRounds);

    const newUser = this.userRepository.create({
      name: registerDto.name,
      email: registerDto.email.toLowerCase().trim(),
      phone: registerDto.phone,
      role: registerDto.role,
      municipality_id: registerDto.municipality_id || null,
      password_hash,
      is_active: true,
    });

    const saved = await this.userRepository.save(newUser);
    const tokens = await this.generateTokens(saved);

    return {
      success: true,
      message: 'Usuario registrado exitosamente',
      data: {
        user: {
          id: saved.id,
          name: saved.name,
          email: saved.email,
          role: saved.role,
          municipality_id: saved.municipality_id,
        },
        tokens,
      },
    };
  }

  /**
   * Refresco de token JWT
   */
  async refreshToken(dto: RefreshTokenDto) {
    try {
      const payload = this.jwtService.verify(dto.refreshToken, {
        secret: this.configService.get<string>(
          'JWT_REFRESH_SECRET',
          'ecoreportes_refresh_token_key_2026_abc',
        ),
      });

      const user = await this.userRepository.findOne({
        where: { id: payload.sub, is_active: true },
      });

      if (!user) {
        throw new UnauthorizedException('Sesión expirada o usuario no encontrado');
      }

      const tokens = await this.generateTokens(user);
      return {
        success: true,
        data: tokens,
      };
    } catch (err) {
      throw new UnauthorizedException('Token de refresco inválido o expirado');
    }
  }

  private async generateTokens(user: User) {
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      municipality_id: user.municipality_id,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.configService.get<string>(
          'JWT_SECRET',
          'ecoreportes_super_secure_jwt_token_key_2026_xyz',
        ),
        expiresIn: this.configService.get<string>('JWT_EXPIRES_IN', '1d'),
      }),
      this.jwtService.signAsync(payload, {
        secret: this.configService.get<string>(
          'JWT_REFRESH_SECRET',
          'ecoreportes_refresh_token_key_2026_abc',
        ),
        expiresIn: this.configService.get<string>('JWT_REFRESH_EXPIRES_IN', '7d'),
      }),
    ]);

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: this.configService.get<string>('JWT_EXPIRES_IN', '1d'),
    };
  }
}
