import {
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  InjectThrottlerStorage,
  ThrottlerException,
  type ThrottlerStorage,
} from '@nestjs/throttler';
import { createHash } from 'node:crypto';
import { AppConfig } from '../../config/configuration';

const VENTANA_LOGIN_MS = 60_000;

/**
 * Throttle propio del login (BACK-02 t4): `LOGIN_THROTTLE_LIMIT` intentos por
 * minuto por **IP + correo**. Usa el storage del ThrottlerModule global para
 * no mantener un contador artesanal; al superar el límite responde 429
 * `DEMASIADAS_PETICIONES` (el filtro global traduce la excepción).
 */
@Injectable()
export class LoginThrottleGuard implements CanActivate {
  constructor(
    @InjectThrottlerStorage()
    private readonly almacen: ThrottlerStorage,
    private readonly config: ConfigService<AppConfig, true>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const peticion = context.switchToHttp().getRequest<{
      ip?: string;
      body?: { correo?: unknown };
    }>();

    const correo =
      typeof peticion.body?.correo === 'string'
        ? peticion.body.correo.trim().toLowerCase()
        : '';
    const tracker = `${peticion.ip ?? 'sin-ip'}|${correo}`;
    const clave = createHash('sha256')
      .update(`login:${tracker}`, 'utf8')
      .digest('hex');
    const limite = this.config.get('throttle.loginLimit', { infer: true });

    const resultado = await this.almacen.increment(
      clave,
      VENTANA_LOGIN_MS,
      limite,
      VENTANA_LOGIN_MS,
      'login',
    );

    if (resultado.isBlocked) {
      throw new ThrottlerException();
    }

    return true;
  }
}
