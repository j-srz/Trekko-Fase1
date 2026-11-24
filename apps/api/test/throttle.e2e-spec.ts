import type { INestApplication } from '@nestjs/common';
import { cliente } from './crear-app';

/**
 * E2E del throttler global (BACK-01 tarea 6): 429 con DEMASIADAS_PETICIONES.
 *
 * El límite se fija ANTES de importar AppModule (import dinámico) porque
 * ThrottlerModule.forRootAsync lo lee al crearse. Se restaura al terminar
 * para no contaminar otras suites que corren en el mismo proceso (--runInBand).
 */
process.env.THROTTLE_TTL = '60000';
process.env.THROTTLE_LIMIT = '2';

describe('Throttler global (429)', () => {
  let app: INestApplication;
  const ttlOriginal = process.env.THROTTLE_TTL;
  const limitOriginal = process.env.THROTTLE_LIMIT;

  beforeAll(async () => {
    const { crearAppPruebas } = await import('./crear-app');
    app = await crearAppPruebas();
  });

  afterAll(async () => {
    await app.close();
    process.env.THROTTLE_TTL = ttlOriginal;
    process.env.THROTTLE_LIMIT = limitOriginal;
  });

  it('bloquea con 429 y DEMASIADAS_PETICIONES al superar el límite', async () => {
    const servidor = cliente(app);

    const primera = await servidor.get('/health');
    const segunda = await servidor.get('/health');
    const tercera = await servidor.get('/health');

    expect(primera.status).toBe(200);
    expect(segunda.status).toBe(200);

    expect(tercera.status).toBe(429);
    expect(tercera.body.statusCode).toBe(429);
    expect(tercera.body.codigo).toBe('DEMASIADAS_PETICIONES');
    expect(typeof tercera.body.requestId).toBe('string');
  });
});
