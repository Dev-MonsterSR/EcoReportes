import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { DataSource } from 'typeorm';
import { TENANT_SCOPED_KEY } from '../decorators/tenant-scoped.decorator';
import { UserRole } from '../enums/role.enum';
import { Municipality } from '../../database/entities/municipality.entity';
import { MunicipalityStatus } from '../enums/ticket-status.enum';

@Injectable()
export class TenantGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private dataSource: DataSource,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isTenantScoped = this.reflector.getAllAndOverride<boolean>(
      TENANT_SCOPED_KEY,
      [context.getHandler(), context.getClass()],
    );

    // If not annotated with @TenantScoped, pass through
    if (!isTenantScoped) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('Autenticación requerida para acceder al inquilino');
    }

    // SUPER_ADMIN has global privileges across all tenants
    if (user.role === UserRole.SUPER_ADMIN) {
      // If super_admin explicitly provides a tenant in header/query/body, use that as scope
      request.tenantId =
        request.headers['x-tenant-id'] ||
        request.query?.municipality_id ||
        request.body?.municipality_id ||
        null;
      return true;
    }

    // MUNICIPALIDAD and SEGAT MUST have an assigned municipality
    if (!user.municipality_id) {
      throw new ForbiddenException(
        'El usuario no tiene una municipalidad asignada en el sistema',
      );
    }

    // Verify municipality status in database
    const municipalityRepo = this.dataSource.getRepository(Municipality);
    const municipality = await municipalityRepo.findOne({
      where: { id: user.municipality_id },
    });

    if (!municipality) {
      throw new ForbiddenException('La municipalidad asignada no existe en el sistema');
    }

    if (municipality.status !== MunicipalityStatus.ACTIVE) {
      throw new ForbiddenException(
        `Acceso bloqueado: La suscripción de '${municipality.name}' se encuentra ${municipality.status}. Comuníquese con la administración de EcoReportes.`,
      );
    }

    // Prevent cross-tenant data access attempts
    const requestedMunicipalityId =
      request.params?.municipalityId ||
      request.params?.municipality_id ||
      request.query?.municipality_id ||
      request.body?.municipality_id;

    if (requestedMunicipalityId && requestedMunicipalityId !== user.municipality_id) {
      throw new ForbiddenException(
        'Violación de seguridad Multi-Tenant: No tiene permisos para consultar o modificar datos de otra municipalidad',
      );
    }

    // Inject verified tenant ID into request object
    request.tenantId = user.municipality_id;
    request.municipality = municipality;

    return true;
  }
}
