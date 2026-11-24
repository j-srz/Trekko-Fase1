import {
  CanActivate,
  ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { METADATA_PUBLICO } from '../decorators/publico.decorator';

/**
 * Guard global de autenticación: TODO requiere JWT salvo lo marcado con
 * `@Publico()` (01 §4).
 *
 * Esqueleto BACK-01 (decisión B0101-04, aprobada por el humano): la estrategia
 * JWT se implementa en BACK-02. Mientras tanto este guard distingue rutas
 * públicas y deja pasar el resto — en BACK-01 no existe ningún endpoint de
 * negocio. BACK-02 reemplaza el cuerpo para validar el token y adjuntar
 * `request.user`.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const esPublico = this.reflector.getAllAndOverride<boolean>(
      METADATA_PUBLICO,
      [context.getHandler(), context.getClass()],
    );

    if (esPublico) {
      return true;
    }

    // BACK-02: validar el JWT (estrategia 'jwt') y adjuntar request.user.
    return true;
  }
}
