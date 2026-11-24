import {
  ArgumentsHost,
  BadRequestException,
  ConflictException,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ThrottlerException } from '@nestjs/throttler';
import type { Response } from 'express';
import { HttpExceptionFilter } from '../http-exception.filter';

/** PeticionConLog mínima para el filtro (id/log los pone pino-http). */
interface PeticionFiltro {
  headers: Record<string, unknown>;
  id?: unknown;
  log?: { error: (mensaje: string) => void };
}

function crearContexto(
  peticion: PeticionFiltro = { headers: {}, id: 'req-123' },
): {
  host: ArgumentsHost;
  json: jest.Mock;
  status: jest.Mock;
} {
  const json = jest.fn();
  const status = jest.fn().mockReturnValue({ json });
  const respuesta = { status } as unknown as Response;

  const host = {
    switchToHttp: () => ({
      getResponse: () => respuesta,
      getRequest: () => peticion,
    }),
  } as unknown as ArgumentsHost;

  return { host, json, status };
}

describe('HttpExceptionFilter (formato CONTRATO_API_REST §1)', () => {
  const filtro = new HttpExceptionFilter();

  it('400 de validación → DATOS_INVALIDOS con detalles [{campo, mensaje}]', () => {
    const { host, json, status } = crearContexto();

    filtro.catch(
      new BadRequestException([
        'property campoExtra should not exist',
        'nombre must be a string',
      ]),
      host,
    );

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({
      statusCode: 400,
      codigo: 'DATOS_INVALIDOS',
      mensaje: 'Los datos enviados no son válidos.',
      requestId: 'req-123',
      detalles: [
        {
          campo: 'campoExtra',
          mensaje: 'property campoExtra should not exist',
        },
        { campo: 'nombre', mensaje: 'nombre must be a string' },
      ],
    });
  });

  it('ThrottlerException → 429 DEMASIADAS_PETICIONES', () => {
    const { host, json, status } = crearContexto();

    filtro.catch(new ThrottlerException(), host);

    expect(status).toHaveBeenCalledWith(429);
    expect(json).toHaveBeenCalledWith({
      statusCode: 429,
      codigo: 'DEMASIADAS_PETICIONES',
      mensaje: 'Demasiadas peticiones. Inténtalo de nuevo más tarde.',
      requestId: 'req-123',
    });
  });

  it('401 → NO_AUTENTICADO y 404 → NO_ENCONTRADO', () => {
    const a = crearContexto();
    filtro.catch(new UnauthorizedException(), a.host);
    expect(a.status).toHaveBeenCalledWith(401);
    expect(a.json).toHaveBeenCalledWith(
      expect.objectContaining({ codigo: 'NO_AUTENTICADO' }),
    );

    const b = crearContexto();
    filtro.catch(new NotFoundException(), b.host);
    expect(b.status).toHaveBeenCalledWith(404);
    expect(b.json).toHaveBeenCalledWith(
      expect.objectContaining({ codigo: 'NO_ENCONTRADO' }),
    );
  });

  it('respeta el codigo/mensaje propio de la excepción (p. ej. 503)', () => {
    const { host, json, status } = crearContexto();

    filtro.catch(
      new ServiceUnavailableException({
        codigo: 'SERVICIO_NO_DISPONIBLE',
        mensaje: 'El servicio no está disponible en este momento.',
      }),
      host,
    );

    expect(status).toHaveBeenCalledWith(503);
    expect(json).toHaveBeenCalledWith({
      statusCode: 503,
      codigo: 'SERVICIO_NO_DISPONIBLE',
      mensaje: 'El servicio no está disponible en este momento.',
      requestId: 'req-123',
    });
  });

  it('409 sin código propio → ERROR_INTERNO genérico (decisión B0101-09)', () => {
    const { host, json } = crearContexto();

    filtro.catch(new ConflictException('detalle interno'), host);

    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 409,
        codigo: 'ERROR_INTERNO',
      }),
    );
  });

  it('error desconocido → 500 genérico sin stack ni mensaje original', () => {
    const { host, json, status } = crearContexto({ headers: {}, id: 'req-500' });

    filtro.catch(new Error('violación de FK en tabla usuario'), host);

    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith({
      statusCode: 500,
      codigo: 'ERROR_INTERNO',
      mensaje: 'Error interno del servidor.',
      requestId: 'req-500',
    });

    const cuerpo = json.mock.calls[0][0] as Record<string, unknown>;
    expect(JSON.stringify(cuerpo)).not.toContain('violación');
    expect(JSON.stringify(cuerpo)).not.toContain('usuario');
  });

  it('sin id de pino usa la cabecera x-request-id y luego "-"', () => {
    const conCabecera = crearContexto({
      headers: { 'x-request-id': 'req-cabecera-9' },
    });
    filtro.catch(new NotFoundException(), conCabecera.host);
    expect(conCabecera.json).toHaveBeenCalledWith(
      expect.objectContaining({ requestId: 'req-cabecera-9' }),
    );

    const sinNada = crearContexto({ headers: {} });
    filtro.catch(new NotFoundException(), sinNada.host);
    expect(sinNada.json).toHaveBeenCalledWith(
      expect.objectContaining({ requestId: '-' }),
    );
  });
});
