import {
  ExecutionContext,
  HttpException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { METADATA_PUBLICO } from '../decorators/publico.decorator';
import type { UsuarioAutenticado } from '../decorators/usuario-actual.decorator';

/**
 * Guard global de autenticación (BACK-02 t7): TODO requiere JWT salvo lo
 * marcado con `@Publico()` (01 §4).
 *
 * Delega en la estrategia `jwt` (passport-jwt). Distingue token expirado
 * (401 `TOKEN_EXPIRADO`) de token inválido/ausente (401 `NO_AUTENTICADO`) y
 * propaga las excepciones que lance la estrategia (cuenta suspendida → 403).
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const esPublico = this.reflector.getAllAndOverride<boolean>(
      METADATA_PUBLICO,
      [context.getHandler(), context.getClass()],
    );

    if (esPublico) {
      return true;
    }

    return (await super.canActivate(context)) as boolean;
  }

  handleRequest<TUser = UsuarioAutenticado>(
    error: unknown,
    usuario: TUser | false | null,
    info: unknown,
  ): TUser {
    // Excepciones de la estrategia (p. ej. 403 CUENTA_SUSPENDIDA) se respetan.
    if (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw noAutenticado();
    }

    if (!usuario) {
      // passport-jwt entrega aquí el error de `jsonwebtoken` como `info`.
      if (info instanceof Error && info.name === 'TokenExpiredError') {
        throw new UnauthorizedException({
          codigo: 'TOKEN_EXPIRADO',
          mensaje: 'El token de acceso ha expirado.',
        });
      }
      throw noAutenticado();
    }

    return usuario;
  }
}

function noAutenticado(): UnauthorizedException {
  return new UnauthorizedException({
    codigo: 'NO_AUTENTICADO',
    mensaje: 'No autenticado o token inválido.',
  });
}
