import { SetMetadata } from '@nestjs/common';
import { Rol } from '@trekko/contracts';

/** Clave de metadatos con los roles permitidos de una ruta/controlador. */
export const METADATA_ROLES = 'roles';

/**
 * Declara los roles que pueden usar una ruta o controlador.
 * `RolesGuard` aplica la jerarquía de 01 §4 (creador/anfitrion ⊇ explorador,
 * admin ⊇ todos, institucional solo analítica).
 */
export const Roles = (...roles: Rol[]): MethodDecorator & ClassDecorator =>
  SetMetadata(METADATA_ROLES, roles);
