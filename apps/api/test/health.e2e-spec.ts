import type { INestApplication } from '@nestjs/common';
import { cliente, crearAppPruebas } from './crear-app';

/**
 * E2E de `GET /health` (E-23, BACK-01 tarea 11).
 * Prerequisito: BD de pruebas levantada (db:up) — la app se conecta a
 * TEST_DATABASE_URL mediante test/setup-e2e.ts.
 */
describe('GET /health', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await crearAppPruebas();
  });

  afterAll(async () => {
    await app.close();
  });

  it('responde 200 con { status: "ok" } y verifica la BD', async () => {
    const respuesta = await cliente(app).get('/health');
    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({ status: 'ok' });
  });

  it('es público: no exige token y devuelve x-request-id', async () => {
    const respuesta = await cliente(app)
      .get('/health')
      .set('x-request-id', 'prueba-salud-1');

    expect(respuesta.status).toBe(200);
    // Respeta el requestId entrante y lo devuelve en la cabecera.
    expect(respuesta.headers['x-request-id']).toBe('prueba-salud-1');
  });

  it('genera un requestId (uuid) cuando el cliente no lo envía', async () => {
    const respuesta = await cliente(app).get('/health');
    const id = respuesta.headers['x-request-id'];

    expect(typeof id).toBe('string');
    expect(String(id)).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
  });
});
