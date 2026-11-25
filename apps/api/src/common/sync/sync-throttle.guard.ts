import {
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import {
  InjectThrottlerStorage,
  ThrottlerException,
  type ThrottlerStorage,
} from '@nestjs/throttler';
import { createHash } from 'node:crypto';

/** Límite específico de `POST /sync`: 30 peticiones por minuto y usuario. */
export const LIMITE_SYNC = 30;
export const VENTANA_SYNC_MS = 60_000;

/**
 * Throttle propio de `POST /sync` (BACK-06 tarea 6).
 *
 * El throttler global cuenta por IP; el contrato pide un límite por
 * **usuario**. Se apoya en el storage compartido del `ThrottlerModule`
 * (mismo patrón que `LoginThrottleGuard`, BACK-02) para no duplicar estado.
 * El guard global de JWT ya ejecutó antes, por lo que `req.user` está poblado.
 */
@Injectable()
export class SyncThrottleGuard implements CanActivate {
  constructor(
    @InjectThrottlerStorage()
    private readonly almacen: ThrottlerStorage,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const peticion = context.switchToHttp().getRequest<{
      user?: { id?: string };
      ip?: string;
    }>();
    const identificador = peticion.user?.id
      ? `usuario:${peticion.user.id}`
      : `ip:${peticion.ip ?? 'sin-ip'}`;
    const clave = createHash('sha256')
      .update(`sync:${identificador}`, 'utf8')
      .digest('hex');

    const resultado = await this.almacen.increment(
      clave,
      VENTANA_SYNC_MS,
      LIMITE_SYNC,
      VENTANA_SYNC_MS,
      'sync',
    );

    if (resultado.isBlocked) {
      throw new ThrottlerException();
    }
    return true;
  }
}
