import { BadRequestException, NotFoundException } from '@nestjs/common';
import { motivoDeError, TOLERANCIA_FUTURO_SYNC_MS } from '../sync.service';

describe('SyncService — utilidades', () => {
  it('respeta el código de una HttpException de negocio', () => {
    const error = new BadRequestException({
      codigo: 'DATOS_INVALIDOS',
      mensaje: 'x',
    });
    expect(motivoDeError(error)).toBe('DATOS_INVALIDOS');
  });

  it('usa NO_ENCONTRADO en eliminaciones ajenas o inexistentes', () => {
    const error = new NotFoundException({
      codigo: 'NO_ENCONTRADO',
      mensaje: 'Itinerario no encontrado.',
    });
    expect(motivoDeError(error)).toBe('NO_ENCONTRADO');
  });

  it('un 4xx sin código explícito se rechaza como DATOS_INVALIDOS', () => {
    expect(motivoDeError(new BadRequestException('mal'))).toBe(
      'DATOS_INVALIDOS',
    );
  });

  it('un error no-HTTP se rechaza como ERROR_INTERNO (sin detalles)', () => {
    expect(motivoDeError(new Error('violación de FK'))).toBe('ERROR_INTERNO');
  });

  it('mantiene la tolerancia de 5 minutos del contrato', () => {
    expect(TOLERANCIA_FUTURO_SYNC_MS).toBe(5 * 60 * 1000);
  });
});
