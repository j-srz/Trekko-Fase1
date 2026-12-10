import { dataSource } from '../src/database/data-source';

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

  it('up → down → up de DB-02 es limpio y conserva el esquema de DB-01', async () => {
    // Revierte DB-02 y cualquier migración aplicada después (DB-04…): la prueba
    // no debe depender de cuál fue la última. El tope evita un bucle si un
    // `down` dejara de eliminar sus tablas.
    for (let intento = 0; intento < 10; intento += 1) {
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
