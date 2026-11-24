import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { EstadoCuenta, type PayloadAccessToken } from '@trekko/contracts';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AppConfig } from '../../../config/configuration';
import type { UsuarioAutenticado } from '../../../common/decorators/usuario-actual.decorator';
import { UsuariosService } from '../services/usuarios.service';

/**
 * Estrategia `jwt` real (BACK-02 t7). El access token trae `{sub, roles, modo}`,
 * pero se consulta la cuenta para que una suspensión o un cambio de rol aplique
 * de inmediato (decisión B0102-06). El estado y los roles salen de BD.
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    config: ConfigService<AppConfig, true>,
    private readonly usuarios: UsuariosService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get('jwt.accessSecret', { infer: true }),
    });
  }

  async validate(payload: PayloadAccessToken): Promise<UsuarioAutenticado> {
    if (typeof payload?.sub !== 'string' || payload.sub.length === 0) {
      throw new UnauthorizedException({
        codigo: 'NO_AUTENTICADO',
        mensaje: 'No autenticado o token inválido.',
      });
    }

    const usuario = await this.usuarios.buscarPorId(payload.sub);
    if (!usuario) {
      throw new UnauthorizedException({
        codigo: 'NO_AUTENTICADO',
        mensaje: 'No autenticado o token inválido.',
      });
    }

    if (usuario.estado !== EstadoCuenta.Activa) {
      throw new ForbiddenException({
        codigo: 'CUENTA_SUSPENDIDA',
        mensaje: 'La cuenta no está disponible.',
      });
    }

    return {
      id: usuario.id,
      roles: [...usuario.roles],
      modo: usuario.modoActivo,
    };
  }
}
