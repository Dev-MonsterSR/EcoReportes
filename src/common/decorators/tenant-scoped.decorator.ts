import { SetMetadata } from '@nestjs/common';

export const TENANT_SCOPED_KEY = 'tenant_scoped';

/**
 * Decorador para marcar controladores o métodos que exigen validación de inquilino (Tenant).
 * Asegura que el usuario de tipo MUNICIPALIDAD o SEGAT únicamente opere dentro de su `municipality_id`
 * y valida que dicha municipalidad tenga su suscripción en estado 'ACTIVE'.
 */
export const TenantScoped = () => SetMetadata(TENANT_SCOPED_KEY, true);
