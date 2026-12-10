import { dataSource } from '../src/database/data-source';
import { FichaYLugar1796880177477 } from '../src/database/migrations/1796880177477-FichaYLugar';
import { ServiciosActividadesTarifas1796881300000 } from '../src/database/migrations/1796881300000-ServiciosActividadesTarifas';
import { ReputacionYAportes1796882000000 } from '../src/database/migrations/1796882000000-ReputacionYAportes';
import { TrasladosYGenerador1796883000000 } from '../src/database/migrations/1796883000000-TrasladosYGenerador';

/**
 * DB-02 — esquema de Fase 1 (usuarios, catálogo, negocios y POIs).
 * Verifica el DDL de `docs/specs/DB/DB-02_Usuarios_Catalogo_Negocios.md` §4:
 * nombres de tablas/columnas/checks/índices, unicidad de correo sin distinguir
 * mayúsculas, reglas de negocio y uso del índice geográfico.
 */

const TABLAS_F1 = [
  'categoria',
  'destino',
  'municipio',
  'negocio',
  'poi',
  'refresh_token',
  'suscripcion',
  'usuario',
];

const INDICES_F1 = [
  'uq_usuario_proveedor',
  'idx_refresh_token_usuario',
  'idx_refresh_token_familia',
  'idx_negocio_propietario',
  'uq_suscripcion_activa_por_negocio',
  'uq_suscripcion_referencia',
  'idx_poi_ubicacion_gist',
  'idx_poi_ubicacion_geog',
  'idx_poi_categoria',
  'idx_poi_municipio',
  'idx_poi_updated',
  'idx_poi_negocio',
  'idx_poi_nombre_trgm',
  'uq_municipio_clave_inegi',
  'idx_destino_municipio',
  'idx_poi_destino',
];

const CHECKS_F1 = [
  'ck_categoria_tipo_gasto',
  'ck_usuario_proveedor',
  'ck_usuario_password',
  'ck_usuario_modo_en_roles',
  'ck_usuario_puntos',
  'ck_usuario_reputacion',
  'ck_suscripcion_vigencia',
  'ck_poi_srid',
  'ck_poi_costo',
  'ck_poi_duracion',
];

const TRIGGERS_F1 = ['trg_usuario_updated', 'trg_negocio_updated', 'trg_poi_updated'];

/** Sufijo único para no chocar con corridas anteriores en `trekko_test`. */
const SUFIJO = `${Date.now()}`;
const CORREO_BASE = `base-${SUFIJO}@trekko.mx`;
const CORREO_MINUSCULAS = `prueba-${SUFIJO}@trekko.mx`;
const CORREO_MAYUSCULAS = `PRUEBA-${SUFIJO}@TREKKO.MX`;

let municipioId = 0;
let categoriaId = 0;
let usuarioId = '';
let negocioId = '';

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
  throw new Error('Se esperaba un error de la base de datos y la consulta pasó');
}

async function tablasPublicas(): Promise<string[]> {
  const filas = await dataSource.query<Array<{ tablename: string }>>(`
    SELECT tablename
    FROM pg_tables
    WHERE schemaname = 'public'
    ORDER BY tablename
  `);
  return filas.map((fila) => fila.tablename);
}

async function insertarPoi(
  nombre: string,
  geometria: string,
  parametros: unknown[] = [],
): Promise<void> {
  await dataSource.query(
    `
      INSERT INTO poi (nombre, categoria_id, municipio_id, ubicacion)
      VALUES ($1, $2, $3, ${geometria})
    `,
    [nombre, categoriaId, municipioId, ...parametros],
  );
}

describe('DB-02 — usuarios, catálogo, negocios y POIs', () => {
  beforeAll(async () => {
    await dataSource.initialize();
    await dataSource.runMigrations();

    const municipios = await dataSource.query<Array<{ id: number }>>(
      `
        INSERT INTO municipio (clave, nombre, centroide)
        VALUES ($1, $2, ST_SetSRID(ST_MakePoint(-102.7, 21.8), 4326))
        RETURNING id
      `,
      [`prueba-${SUFIJO}`, 'Municipio de prueba'],
    );
    municipioId = municipios[0]?.id ?? 0;

    const categorias = await dataSource.query<Array<{ id: number }>>(
      `
        INSERT INTO categoria (slug, nombre, tipo_gasto)
        VALUES ($1, $2, 'comida')
        RETURNING id
      `,
      [`prueba-${SUFIJO}`, 'Categoría de prueba'],
    );
    categoriaId = categorias[0]?.id ?? 0;

    const usuarios = await dataSource.query<Array<{ id: string }>>(
      `
        INSERT INTO usuario (nombre, correo, hash_password, acepto_aviso_en)
        VALUES ($1, $2, $3, now())
        RETURNING id
      `,
      ['Usuario de prueba', CORREO_BASE, 'hash-de-prueba'],
    );
    usuarioId = usuarios[0]?.id ?? '';

    const negocios = await dataSource.query<Array<{ id: string }>>(
      `
        INSERT INTO negocio (propietario_id, nombre, categoria_id)
        VALUES ($1, $2, $3)
        RETURNING id
      `,
      [usuarioId, 'Negocio de prueba', categoriaId],
    );
    negocioId = negocios[0]?.id ?? '';
  });

  afterAll(async () => {
    if (dataSource.isInitialized) {
      try {
        await dataSource.query('DELETE FROM poi WHERE municipio_id = $1', [municipioId]);
        await dataSource.query('DELETE FROM suscripcion WHERE negocio_id = $1', [negocioId]);
        await dataSource.query('DELETE FROM negocio WHERE id = $1', [negocioId]);
        await dataSource.query('DELETE FROM refresh_token WHERE usuario_id = $1', [usuarioId]);
        await dataSource.query('DELETE FROM usuario WHERE id = $1', [usuarioId]);
        await dataSource.query('DELETE FROM categoria WHERE id = $1', [categoriaId]);
        await dataSource.query('DELETE FROM municipio WHERE id = $1', [municipioId]);
      } catch {
        // El test de down/up pudo dejar las tablas recién recreadas y vacías.
      }
      await dataSource.destroy();
    }
  });

  it('crea las ocho tablas de Fase 1 con los nombres del DDL', async () => {
    expect(await tablasPublicas()).toEqual(expect.arrayContaining(TABLAS_F1));
  });

  it('crea destinos con clave INEGI y asigna destino a cada POI', async () => {
    const municipios = await dataSource.query<
      Array<{ clave: string; clave_inegi: string | null }>
    >(
      `
        SELECT clave, clave_inegi
        FROM municipio
        WHERE clave = ANY($1::text[])
        ORDER BY clave
      `,
      [[
        'aguascalientes',
        'calvillo',
        'real-de-asientos',
        'san-jose-de-gracia',
        'pabellon-de-hidalgo',
      ]],
    );

    // Solo aplica si los municipios de F1 ya están sembrados en la BD de test.
    if (municipios.length > 0) {
      expect(municipios).toEqual(
        expect.arrayContaining([
          { clave: 'aguascalientes', clave_inegi: '01001' },
          { clave: 'calvillo', clave_inegi: '01003' },
          { clave: 'real-de-asientos', clave_inegi: '01002' },
          { clave: 'san-jose-de-gracia', clave_inegi: '01008' },
          { clave: 'pabellon-de-hidalgo', clave_inegi: '01007' },
        ]),
      );
    }

    await insertarPoi(
      'POI con destino automático',
      'ST_SetSRID(ST_MakePoint(-102.7, 21.8), 4326)',
    );

    const filas = await dataSource.query<
      Array<{ destino_id: number; es_ejemplo: boolean; num_resenas: number }>
    >(
      `
        SELECT destino_id, es_ejemplo, num_resenas
        FROM poi
        WHERE municipio_id = $1
      `,
      [municipioId],
    );

    expect(filas.length).toBeGreaterThan(0);
    expect(filas.every((fila) => fila.destino_id !== null)).toBe(true);
    expect(filas.every((fila) => fila.es_ejemplo === false)).toBe(true);
    expect(filas.every((fila) => fila.num_resenas === 0)).toBe(true);

    const destinos = await dataSource.query<Array<{ total: number }>>(
      'SELECT count(*)::int AS total FROM destino WHERE municipio_id = $1',
      [municipioId],
    );
    expect(destinos[0]?.total).toBe(1);
  });

  it('crea los checks, índices y triggers con los nombres del DDL', async () => {
    const constraints = await dataSource.query<Array<{ conname: string }>>(
      "SELECT conname FROM pg_constraint WHERE connamespace = 'public'::regnamespace",
    );
    const indices = await dataSource.query<Array<{ indexname: string }>>(
      "SELECT indexname FROM pg_indexes WHERE schemaname = 'public'",
    );
    const triggers = await dataSource.query<Array<{ tgname: string }>>(
      "SELECT tgname FROM pg_trigger WHERE NOT tgisinternal",
    );

    expect(constraints.map((fila) => fila.conname)).toEqual(
      expect.arrayContaining(CHECKS_F1),
    );
    expect(indices.map((fila) => fila.indexname)).toEqual(expect.arrayContaining(INDICES_F1));
    expect(triggers.map((fila) => fila.tgname)).toEqual(
      expect.arrayContaining(TRIGGERS_F1),
    );
  });

  it('usa citext para el correo, arreglo de roles y geometry(Point,4326)', async () => {
    const columnas = await dataSource.query<
      Array<{ table_name: string; column_name: string; udt_name: string }>
    >(`
      SELECT table_name, column_name, udt_name
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name IN ('usuario', 'poi', 'municipio')
    `);

    const tipo = (tabla: string, columna: string): string | undefined =>
      columnas.find((fila) => fila.table_name === tabla && fila.column_name === columna)
        ?.udt_name;

    expect(tipo('usuario', 'correo')).toBe('citext');
    expect(tipo('usuario', 'roles')).toBe('_rol_usuario');
    expect(tipo('poi', 'ubicacion')).toBe('geometry');
    expect(tipo('municipio', 'centroide')).toBe('geometry');

    const geometrias = await dataSource.query<Array<{ f_table_name: string; type: string; srid: number }>>(`
      SELECT f_table_name, type, srid
      FROM geometry_columns
      WHERE f_table_schema = 'public'
        AND f_table_name IN ('poi', 'municipio')
    `);

    expect(geometrias).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ f_table_name: 'poi', type: 'POINT', srid: 4326 }),
        expect.objectContaining({ f_table_name: 'municipio', type: 'POINT', srid: 4326 }),
      ]),
    );
  });

  it('el correo es único sin importar mayúsculas (citext)', async () => {
    await dataSource.query(
      `
        INSERT INTO usuario (nombre, correo, hash_password, acepto_aviso_en)
        VALUES ($1, $2, $3, now())
      `,
      ['Correo minúsculas', CORREO_MINUSCULAS, 'hash-de-prueba'],
    );

    const error = await capturarError(() =>
      dataSource.query(
        `
          INSERT INTO usuario (nombre, correo, proveedor_auth, proveedor_id, acepto_aviso_en)
          VALUES ($1, $2, 'google', $3, now())
        `,
        ['Correo mayúsculas', CORREO_MAYUSCULAS, `google-${SUFIJO}-dup`],
      ),
    );

    expect(error.codigo).toBe('23505');
    expect(error.restriccion).toBe('uq_usuario_correo');
  });

  it('rechaza modo_activo que no esté en roles (ck_usuario_modo_en_roles)', async () => {
    const error = await capturarError(() =>
      dataSource.query(
        `
          INSERT INTO usuario (nombre, correo, proveedor_auth, proveedor_id, roles, modo_activo, acepto_aviso_en)
          VALUES ($1, $2, 'google', $3, ARRAY['explorador']::rol_usuario[], 'creador', now())
        `,
        ['Modo inválido', `modo-${SUFIJO}@trekko.mx`, `google-${SUFIJO}-modo`],
      ),
    );

    expect(error.codigo).toBe('23514');
    expect(error.restriccion).toBe('ck_usuario_modo_en_roles');
  });

  it('exige hash_password cuando el proveedor es local (ck_usuario_password)', async () => {
    const error = await capturarError(() =>
      dataSource.query(
        `
          INSERT INTO usuario (nombre, correo, acepto_aviso_en)
          VALUES ($1, $2, now())
        `,
        ['Sin contraseña', `sin-hash-${SUFIJO}@trekko.mx`],
      ),
    );

    expect(error.codigo).toBe('23514');
    expect(error.restriccion).toBe('ck_usuario_password');
  });

  it('permite un usuario social sin hash_password', async () => {
    const filas = await dataSource.query<Array<{ id: string }>>(
      `
        INSERT INTO usuario (nombre, correo, proveedor_auth, proveedor_id, acepto_aviso_en)
        VALUES ($1, $2, 'google', $3, now())
        RETURNING id
      `,
      ['Usuario social', `social-${SUFIJO}@trekko.mx`, `google-${SUFIJO}`],
    );

    expect(filas).toHaveLength(1);
    await dataSource.query('DELETE FROM usuario WHERE id = $1', [filas[0]?.id]);
  });

  it('admite una sola suscripción activa por negocio', async () => {
    await dataSource.query(
      `
        INSERT INTO suscripcion (negocio_id, plan, estado, vigencia_inicio, vigencia_fin)
        VALUES ($1, 'premium', 'activa', CURRENT_DATE, CURRENT_DATE + 30)
      `,
      [negocioId],
    );

    const error = await capturarError(() =>
      dataSource.query(
        `
          INSERT INTO suscripcion (negocio_id, plan, estado, vigencia_inicio, vigencia_fin)
          VALUES ($1, 'premium', 'activa', CURRENT_DATE, CURRENT_DATE + 30)
        `,
        [negocioId],
      ),
    );

    expect(error.codigo).toBe('23505');
    expect(error.restriccion).toBe('uq_suscripcion_activa_por_negocio');
  });

  it('permite varias suscripciones no activas del mismo negocio', async () => {
    const filas = await dataSource.query<Array<{ id: string }>>(
      `
        INSERT INTO suscripcion (negocio_id, plan, estado)
        VALUES ($1, 'gratuito', 'vencida'), ($1, 'gratuito', 'cancelada')
        RETURNING id
      `,
      [negocioId],
    );

    expect(filas).toHaveLength(2);
  });

  it('rechaza un POI con SRID distinto de 4326', async () => {
    const error = await capturarError(() =>
      insertarPoi(
        'POI con SRID inválido',
        'ST_SetSRID(ST_MakePoint(-102.7, 21.8), 3857)',
      ),
    );

    // El typmod `geometry(Point,4326)` rechaza el SRID antes de llegar a
    // `ck_poi_srid` (que se conserva por fidelidad al DDL; decisión DB02-03).
    expect(error.codigo).toBe('22023');
  });

  it('rechaza duración de visita no positiva (ck_poi_duracion)', async () => {
    const error = await capturarError(() =>
      dataSource.query(
        `
          INSERT INTO poi (nombre, categoria_id, municipio_id, ubicacion, duracion_visita_min)
          VALUES ($1, $2, $3, ST_SetSRID(ST_MakePoint(-102.7, 21.8), 4326), 0)
        `,
        ['POI sin duración', categoriaId, municipioId],
      ),
    );

    expect(error.codigo).toBe('23514');
    expect(error.restriccion).toBe('ck_poi_duracion');
  });

  it('el trigger de POI actualiza updated_at', async () => {
    const filas = await dataSource.query<Array<{ id: string }>>(
      `
        INSERT INTO poi (nombre, categoria_id, municipio_id, ubicacion)
        VALUES ($1, $2, $3, ST_SetSRID(ST_MakePoint(-102.705, 21.805), 4326))
        RETURNING id
      `,
      ['POI con trigger', categoriaId, municipioId],
    );

    await dataSource.query(
      "UPDATE poi SET updated_at = '2000-01-01T00:00:00Z' WHERE id = $1",
      [filas[0]?.id],
    );

    const actualizado = await dataSource.query<Array<{ actualizado: boolean }>>(
      `
        SELECT updated_at > now() - interval '5 minutes' AS actualizado
        FROM poi
        WHERE id = $1
      `,
      [filas[0]?.id],
    );

    expect(actualizado[0]?.actualizado).toBe(true);
  });

  it('usa idx_poi_ubicacion_geog en una consulta ST_DWithin con ≥ 1000 filas', async () => {
    const filasEsperadas = 1000;
    await dataSource.query(
      `
        INSERT INTO poi (nombre, categoria_id, municipio_id, ubicacion)
        SELECT
          'POI masivo ' || g,
          $1,
          $2,
          ST_SetSRID(
            ST_MakePoint(-102.9 + (g % 100) * 0.004, 21.7 + (g / 100) * 0.004),
            4326
          )
        FROM generate_series(1, $3) AS g
      `,
      [categoriaId, municipioId, filasEsperadas],
    );
    await dataSource.query('ANALYZE poi');

    const plan = await dataSource.query<Array<{ 'QUERY PLAN': string }>>(`
      EXPLAIN (FORMAT TEXT)
      SELECT id
      FROM poi
      WHERE ST_DWithin(
        ubicacion::geography,
        ST_SetSRID(ST_MakePoint(-102.7, 21.8), 4326)::geography,
        250
      )
    `);

    expect(plan.map((linea) => linea['QUERY PLAN']).join('\n')).toContain(
      'idx_poi_ubicacion_geog',
    );
  });

describe('OLA-2-B2 — ficha y lugar (migración FichaYLugar)', () => {
  let poiId = '';
  let rutaId = '';
  let itinerarioId = '';

  beforeAll(async () => {
    const pois = await dataSource.query<Array<{ id: string }>>(
      `
        INSERT INTO poi (
          nombre, descripcion, categoria_id, municipio_id, ubicacion,
          costo_promedio, duracion_visita_min, telefono, whatsapp, sitio_web,
          contacto, calificacion_promedio, num_resenas, puntuacion_visible,
          es_ejemplo, activo
        )
        VALUES (
          $1, $2, $3, $4,
          ST_SetSRID(ST_MakePoint(-102.701, 21.801), 4326),
          125.50, 45, '+524491112233', '+524494445566', 'https://ejemplo.mx/b2',
          '{"instagram":"@trekko_b2"}'::jsonb, 4.25, 3, 4.10, true, true
        )
        RETURNING id
      `,
      [
        `[OLA2B2-${SUFIJO}] POI principal`,
        'POI de prueba de ficha y lugar.',
        categoriaId,
        municipioId,
      ],
    );
    poiId = pois[0]?.id ?? '';

    await dataSource.query(
      `INSERT INTO media (poi_id, url, orden, es_portada)
       VALUES ($1, 'https://ejemplo.mx/b2-portada.jpg', 0, true)`,
      [poiId],
    );

    const rutas = await dataSource.query<Array<{ id: string }>>(
      `
        INSERT INTO ruta (
          autor_id, tipo, estado, titulo, municipio_id, costo_estimado,
          duracion_min, publicada_en
        )
        VALUES ($1, 'comunitaria', 'publicada', $2, $3, 100, 60, now())
        RETURNING id
      `,
      [usuarioId, `[OLA2B2-${SUFIJO}] Ruta`, municipioId],
    );
    rutaId = rutas[0]?.id ?? '';
    await dataSource.query(
      `INSERT INTO ruta_poi (ruta_id, poi_id, orden, duracion_visita_min)
       VALUES ($1, $2, 1, 30)`,
      [rutaId, poiId],
    );

    const itinerarios = await dataSource.query<Array<{ id: string }>>(
      `
        INSERT INTO itinerario (
          usuario_id, titulo, municipio_id, fecha_viaje, presupuesto_mxn,
          duracion_solicitada_min, parametros, costo_total, duracion_total_min,
          desglose
        )
        VALUES ($1, $2, $3, '2026-12-10', 500, 240, '{}'::jsonb, 400, 200, '{}'::jsonb)
        RETURNING id
      `,
      [usuarioId, `[OLA2B2-${SUFIJO}] Itinerario`, municipioId],
    );
    itinerarioId = itinerarios[0]?.id ?? '';
    await dataSource.query(
      `
        INSERT INTO itinerario_parada (
          itinerario_id, dia, orden, poi_id, hora_llegada, duracion_visita_min, costo
        )
        VALUES ($1, 1, 1, $2, '09:00', 45, 0)
      `,
      [itinerarioId, poiId],
    );
  });

  it('asigna a cada POI su ficha con el mismo UUID y tipo lugar', async () => {
    const sinFicha = await dataSource.query<Array<{ total: number }>>(
      `
        SELECT count(*)::int AS total
        FROM poi p
        LEFT JOIN ficha f ON f.id = p.id
        WHERE f.id IS NULL
          OR f.tipo <> 'lugar'
          OR p.ficha_id <> p.id
      `,
    );
    expect(sinFicha[0]?.total).toBe(0);

    const fichas = await dataSource.query<
      Array<Record<string, unknown>>
    >(
      `
        SELECT
          id, tipo, nombre, descripcion, categoria_id, destino_id,
          precio_min::text AS precio_min,
          precio_max::text AS precio_max,
          costo_estimado::text AS costo_estimado,
          duracion_visita_min, telefono, whatsapp, sitio_web, instagram,
          calificacion::text AS calificacion,
          calificacion_ponderada::text AS calificacion_ponderada,
          num_resenas, estado, es_ejemplo, eliminado_en
        FROM ficha
        WHERE id = $1::uuid
      `,
      [poiId],
    );

    expect(fichas).toHaveLength(1);
    expect(fichas[0]).toMatchObject({
      id: poiId,
      tipo: 'lugar',
      nombre: `[OLA2B2-${SUFIJO}] POI principal`,
      descripcion: 'POI de prueba de ficha y lugar.',
      categoria_id: categoriaId,
      precio_min: '125.50',
      precio_max: '125.50',
      costo_estimado: '125.50',
      duracion_visita_min: 45,
      telefono: '+524491112233',
      whatsapp: '+524494445566',
      sitio_web: 'https://ejemplo.mx/b2',
      instagram: '@trekko_b2',
      calificacion: '4.25',
      calificacion_ponderada: '4.10',
      num_resenas: 3,
      estado: 'publicado',
      es_ejemplo: true,
      eliminado_en: null,
    });
  });

  it('liga media, ruta_poi e itinerario_parada a ficha sin romper escrituras actuales', async () => {
    const llaves = await dataSource.query<Array<{ conname: string }>>(
      `
        SELECT conname
        FROM pg_constraint
        WHERE conname = ANY($1::text[])
      `,
      [
        [
          'fk_poi_ficha',
          'fk_media_ficha',
          'fk_ruta_poi_ficha',
          'fk_itinerario_parada_ficha',
        ],
      ],
    );
    expect(llaves).toHaveLength(4);

    // Las filas creadas después de la migración no reciben `ficha_id` todavía:
    // el backfill solo cubre lo existente y los repositorios se adaptan en B5.
    const columnas = await dataSource.query<
      Array<{ table_name: string; is_nullable: string }>
    >(
      `
        SELECT table_name, is_nullable
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND column_name = 'ficha_id'
          AND table_name IN ('media', 'ruta_poi', 'itinerario_parada')
        ORDER BY table_name
      `,
    );
    expect(columnas).toEqual([
      { table_name: 'itinerario_parada', is_nullable: 'YES' },
      { table_name: 'media', is_nullable: 'YES' },
      { table_name: 'ruta_poi', is_nullable: 'YES' },
    ]);

    const nuevas = await dataSource.query<
      Array<{ media: string | null; ruta: string | null; parada: string | null }>
    >(
      `
        SELECT
          (SELECT ficha_id FROM media WHERE poi_id = $1::uuid) AS media,
          (SELECT ficha_id FROM ruta_poi WHERE poi_id = $1::uuid) AS ruta,
          (SELECT ficha_id FROM itinerario_parada WHERE poi_id = $1::uuid) AS parada
      `,
      [poiId],
    );
    expect(nuevas[0]).toEqual({ media: null, ruta: null, parada: null });
  });

  it('v_poi_api devuelve la forma antigua y es de solo lectura', async () => {
    const filas = await dataSource.query<Array<Record<string, unknown>>>(
      `
        SELECT
          id, nombre, descripcion, categoria_id, municipio_id, activo,
          es_ejemplo, telefono, destino_id, costo_promedio::text AS costo_promedio
        FROM v_poi_api
        WHERE id = $1::uuid
      `,
      [poiId],
    );

    expect(filas).toHaveLength(1);
    expect(filas[0]).toMatchObject({
      id: poiId,
      nombre: `[OLA2B2-${SUFIJO}] POI principal`,
      categoria_id: categoriaId,
      municipio_id: municipioId,
      activo: true,
      es_ejemplo: true,
      telefono: '+524491112233',
      costo_promedio: '125.50',
    });
    expect(filas[0]?.destino_id).toBeGreaterThan(0);

    const vistas = await dataSource.query<Array<{ is_updatable: string }>>(
      `
        SELECT is_updatable
        FROM information_schema.views
        WHERE table_schema = 'public' AND table_name = 'v_poi_api'
      `,
    );
    expect(vistas).toEqual([{ is_updatable: 'NO' }]);

    const error = await capturarError(() =>
      dataSource.query(
        "UPDATE v_poi_api SET nombre = 'no permitido' WHERE id = $1::uuid",
        [poiId],
      ),
    );
    expect(error.codigo).toBe('55000');
  });

  it('un INSERT/UPDATE/DELETE legacy mantiene la ficha sincronizada', async () => {
    const creados = await dataSource.query<Array<{ id: string }>>(
      `
        INSERT INTO poi (nombre, categoria_id, municipio_id, ubicacion)
        VALUES ($1, $2, $3, ST_SetSRID(ST_MakePoint(-102.702, 21.802), 4326))
        RETURNING id
      `,
      [`[OLA2B2-${SUFIJO}] POI trigger`, categoriaId, municipioId],
    );
    const triggerId = creados[0]?.id ?? '';

    const alta = await dataSource.query<
      Array<{ id: string; tipo: string; nombre: string; estado: string }>
    >('SELECT id, tipo, nombre, estado FROM ficha WHERE id = $1::uuid', [
      triggerId,
    ]);
    expect(alta).toEqual([
      {
        id: triggerId,
        tipo: 'lugar',
        nombre: `[OLA2B2-${SUFIJO}] POI trigger`,
        estado: 'publicado',
      },
    ]);

    await dataSource.query(
      `UPDATE poi SET nombre = $2, activo = false WHERE id = $1::uuid`,
      [triggerId, `[OLA2B2-${SUFIJO}] POI oculto`],
    );
    const oculto = await dataSource.query<
      Array<{ nombre: string; estado: string; eliminado: boolean }>
    >(
      `
        SELECT nombre, estado, eliminado_en IS NOT NULL AS eliminado
        FROM ficha
        WHERE id = $1::uuid
      `,
      [triggerId],
    );
    expect(oculto).toEqual([
      {
        nombre: `[OLA2B2-${SUFIJO}] POI oculto`,
        estado: 'oculto',
        eliminado: true,
      },
    ]);

    await dataSource.query('UPDATE poi SET activo = true WHERE id = $1::uuid', [
      triggerId,
    ]);
    const visible = await dataSource.query<
      Array<{ estado: string; eliminado: boolean }>
    >(
      `
        SELECT estado, eliminado_en IS NOT NULL AS eliminado
        FROM ficha
        WHERE id = $1::uuid
      `,
      [triggerId],
    );
    expect(visible).toEqual([{ estado: 'publicado', eliminado: false }]);

    await dataSource.query('DELETE FROM poi WHERE id = $1::uuid', [triggerId]);
    const restantes = await dataSource.query<Array<{ total: number }>>(
      'SELECT count(*)::int AS total FROM ficha WHERE id = $1::uuid',
      [triggerId],
    );
    expect(restantes[0]?.total).toBe(0);
  });

  it('down y up de la migración son reversibles y reproducen el backfill', async () => {
    const migracion = new FichaYLugar1796880177477();
    // OLA-2-B3: `servicio`/`actividad`/`tarifa` y el trigger de ciclos dependen
    // de `ficha` y `poi.lugar_padre_id`; se revierte B3 primero para probar el
    // `down` de B2 de forma aislada.
    const migracionB3 = new ServiciosActividadesTarifas1796881300000();
    // OLA-2-B4: check-in, reseñas, favoritos, aportes y duración observada
    // dependen de `ficha`; se revierte B4 antes de B2 y se reaplica al final.
    const migracionB4 = new ReputacionYAportes1796882000000();
    // OLA-3-B2: `traslado` referencia `poi(ficha_id)`, que el `down` de B2
    // retira; se revierte antes y se reaplica al final (MODIFICACIONES.md).
    const migracionOla3 = new TrasladosYGenerador1796883000000();
    const queryRunner = dataSource.createQueryRunner();
    await queryRunner.connect();

    try {
      await migracionOla3.down(queryRunner);
      await migracionB4.down(queryRunner);
      await migracionB3.down(queryRunner);
      await migracion.down(queryRunner);

      const objetos = await dataSource.query<
        Array<{ ficha: string | null; vista: string | null }>
      >(`
        SELECT
          to_regclass('public.ficha')::text AS ficha,
          to_regclass('public.v_poi_api')::text AS vista
      `);
      expect(objetos[0]).toEqual({ ficha: null, vista: null });

      const columnas = await dataSource.query<
        Array<{ table_name: string; column_name: string }>
      >(
        `
          SELECT table_name, column_name
          FROM information_schema.columns
          WHERE table_schema = 'public'
            AND (
              (table_name = 'poi' AND column_name IN (
                'ficha_id', 'lugar_padre_id', 'calle', 'num_exterior',
                'num_interior', 'colonia', 'zona', 'localidad',
                'codigo_postal', 'referencias', 'horario_confirmado',
                'horario_nota'
              ))
              OR (table_name = 'ruta_poi' AND column_name = 'ficha_id')
              OR (table_name = 'itinerario_parada' AND column_name = 'ficha_id')
            )
        `,
      );
      expect(columnas).toEqual([]);

      // `poi` no pierde datos: la fila y la media siguen ahí.
      const poiTrasDown = await dataSource.query<Array<{ nombre: string }>>(
        'SELECT nombre FROM poi WHERE id = $1::uuid',
        [poiId],
      );
      expect(poiTrasDown[0]?.nombre).toBe(`[OLA2B2-${SUFIJO}] POI principal`);
      const mediaTrasDown = await dataSource.query<Array<{ total: number }>>(
        'SELECT count(*)::int AS total FROM media WHERE poi_id = $1::uuid',
        [poiId],
      );
      expect(mediaTrasDown[0]?.total).toBe(1);

      // `media.ficha_id`, su CHECK y su índice son de Ola 1: el down solo quita
      // la FK y deshace el backfill, sin eliminar la columna.
      const columnaMedia = await dataSource.query<Array<{ column_name: string }>>(
        `
          SELECT column_name
          FROM information_schema.columns
          WHERE table_schema = 'public'
            AND table_name = 'media'
            AND column_name = 'ficha_id'
        `,
      );
      expect(columnaMedia).toHaveLength(1);

      const mediaFichaTrasDown = await dataSource.query<
        Array<{ ficha_id: string | null }>
      >('SELECT ficha_id FROM media WHERE poi_id = $1::uuid', [poiId]);
      expect(mediaFichaTrasDown).toEqual([{ ficha_id: null }]);

      const indicesMedia = await dataSource.query<Array<{ indexname: string }>>(
        `
          SELECT indexname
          FROM pg_indexes
          WHERE schemaname = 'public' AND indexname = 'idx_media_ficha'
        `,
      );
      expect(indicesMedia).toHaveLength(1);

      await migracion.up(queryRunner);
      await migracionB3.up(queryRunner);
      await migracionB4.up(queryRunner);
      await migracionOla3.up(queryRunner);

      const fichaRestaurada = await dataSource.query<
        Array<{ id: string; tipo: string; estado: string }>
      >('SELECT id, tipo, estado FROM ficha WHERE id = $1::uuid', [poiId]);
      expect(fichaRestaurada).toEqual([
        { id: poiId, tipo: 'lugar', estado: 'publicado' },
      ]);

      const referencias = await dataSource.query<
        Array<{ media: string | null; ruta: string | null; parada: string | null }>
      >(
        `
          SELECT
            (SELECT ficha_id FROM media WHERE poi_id = $1::uuid) AS media,
            (SELECT ficha_id FROM ruta_poi WHERE poi_id = $1::uuid) AS ruta,
            (SELECT ficha_id FROM itinerario_parada WHERE poi_id = $1::uuid) AS parada
        `,
        [poiId],
      );
      expect(referencias[0]).toEqual({
        media: poiId,
        ruta: poiId,
        parada: poiId,
      });

      const vistaRestaurada = await dataSource.query<Array<{ total: number }>>(
        'SELECT count(*)::int AS total FROM v_poi_api WHERE id = $1::uuid',
        [poiId],
      );
      expect(vistaRestaurada[0]?.total).toBe(1);

      const triggers = await dataSource.query<Array<{ tgname: string }>>(
        `
          SELECT tgname
          FROM pg_trigger
          WHERE NOT tgisinternal AND tgname LIKE 'trg_poi_ficha%'
          ORDER BY tgname
        `,
      );
      expect(triggers.map((fila) => fila.tgname)).toEqual([
        'trg_poi_ficha_delete',
        'trg_poi_ficha_upsert',
      ]);
    } finally {
      await queryRunner.release();
    }
  });
});

  it('up → down → up de DB-02 es limpio y conserva el esquema de DB-01', async () => {
    // Revierte DB-02 y cualquier migración aplicada después (DB-04…): la prueba
    // no debe depender de cuál fue la última. El tope evita un bucle si un
    // `down` dejara de eliminar sus tablas.
    // Holgura sobre el número de migraciones posteriores a DB-01 (hoy 11).
    for (let intento = 0; intento < 25; intento += 1) {
      const tablas = await tablasPublicas();
      if (!tablas.includes('poi')) {
        break;
      }
      await dataSource.undoLastMigration();
    }

    const trasDown = await tablasPublicas();
    for (const tabla of TABLAS_F1) {
      expect(trasDown).not.toContain(tabla);
    }
    const enums = await dataSource.query<Array<{ typname: string }>>(
      "SELECT typname FROM pg_type WHERE typtype = 'e'",
    );
    expect(enums.map((fila) => fila.typname)).toContain('rol_usuario');

    await dataSource.runMigrations();

    expect(await tablasPublicas()).toEqual(expect.arrayContaining(TABLAS_F1));
  });
});
