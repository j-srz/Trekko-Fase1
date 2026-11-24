import {
  CanActivate,
  ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Rol } from '@trekko/contracts';
import { METADATA_ROLES } from '../decorators/roles.decorator';

/**
 * Jerarquía de roles (01 §4): cada rol incluye a los que tiene debajo.
 * `institucional` no incluye a otros: solo sirve para analítica.
 * `admin` ⊇ todos.
 */
const ROLES_IMPLICITOS: Readonly<Record<Rol, readonly Rol[]>> = {
  [Rol.Explorador]: [Rol.Explorador],
  [Rol.Creador]: [Rol.Creador, Rol.Explorador],
  [Rol.Anfitrion]: [Rol.Anfitrion, Rol.Explorador],
  [Rol.Institucional]: [Rol.Institucional],
  [Rol.Admin]: [
    Rol.Admin,
    Rol.Creador,
    Rol.Anfitrion,
    Rol.Explorador,
    Rol.Institucional,
  ],
};

/**
 * Guard global de autorización por rol.
 * - Sin `@Roles(...)`: cualquier autenticado pasa.
 * - Con `@Roles(...)`: pasa si algún rol del usuario (con su jerarquía)
 *   satisface los roles pedidos.
 * - Sin usuario en la petición NO se autoriza (fail-closed); BACK-02 adjunta
 *   `request.user` desde el JWT.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const rolesRequeridos = this.reflector.getAllAndOverride<
      readonly Rol[] | undefined
    >(METADATA_ROLES, [context.getHandler(), context.getClass()]);

    if (!rolesRequeridos || rolesRequeridos.length === 0) {
      return true;
    }

    const peticion = context.switchToHttp().getRequest();
    const usuario = peticion.user as { roles?: Rol[] } | undefined;
    const rolesUsuario = usuario?.roles ?? [];

    return rolesUsuario.some((rolUsuario) =>
      (ROLES_IMPLICITOS[rolUsuario] ?? []).some((rol) =>
        rolesRequeridos.includes(rol),
      ),
    );
  }
}
