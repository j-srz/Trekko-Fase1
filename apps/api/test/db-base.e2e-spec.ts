import { dataSource } from '../src/database/data-source';

const EXTENSIONES_BASE = ['postgis', 'pgcrypto', 'citext', 'pg_trgm'];

const ENUMS_FASE_1 = [
  'rol_usuario',
  'estado_cuenta',
  'tipo_ruta',
  'estado_ruta',
  'plan_suscripcion',
  'estado_suscripcion',
];

async function extensionesInstaladas(): Promise<string[]> {
  const filas = await dataSource.query<Array<{ extname: string }>>(
    'SELECT extname FROM pg_extension ORDER BY extname',
  );
  return filas.map((fila) => fila.extname);
}

async function enumsCreados(): Promise<string[]> {
  const filas = await dataSource.query<Array<{ typname: string }>>(
    "SELECT typname FROM pg_type WHERE typtype = 'e'",
  );
  return filas.map((fila) => fila.typname);
}

async function funcionSetUpdatedAtExiste(): Promise<boolean> {
  const filas = await dataSource.query<Array<{ existe: boolean }>>(
    "SELECT to_regprocedure('set_updated_at()') IS NOT NULL AS existe",
  );
  return filas[0]?.existe === true;
}

describe('DB-01 — entorno, extensiones, enums y utilidades', () => {
  beforeAll(async () => {
    await dataSource.initialize();
    await dataSource.runMigrations();
  });

  afterAll(async () => {
    if (dataSource.isInitialized) {
      await dataSource.destroy();
    }
  });

  it('responde PostGIS_Version()', async () => {
    const filas = await dataSource.query<Array<{ version: string }>>(
      'SELECT PostGIS_Version() AS version',
    );

    expect(filas).toHaveLength(1);
    expect(filas[0]?.version).toMatch(/^3\.\d+/);
  });

  it('tiene instaladas las cuatro extensiones base', async () => {
    const instaladas = await extensionesInstaladas();

    expect(instaladas).toEqual(expect.arrayContaining(EXTENSIONES_BASE));
  });

  it('ST_DWithin funciona con geography y distancias en metros', async () => {
    const filas = await dataSource.query<
      Array<{ dentro: boolean; fuera: boolean; distancia: string }>
    >(`
      WITH puntos AS (
        SELECT
          ST_SetSRID(ST_MakePoint(-102.7000, 21.8000), 4326)::geography AS origen,
          ST_SetSRID(ST_MakePoint(-102.7010, 21.8000), 4326)::geography AS destino
      )
      SELECT
        ST_DWithin(origen, destino, 200) AS dentro,
        ST_DWithin(origen, destino, 50) AS fuera,
        ST_Distance(origen, destino) AS distancia
      FROM puntos;
    `);

    expect(filas[0]?.dentro).toBe(true);
    expect(filas[0]?.fuera).toBe(false);
    // ~103 m a esta latitud: confirma que la unidad es el metro.
    expect(Number(filas[0]?.distancia)).toBeGreaterThan(50);
    expect(Number(filas[0]?.distancia)).toBeLessThan(200);
  });

  it('existen los seis enums de Fase 1', async () => {
    const enums = await enumsCreados();

    expect(enums).toEqual(expect.arrayContaining(ENUMS_FASE_1));
  });

  it('set_updated_at() sobrescribe updated_at en un UPDATE', async () => {
    const runner = dataSource.createQueryRunner();
    await runner.connect();

    try {
      await runner.query(`
        CREATE TEMP TABLE tmp_updated_at (
          id integer PRIMARY KEY,
          updated_at timestamptz NOT NULL DEFAULT now()
        )
      `);
      await runner.query(`
        CREATE TRIGGER trg_tmp_updated
        BEFORE UPDATE ON tmp_updated_at
        FOR EACH ROW EXECUTE FUNCTION set_updated_at()
      `);
      await runner.query('INSERT INTO tmp_updated_at (id) VALUES (1)');
      await runner.query(
        "UPDATE tmp_updated_at SET updated_at = '2000-01-01T00:00:00Z' WHERE id = 1",
      );

      const filas = (await runner.query(`
        SELECT updated_at > now() - interval '5 minutes' AS actualizado
        FROM tmp_updated_at
        WHERE id = 1
      `)) as Array<{ actualizado: boolean }>;

      expect(filas[0]?.actualizado).toBe(true);
    } finally {
      // La tabla temporal depende de set_updated_at(); se elimina antes de
      // que el test de `down` intente borrar la función.
      await runner.query('DROP TABLE IF EXISTS tmp_updated_at');
      await runner.release();
    }
  });

  it('no existen tablas de negocio todavía', async () => {
    const filas = await dataSource.query<Array<{ relname: string }>>(`
      SELECT c.relname
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      LEFT JOIN pg_depend d
        ON d.objid = c.oid
       AND d.classid = 'pg_class'::regclass
       AND d.deptype = 'e'
      WHERE n.nspname = 'public'
        AND c.relkind IN ('r', 'p')
        AND d.objid IS NULL
        AND c.relname <> 'migrations'
      ORDER BY c.relname
    `);

    expect(filas).toEqual([]);
  });

  it('up → down → up es simétrico y conserva PostGIS', async () => {
    expect(await enumsCreados()).toEqual(expect.arrayContaining(ENUMS_FASE_1));
    expect(await funcionSetUpdatedAtExiste()).toBe(true);

    await dataSource.undoLastMigration();

    const enumsTrasDown = await enumsCreados();
    for (const enumFase1 of ENUMS_FASE_1) {
      expect(enumsTrasDown).not.toContain(enumFase1);
    }
    expect(await funcionSetUpdatedAtExiste()).toBe(false);

    const extensionesTrasDown = await extensionesInstaladas();
    expect(extensionesTrasDown).toContain('postgis');
    expect(extensionesTrasDown).not.toContain('pgcrypto');
    expect(extensionesTrasDown).not.toContain('citext');
    expect(extensionesTrasDown).not.toContain('pg_trgm');

    await dataSource.runMigrations();

    expect(await enumsCreados()).toEqual(expect.arrayContaining(ENUMS_FASE_1));
    expect(await funcionSetUpdatedAtExiste()).toBe(true);
    expect(await extensionesInstaladas()).toEqual(
      expect.arrayContaining(EXTENSIONES_BASE),
    );
  });
});
