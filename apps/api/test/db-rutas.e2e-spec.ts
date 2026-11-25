import { dataSource } from '../src/database/data-source';

/**
 * DB-04 — Rutas, itinerarios y sync_operacion (§5 tarea 3).
 *
 * Verifica el DDL de `docs/specs/DB/DB-04_Rutas_Itinerarios_Sync.md` §4:
 * intercambio de `orden` con la restricción DEFERRABLE, idempotencia de
 * `(usuario_id, op_id)` en itinerarios, rechazo del enum `estado_ruta`,
 * borrado en cascada de las paradas y los checks principales.
 *
 * Crea su propio municipio/categoría/usuario/POIs con prefijo único para no
 * depender de los seeds ni ensuciar `trekko_test`.
 */

const SUFIJO = `${Date.now()}`;
const CLAVE_MUNICIPIO = `e2e-rutas-${SUFIJO}`;
const CORREO_AUTOR = `rutas-${SUFIJO}@trekko.test`;
const NOMBRE_POI = `[E2E-RUTAS-${SUFIJO}]`;

let municipioId = 0;
let categoriaId = 0;
let usuarioId = '';
let rutaId = '';
let rutaCascadaId = '';
let poiIds: string[] = [];

async function capturarError(
  consulta: () => Promise<unknown>,
): Promise<{ codigo: string; restriccion: string }> {
  try {
    await consulta();
  } catch (error) {
    const driverError = (error as { driverError?: { code?: string; constraint?: string } })
      .driverError;
    return { codigo: driverError?.code ?? '', restriccion: driverError?.constraint ?? '' };
  }
  throw new Error('Se esperaba un error de base de datos y la consulta pasó.');
}

async function crearPoi(sufijoPoi: string, lng: number, lat: number): Promise<string> {
  const filas = await dataSource.query<Array<{ id: string }>>(
    `
      INSERT INTO poi (nombre, categoria_id, municipio_id, ubicacion)
      VALUES ($1, $2, $3, ST_SetSRID(ST_MakePoint($4, $5), 4326))
      RETURNING id
    `,
    [`${NOMBRE_POI} ${sufijoPoi}`, categoriaId, municipioId, lng, lat],
  );
  return filas[0]?.id ?? '';
}

async function crearRuta(titulo: string, paradas: readonly string[]): Promise<string> {
  const filas = await dataSource.query<Array<{ id: string }>>(
    `
      INSERT INTO ruta (
        autor_id, tipo, estado, titulo, municipio_id, costo_estimado,
        duracion_min, publicada_en
      )
      VALUES ($1, 'comunitaria', 'publicada', $2, $3, 100, 60, now())
      RETURNING id
    `,
    [usuarioId, titulo, municipioId],
  );
  const id = filas[0]?.id ?? '';

  for (const [indice, poiId] of paradas.entries()) {
    await dataSource.query(
      'INSERT INTO ruta_poi (ruta_id, poi_id, orden, duracion_visita_min) VALUES ($1, $2, $3, 30)',
      [id, poiId, indice + 1],
    );
  }

  return id;
}

async function insertarItinerario(opId: string | null): Promise<void> {
  await dataSource.query(
    `
      INSERT INTO itinerario (
        usuario_id, titulo, municipio_id, fecha_viaje, presupuesto_mxn,
        duracion_solicitada_min, parametros, costo_total, duracion_total_min,
        desglose, op_id
      )
      VALUES ($1, $2, $3, '2026-12-01', 500, 240, '{}'::jsonb, 400, 200, '{}'::jsonb, $4)
    `,
    [usuarioId, `Itinerario ${SUFIJO}`, municipioId, opId],
  );
}

describe('DB-04 — rutas, itinerarios y sync_operacion', () => {
  beforeAll(async () => {
    await dataSource.initialize();
    await dataSource.runMigrations();

    const municipios = await dataSource.query<Array<{ id: number }>>(
      `
        INSERT INTO municipio (clave, nombre, centroide)
        VALUES ($1, $2, ST_SetSRID(ST_MakePoint(-102.7, 21.8), 4326))
        RETURNING id
      `,
      [CLAVE_MUNICIPIO, `Municipio rutas ${SUFIJO}`],
    );
    municipioId = municipios[0]?.id ?? 0;

    const categorias = await dataSource.query<Array<{ id: number }>>(
      `
        INSERT INTO categoria (slug, nombre, tipo_gasto)
        VALUES ($1, $2, 'actividad')
        RETURNING id
      `,
      [`e2e-rutas-${SUFIJO}`, `Categoría rutas ${SUFIJO}`],
    );
    categoriaId = categorias[0]?.id ?? 0;

    const usuarios = await dataSource.query<Array<{ id: string }>>(
      `
        INSERT INTO usuario (nombre, correo, hash_password, acepto_aviso_en)
        VALUES ($1, $2, $3, now())
        RETURNING id
      `,
      [`Autor rutas ${SUFIJO}`, CORREO_AUTOR, 'hash-de-prueba'],
    );
    usuarioId = usuarios[0]?.id ?? '';

    poiIds = [
      await crearPoi('uno', -102.7, 21.8),
      await crearPoi('dos', -102.71, 21.81),
      await crearPoi('tres', -102.72, 21.82),
    ];

    rutaId = await crearRuta(`[E2E-RUTAS-${SUFIJO}] Centro`, poiIds);
    rutaCascadaId = await crearRuta(`[E2E-RUTAS-${SUFIJO}] Corta`, [poiIds[0] ?? '']);
  });

  afterAll(async () => {
    if (dataSource.isInitialized) {
      try {
        await dataSource.query('DELETE FROM sync_operacion WHERE usuario_id = $1', [usuarioId]);
        await dataSource.query('DELETE FROM itinerario_parada WHERE itinerario_id IN (SELECT id FROM itinerario WHERE usuario_id = $1)', [usuarioId]);
        await dataSource.query('DELETE FROM itinerario WHERE usuario_id = $1', [usuarioId]);
        await dataSource.query('DELETE FROM ruta_poi WHERE ruta_id IN (SELECT id FROM ruta WHERE autor_id = $1)', [usuarioId]);
        await dataSource.query('DELETE FROM ruta WHERE autor_id = $1', [usuarioId]);
        await dataSource.query('DELETE FROM poi WHERE municipio_id = $1', [municipioId]);
        await dataSource.query('DELETE FROM usuario WHERE id = $1', [usuarioId]);
        await dataSource.query('DELETE FROM categoria WHERE id = $1', [categoriaId]);
        await dataSource.query('DELETE FROM municipio WHERE id = $1', [municipioId]);
      } finally {
        await dataSource.destroy();
      }
    }
  });

  it('crea las 5 tablas con sus restricciones e índices', async () => {
    const tablas = await dataSource.query<Array<{ tabla: string }>>(
      `SELECT tablename AS tabla FROM pg_tables WHERE schemaname = 'public' AND tablename = ANY($1::text[])`,
      [['ruta', 'ruta_poi', 'itinerario', 'itinerario_parada', 'sync_operacion']],
    );
    expect(tablas.map((fila) => fila.tabla).sort()).toEqual([
      'itinerario',
      'itinerario_parada',
      'ruta',
      'ruta_poi',
      'sync_operacion',
    ]);

    const indices = await dataSource.query<Array<{ nombre: string }>>(
      `SELECT indexname AS nombre FROM pg_indexes WHERE schemaname = 'public' AND indexname = ANY($1::text[])`,
      [
        [
          'idx_ruta_estado_tipo',
          'idx_ruta_autor',
          'idx_ruta_municipio',
          'uq_itinerario_usuario_op',
          'idx_itinerario_usuario',
          'idx_sync_operacion_usuario',
        ],
      ],
    );
    expect(indices.map((fila) => fila.nombre).sort()).toEqual([
      'idx_itinerario_usuario',
      'idx_ruta_autor',
      'idx_ruta_estado_tipo',
      'idx_ruta_municipio',
      'idx_sync_operacion_usuario',
      'uq_itinerario_usuario_op',
    ]);

    const diferible = await dataSource.query<Array<{ condeferrable: boolean }>>(
      `SELECT condeferrable FROM pg_constraint WHERE conname = 'uq_ruta_poi_orden'`,
    );
    expect(diferible[0]?.condeferrable).toBe(true);
  });

  it('permite intercambiar el orden de dos paradas dentro de una sola transacción', async () => {
    await dataSource.transaction(async (manager) => {
      await manager.query('UPDATE ruta_poi SET orden = 2 WHERE ruta_id = $1 AND poi_id = $2', [
        rutaId,
        poiIds[0],
      ]);
      await manager.query('UPDATE ruta_poi SET orden = 1 WHERE ruta_id = $1 AND poi_id = $2', [
        rutaId,
        poiIds[1],
      ]);
    });

    const ordenes = await dataSource.query<Array<{ poi_id: string; orden: number }>>(
      'SELECT poi_id, orden FROM ruta_poi WHERE ruta_id = $1 ORDER BY orden',
      [rutaId],
    );
    expect(ordenes.map((fila) => fila.orden)).toEqual([1, 2, 3]);
    expect(ordenes[0]?.poi_id).toBe(poiIds[1]);
    expect(ordenes[1]?.poi_id).toBe(poiIds[0]);
  });

  it('rechaza el orden duplicado cuando no hay transacción que difiera el chequeo', async () => {
    const error = await capturarError(() =>
      dataSource.query('UPDATE ruta_poi SET orden = 2 WHERE ruta_id = $1 AND orden = 1', [
        rutaId,
      ]),
    );
    expect(error.codigo).toBe('23505');
    expect(error.restriccion).toBe('uq_ruta_poi_orden');
  });

  it('valida los checks de ruta y de ruta_poi', async () => {
    const sinPublicacion = await capturarError(() =>
      dataSource.query(
        `
          INSERT INTO ruta (autor_id, tipo, estado, titulo, municipio_id)
          VALUES ($1, 'original', 'publicada', $2, $3)
        `,
        [usuarioId, `[E2E-RUTAS-${SUFIJO}] Sin fecha`, municipioId],
      ),
    );
    expect(sinPublicacion.codigo).toBe('23514');
    expect(sinPublicacion.restriccion).toBe('ck_ruta_publicada');

    const costoNegativo = await capturarError(() =>
      dataSource.query(
        `
          INSERT INTO ruta (autor_id, tipo, titulo, municipio_id, costo_estimado)
          VALUES ($1, 'original', $2, $3, -1)
        `,
        [usuarioId, `[E2E-RUTAS-${SUFIJO}] Costo`, municipioId],
      ),
    );
    expect(costoNegativo.codigo).toBe('23514');
    expect(costoNegativo.restriccion).toBe('ck_ruta_costo');

    const duracionFuera = await capturarError(() =>
      dataSource.query(
        'INSERT INTO ruta_poi (ruta_id, poi_id, orden, duracion_visita_min) VALUES ($1, $2, 9, 4)',
        [rutaId, poiIds[2]],
      ),
    );
    expect(duracionFuera.codigo).toBe('23514');
    expect(duracionFuera.restriccion).toBe('ck_ruta_poi_duracion');
  });

  it('no duplica un itinerario con el mismo (usuario_id, op_id)', async () => {
    const opId = '11111111-1111-4111-8111-111111111111';
    await insertarItinerario(opId);

    const duplicado = await capturarError(() => insertarItinerario(opId));
    expect(duplicado.codigo).toBe('23505');
    expect(duplicado.restriccion).toBe('uq_itinerario_usuario_op');

    // El índice es parcial: varios itinerarios sin `op_id` sí conviven.
    await insertarItinerario(null);
    await insertarItinerario(null);

    const total = await dataSource.query<Array<{ total: number }>>(
      'SELECT count(*)::int AS total FROM itinerario WHERE usuario_id = $1',
      [usuarioId],
    );
    expect(total[0]?.total).toBe(3);
  });

  it('rechaza valores de estado_ruta fuera del enum de Fase 1', async () => {
    const error = await capturarError(() =>
      dataSource.query(
        `
          INSERT INTO ruta (autor_id, tipo, estado, titulo, municipio_id)
          VALUES ($1, 'original', 'archivada', $2, $3)
        `,
        [usuarioId, `[E2E-RUTAS-${SUFIJO}] Estado`, municipioId],
      ),
    );
    expect(error.codigo).toBe('22P02');
  });

  it('rechaza un estado de sync_operacion fuera del check', async () => {
    const error = await capturarError(() =>
      dataSource.query(
        `
          INSERT INTO sync_operacion (op_id, usuario_id, tipo, estado)
          VALUES ('22222222-2222-4222-8222-222222222222', $1, 'favorito', 'pendiente')
        `,
        [usuarioId],
      ),
    );
    expect(error.codigo).toBe('23514');
    expect(error.restriccion).toBe('ck_sync_operacion_estado');
  });

  it('borrar una ruta borra sus paradas', async () => {
    const antes = await dataSource.query<Array<{ total: number }>>(
      'SELECT count(*)::int AS total FROM ruta_poi WHERE ruta_id = $1',
      [rutaCascadaId],
    );
    expect(antes[0]?.total).toBe(1);

    await dataSource.query('DELETE FROM ruta WHERE id = $1', [rutaCascadaId]);

    const despues = await dataSource.query<Array<{ total: number }>>(
      'SELECT count(*)::int AS total FROM ruta_poi WHERE ruta_id = $1',
      [rutaCascadaId],
    );
    expect(despues[0]?.total).toBe(0);
  });
});
