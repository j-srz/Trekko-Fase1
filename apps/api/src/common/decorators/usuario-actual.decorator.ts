import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Rol } from '@trekko/contracts';

/**
 * Usuario autenticado adjuntado por el guard de JWT.
 * Esqueleto BACK-01: BACK-02 lo poblará desde el payload
 * `{ sub, roles, modo }` (CONTRATO_API_REST §4.1).
 */
export interface UsuarioAutenticado {
  id: string;
  roles: Rol[];
  modo: Rol;
}

/**
 * Inyecta el usuario de la petición; con propiedad, inyecta solo ese campo:
 * `@UsuarioActual()` → usuario completo; `@UsuarioActual('id')` → string.
 */
export const UsuarioActual = createParamDecorator(
  (dato: keyof UsuarioAutenticado | undefined, ctx: ExecutionContext) => {
    const peticion = ctx.switchToHttp().getRequest();
    const usuario = peticion.user as UsuarioAutenticado | undefined;
    return dato && usuario ? usuario[dato] : usuario;
  },
);
