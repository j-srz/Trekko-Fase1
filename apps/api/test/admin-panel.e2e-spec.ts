import type { INestApplication } from '@nestjs/common';
import { Rol } from '@trekko/contracts';
import { DataSource } from 'typeorm';
import { cliente, crearAppPruebas } from './crear-app';

const PASSWORD = 'Clave-E2E-Web-123';
const runId = String(Date.now());
const prefijo = `[E2E-WEB-${runId}]`;
const slugCategoria = `e2e-web-${runId}`;
const claveMunicipio = `e2e-web-${runId}`;
const centro = { lat: 21.88, lng: -102.3 };

const HORARIO = {
  lun: [],
  mar: [],
  mie: [],
  jue: [],
  vie: [],
  sab: [],
  dom: [],
};

describe('WEB-01 — endpoints administrativos disponibles', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let servidor: ReturnType<typeof cliente>;
  let admin: { id: string; autorizacion: string };
  let explorador: { id: string; autorizacion: string };
  let municipioId: number;
  let poiId: string;
  let itinerarioId: string;
  let itinerarioBorradoId: string;

  async function registrar(
    etiqueta: string,
  ): Promise<{ id: string; autorizacion: string }> {
    const respuesta = await servidor.post('/auth/register').send({
      nombre: `${prefijo} ${etiqueta}`,
      correo: `web-${runId}-${etiqueta}@trekko.test`,
      password: PASSWORD,
      aceptaAviso: true,
    });
    expect(respuesta.status).toBe(201);
    return {
      id: respuesta.body.usuario.id as string,
      autorizacion: `Bearer ${respuesta.body.tokens.accessToken as string}`,
    };
  }

  async function limpiar(): Promise<void> {
    if (!dataSource?.isInitialized) return;

    await dataSource.query(
      'DELETE FROM itinerario WHERE usuario_id IN (SELECT id FROM usuario WHERE correo LIKE $1)',
      [`web-${runId}-%@trekko.test`],
    );
    await dataSource.query('DELETE FROM poi WHERE nombre LIKE $1', [
      `${prefijo}%`,
    ]);
    await dataSource.query('DELETE FROM usuario WHERE correo LIKE $1', [
      `web-${runId}-%@trekko.test`,
    ]);
    await dataSource.query('DELETE FROM municipio WHERE clave = $1', [
      claveMunicipio,
    ]);
    await dataSource.query('DELETE FROM categoria WHERE slug = $1', [
      slugCategoria,
    ]);
  }

  beforeAll(async () => {
    app = await crearAppPruebas();
    dataSource = app.get(DataSource);
    await dataSource.runMigrations();
    servidor = cliente(app);
    await limpiar();

    await dataSource.query<Array<{ id: number }>>(
      `
        INSERT INTO categoria (slug, nombre, tipo_gasto)
        VALUES ($1, $2, 'comida')
        RETURNING id
      `,
      [slugCategoria, `${prefijo} Categoría`],
    );
    const municipio = await dataSource.query<Array<{ id: number }>>(
      `
        INSERT INTO municipio (clave, nombre, es_pueblo_magico, centroide)
        VALUES ($1, $2, false, ST_SetSRID(ST_MakePoint($3, $4), 4326))
        RETURNING id
      `,
      [claveMunicipio, `${prefijo} Municipio`, centro.lng, centro.lat],
    );
    municipioId = municipio[0].id;

    admin = await registrar('admin');
    explorador = await registrar('explorador');
    await dataSource.query(
      'UPDATE usuario SET roles = $2::rol_usuario[], modo_activo = $3::rol_usuario WHERE id = $1',
      [admin.id, [Rol.Admin], Rol.Admin],
    );

    const poi = await servidor
      .post('/admin/pois')
      .set('Authorization', admin.autorizacion)
      .send({
        nombre: `${prefijo} Lugar`,
        categoriaSlug: slugCategoria,
        municipioId,
        lat: centro.lat,
        lng: centro.lng,
        horario: HORARIO,
      });
    expect(poi.status).toBe(201);
    poiId = poi.body.id as string;

    const itinerarios = await dataSource.query<Array<{ id: string }>>(
      `
        INSERT INTO itinerario (
          usuario_id, municipio_id, fecha_viaje, presupuesto_mxn,
          duracion_solicitada_min, intereses, parametros, costo_total,
          duracion_total_min, desglose, advertencias
        )
        VALUES (
          $1, $2, CURRENT_DATE, 100, 60, '{}',
          $3::jsonb, 100, 60, '{}'::jsonb, '[]'::jsonb
        )
        RETURNING id
      `,
      [
        admin.id,
        municipioId,
        JSON.stringify({
          dias: [{ dia: 1, fecha: new Date().toISOString().slice(0, 10), paradas: [] }],
        }),
      ],
    );
    itinerarioId = itinerarios[0].id;
    const borrado = await dataSource.query<Array<{ id: string }>>(
      `
        INSERT INTO itinerario (
          usuario_id, municipio_id, fecha_viaje, presupuesto_mxn,
          duracion_solicitada_min, intereses, parametros, costo_total,
          duracion_total_min, desglose, advertencias, deleted_at
        )
        VALUES (
          $1, $2, CURRENT_DATE, 100, 60, '{}',
          $3::jsonb, 100, 60, '{}'::jsonb, '[]'::jsonb, now()
        )
        RETURNING id
      `,
      [
        admin.id,
        municipioId,
        JSON.stringify({
          dias: [{ dia: 1, fecha: new Date().toISOString().slice(0, 10), paradas: [] }],
        }),
      ],
    );
    itinerarioBorradoId = borrado[0].id;
  });

  afterAll(async () => {
    await limpiar();
    await app?.close();
  });

  it('requiere sesión admin para cada listado', async () => {
    for (const ruta of [
      '/admin/usuarios',
      '/admin/pois',
      '/admin/itinerarios',
    ]) {
      expect((await servidor.get(ruta)).status).toBe(401);
      expect(
        (
          await servidor
            .get(ruta)
            .set('Authorization', explorador.autorizacion)
        ).status,
      ).toBe(403);
    }
  });

  it('pagina cuentas y filtra por estado y búsqueda', async () => {
    const respuesta = await servidor
      .get(`/admin/usuarios?estado=activa&q=${encodeURIComponent(prefijo)}`)
      .set('Authorization', admin.autorizacion);

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.meta).toMatchObject({
      page: 1,
      limit: 20,
      total: 2,
    });
    expect(respuesta.body.data.map((fila: { correo: string }) => fila.correo))
      .toEqual(
        expect.arrayContaining([
          `web-${runId}-admin@trekko.test`,
          `web-${runId}-explorador@trekko.test`,
        ]),
      );
    expect(respuesta.body.data[0]).not.toHaveProperty('hashPassword');
  });

  it('lista y filtra POIs, y permite activar u ocultar individualmente', async () => {
    const ocultar = await servidor
      .patch(`/admin/pois/${poiId}`)
      .set('Authorization', admin.autorizacion)
      .send({ activo: false });
    expect(ocultar.status).toBe(200);
    expect(ocultar.body.activo).toBe(false);

    const inactivos = await servidor
      .get(`/admin/pois?activo=false&q=${encodeURIComponent(prefijo)}`)
      .set('Authorization', admin.autorizacion);
    expect(inactivos.status).toBe(200);
    expect(inactivos.body.meta.total).toBe(1);
    expect(inactivos.body.data[0]).toMatchObject({
      id: poiId,
      activo: false,
    });

    const reactivar = await servidor
      .patch(`/admin/pois/${poiId}`)
      .set('Authorization', admin.autorizacion)
      .send({ activo: true });
    expect(reactivar.status).toBe(200);
    expect(reactivar.body.activo).toBe(true);

    const reales = await servidor
      .get(`/admin/pois?esEjemplo=false&q=${encodeURIComponent(prefijo)}`)
      .set('Authorization', admin.autorizacion);
    expect(reales.status).toBe(200);
    expect(reales.body.meta.total).toBe(1);
    expect(reales.body.data[0]).toMatchObject({
      id: poiId,
      esEjemplo: false,
    });
    expect(typeof reales.body.data[0].destinoId).toBe('number');

    const ejemplos = await servidor
      .get(`/admin/pois?esEjemplo=true&q=${encodeURIComponent(prefijo)}`)
      .set('Authorization', admin.autorizacion);
    expect(ejemplos.status).toBe(200);
    expect(ejemplos.body.meta.total).toBe(0);
  });

  it('lista solo itinerarios no eliminados con datos mínimos del propietario', async () => {
    const respuesta = await servidor
      .get('/admin/itinerarios?page=1&limit=5')
      .set('Authorization', admin.autorizacion);

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.meta.total).toBeGreaterThanOrEqual(1);
    expect(respuesta.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: itinerarioId,
          propietario: {
            id: admin.id,
            nombre: `${prefijo} admin`,
            correo: `web-${runId}-admin@trekko.test`,
          },
          municipio: { id: municipioId, nombre: `${prefijo} Municipio` },
          costoTotalMxn: 100,
          duracionTotalMin: 60,
          dias: 1,
        }),
      ]),
    );
    expect(
      respuesta.body.data.some(
        (fila: { id: string }) => fila.id === itinerarioBorradoId,
      ),
    ).toBe(false);
    expect(respuesta.body.data[0]).not.toHaveProperty('parametros');
  });
});
