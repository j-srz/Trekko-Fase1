import {
  CallHandler,
  ExecutionContext,
  HttpException,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { createHash } from 'node:crypto';
import { catchError, tap, throwError, type Observable } from 'rxjs';
import type { Request } from 'express';

/**
 * Registro estructurado de eventos de seguridad (BACK-07 tarea 6, QA-01 A09).
 *
 * - `POST /auth/login` rechazado (401/403): `auth.login_fallido` con
 *   requestId, IP y hash del correo (NUNCA el correo ni la contraseña).
 * - Cualquier `/admin/*`: `admin.accion` / `admin.accion_fallida` con
 *   requestId, usuarioId, método, ruta y status. No se registra el cuerpo.
 *
 * Usa el logger de pino-http (`req.log`) para heredar el requestId y la
 * redacción ya configurada en app.module.ts.
 */
interface RegistroPino {
  info: (objeto: Record<string, unknown>, mensaje?: string) => void;
  warn: (objeto: Record<string, unknown>, mensaje?: string) => void;
}

type PeticionAuditable = Request & {
  id?: unknown;
  log?: RegistroPino;
  user?: { id?: string };
};

@Injectable()
export class AuditoriaInterceptor implements NestInterceptor {
  intercept(contexto: ExecutionContext, siguiente: CallHandler): Observable<unknown> {
    const peticion = contexto.switchToHttp().getRequest<PeticionAuditable>();
    const ruta = rutaDe(peticion);
    const esLogin = peticion.method === 'POST' && ruta === '/auth/login';
    const esAdmin = ruta.startsWith('/admin/');
    const log = peticion.log;

    if ((!esLogin && !esAdmin) || !log) {
      return siguiente.handle();
    }

    const base = {
      requestId: requestIdDe(peticion),
      metodo: peticion.method,
      ruta,
    };

    return siguiente.handle().pipe(
      tap(() => {
        if (esAdmin) {
          log.info(
            {
              evento: 'admin.accion',
              ...base,
              usuarioId: peticion.user?.id ?? null,
              statusCode: estadoDe(peticion),
            },
            'Acción administrativa',
          );
        }
      }),
      catchError((error: unknown) => {
        const statusCode =
          error instanceof HttpException ? error.getStatus() : 500;

        if (esLogin && (statusCode === 401 || statusCode === 403)) {
          log.warn(
            {
              evento: 'auth.login_fallido',
              ...base,
              ip: peticion.ip,
              // Hash truncado: permite correlacionar intentos sin guardar PII.
              correoHash: hashCorreo(
                (peticion.body as { correo?: unknown } | undefined)?.correo,
              ),
              statusCode,
            },
            'Intento de inicio de sesión fallido',
          );
        } else if (esAdmin) {
          log.warn(
            {
              evento: 'admin.accion_fallida',
              ...base,
              usuarioId: peticion.user?.id ?? null,
              statusCode,
            },
            'Acción administrativa fallida',
          );
        }

        return throwError(() => error);
      }),
    );
  }
}

function rutaDe(peticion: PeticionAuditable): string {
  const url =
    typeof peticion.originalUrl === 'string'
      ? peticion.originalUrl
      : (peticion.url ?? '');
  return url.split('?')[0] || '/';
}

function requestIdDe(peticion: PeticionAuditable): string {
  const id = peticion.id;
  if (typeof id === 'string' && id.length > 0) {
    return id;
  }
  if (typeof id === 'number') {
    return String(id);
  }
  const cabecera = peticion.headers['x-request-id'];
  return typeof cabecera === 'string' && cabecera.length > 0
    ? cabecera
    : '-';
}

function estadoDe(peticion: PeticionAuditable): number {
  const statusCode = peticion.res?.statusCode;
  return typeof statusCode === 'number' ? statusCode : 200;
}

/** Hash estable del correo normalizado (nunca se registra el valor original). */
function hashCorreo(valor: unknown): string | null {
  if (typeof valor !== 'string' || valor.trim() === '') {
    return null;
  }
  return createHash('sha256')
    .update(valor.trim().toLowerCase())
    .digest('hex')
    .slice(0, 16);
}
