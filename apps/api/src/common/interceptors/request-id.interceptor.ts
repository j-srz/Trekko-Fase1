import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Observable } from 'rxjs';
import type { Request, Response } from 'express';

/**
 * Asegura un `requestId` por petición:
 * - respeta el `x-request-id` entrante,
 * - si falta, genera uno (pino-http/genReqId ya lo hizo en el middleware;
 *   este interceptor es la red de seguridad y garantiza la cabecera),
 * - lo devuelve en la respuesta como `x-request-id`,
 * - lo deja disponible en `request.id` para HttpExceptionFilter.
 */
@Injectable()
export class RequestIdInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const peticion = http.getRequest<Request & { id: unknown }>();
    const respuesta = http.getResponse<Response>();

    const entrante = peticion.headers['x-request-id'];
    const id =
      typeof peticion.id === 'string' && peticion.id.length > 0
        ? peticion.id
        : typeof peticion.id === 'number'
          ? String(peticion.id)
          : typeof entrante === 'string' && entrante.length > 0
            ? entrante
            : randomUUID();

    peticion.id = id;
    if (!respuesta.getHeader('x-request-id')) {
      respuesta.setHeader('x-request-id', id);
    }

    return next.handle();
  }
}
