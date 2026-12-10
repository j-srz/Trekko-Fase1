import type { INestApplication } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Rol } from '@trekko/contracts';
import { DataSource } from 'typeorm';
import { RutasService } from '../src/modules/rutas';
import { crearAppPruebas } from './crear-app';

/**
 * OLA-2-B4 — check-in, reseñas, aportes, favoritos, duración observada y
 * autoría de rutas.
 *
 * Datos efímeros con prefijo `[E2E-REP-<runId>]` y limpieza en `afterAll`.
 * No usa ni modifica el piloto de `trekko_dev`: la suite corre contra
 * `trekko_test`.
 */

const PUNTO = 'ST_SetSRID(ST_MakePoint(-102.3, 21.88), 4326)';

interface ErrorBd {
  codigo: string;
  restriccion: string;
}

describe('OLA-2-B4 — reputación, aportes y autoría de rutas', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let rutas: RutasService;

  const runId = String(Date.now());
  const prefijo = `[E2E-REP-${runId}]`;
  const correo = `reputacion-e2e-${runId}@trekko.test`;

  let municipioId = 0;
  let categoriaId = 0;
  let usuarioId = '';
  const fichas: string[] = [];

  async function capturarError(
    consulta: () => Promise<unknown>,
  ): Promise<ErrorBd> {
    try {
      await consulta();
    } catch (error) {
      const driverError = (
        error as { driverError?: { code?: string; constraint?: string } }
      ).driverError;
      return {
        codigo: driverError?.code ?? '',
        restriccion: driverError?.constraint ?? '',
      };
    }
    throw new Error('Se esperaba un error de la base de datos y la consulta pasó');
  }

  async function crearFicha(etiqueta: string): Promise<string> {
    const filas = await dataSource.query<Array<{ id: string }>>(
      `
        INSERT INTO ficha (nombre, es_ejemplo)
        VALUES ($1, true)
        RETURNING id
      `,
      [`${prefijo} ${etiqueta}`],
    );
    const id = filas[0]?.id ?? '';
    fichas.push(id);
    return id;
  }

  /**
   * Crea `calificaciones.length` check-ins (uno por reseña) y una reseña
   * verificada por check-in. Es la forma honesta de probar la fórmula: una
   * reseña verificada siempre tiene visita.
   */
  async function crearResenasVerificadas(
    fichaId: string,
    calificaciones: number[],
  ): Promise<void> {
    await dataSource.query(
      `
        WITH nuevos AS (
          INSERT INTO check_in (usuario_id, ficha_id, metodo, op_id)
          SELECT $1::uuid, $2::uuid, 'gps', gen_random_uuid()
          FROM generate_series(1, $3)
          RETURNING id
        ), numerados AS (
          SELECT id, row_number() OVER (ORDER BY id) AS rn FROM nuevos
        )
        INSERT INTO resena (
          usuario_id, ficha_id, check_in_id, calificacion, origen
        )
        SELECT $1::uuid, $2::uuid, id, ($4::smallint[])[rn], 'verificada'
        FROM numerados
      `,
      [usuarioId, fichaId, calificaciones.length, calificaciones],
    );
  }

  beforeAll(async () => {
    app = await crearAppPruebas();
    dataSource = app.get(DataSource);
    rutas = app.get(RutasService);

    const municipios = await dataSource.query<Array<{ id: number }>>(
      `
        INSERT INTO municipio (clave, nombre, centroide)
        VALUES ($1, $2, ${PUNTO})
        RETURNING id
      `,
      [`e2e-rep-mun-${runId}`, `${prefijo} Municipio`],
    );
    municipioId = municipios[0]?.id ?? 0;

    const categorias = await dataSource.query<Array<{ id: number }>>(
      `
        INSERT INTO categoria (slug, nombre, tipo_gasto)
        VALUES ($1, $2, 'actividad')
        RETURNING id
      `,
      [`e2e-rep-cat-${runId}`, `${prefijo} Categoría`],
    );
    categoriaId = categorias[0]?.id ?? 0;

    const usuarios = await dataSource.query<Array<{ id: string }>>(
      `
        INSERT INTO usuario (nombre, correo, hash_password, acepto_aviso_en)
        VALUES ($1, $2, 'hash-de-prueba', now())
        RETURNING id
      `,
      [`${prefijo} Usuario`, correo],
    );
    usuarioId = usuarios[0]?.id ?? '';
  });

  afterAll(async () => {
    try {
      await dataSource.query('DELETE FROM ruta WHERE autor_id = $1', [usuarioId]);
      if (fichas.length > 0) {
        await dataSource.query('DELETE FROM ficha WHERE id = ANY($1::uuid[])', [
          fichas,
        ]);
      }
      await dataSource.query('DELETE FROM poi WHERE municipio_id = $1', [
        municipioId,
      ]);
      await dataSource.query('DELETE FROM destino WHERE municipio_id = $1', [
        municipioId,
      ]);
      await dataSource.query('DELETE FROM usuario WHERE id = $1', [usuarioId]);
      await dataSource.query('DELETE FROM categoria WHERE id = $1', [
        categoriaId,
      ]);
      await dataSource.query('DELETE FROM municipio WHERE id = $1', [
        municipioId,
      ]);
    } catch {
      // La limpieza no debe ocultar el resultado de las pruebas.
    }
    if (app) {
      await app.close();
    }
  });

  describe('origen de la reseña', () => {
    it('una reseña verificada sin check-in falla (ck_resena_origen_checkin)', async () => {
      const fichaId = await crearFicha('resena-sin-checkin');

      const error = await capturarError(() =>
        dataSource.query(
          `
            INSERT INTO resena (
              usuario_id, ficha_id, calificacion, origen
            )
            VALUES ($1::uuid, $2::uuid, 4, 'verificada')
          `,
          [usuarioId, fichaId],
        ),
      );

      expect(error.codigo).toBe('23514');
      expect(error.restriccion).toBe('ck_resena_origen_checkin');
    });

    it('una reseña semilla se guarda sin check-in y no entra en el promedio', async () => {
      const fichaId = await crearFicha('resena-semilla');

      const semilla = await dataSource.query<Array<{ id: string }>>(
        `
          INSERT INTO resena (usuario_id, ficha_id, calificacion, origen)
          VALUES ($1::uuid, $2::uuid, 1, 'semilla')
          RETURNING id
        `,
        [usuarioId, fichaId],
      );
      expect(semilla).toHaveLength(1);

      await dataSource.query(
        'SELECT recalcular_calificacion($1::uuid, 4.0)',
        [fichaId],
      );
      const ficha = await dataSource.query<
        Array<{
          calificacion: string | null;
          calificacion_ponderada: string;
          num_resenas: number;
        }>
      >(
        `
          SELECT
            calificacion::text AS calificacion,
            calificacion_ponderada::text AS calificacion_ponderada,
            num_resenas
          FROM ficha WHERE id = $1::uuid
        `,
        [fichaId],
      );
      expect(ficha[0]).toEqual({
        calificacion: null,
        calificacion_ponderada: '4.00',
        num_resenas: 0,
      });
    });

    it('rechaza un origen fuera del catálogo (ck_resena_origen)', async () => {
      const fichaId = await crearFicha('resena-origen-invalido');
      const error = await capturarError(() =>
        dataSource.query(
          `
            INSERT INTO resena (usuario_id, ficha_id, calificacion, origen)
            VALUES ($1::uuid, $2::uuid, 4, 'inventada')
          `,
          [usuarioId, fichaId],
        ),
      );

      expect(error.codigo).toBe('23514');
      expect(error.restriccion).toBe('ck_resena_origen');
    });
  });

  describe('idempotencia del check-in', () => {
    it('un op_id repetido falla y un reenvío con ON CONFLICT no duplica', async () => {
      const fichaId = await crearFicha('checkin-idempotente');
      const opId = randomUUID();
      const insertar = `
        INSERT INTO check_in (usuario_id, ficha_id, metodo, op_id)
        VALUES ($1::uuid, $2::uuid, 'gps', $3::uuid)
      `;

      await dataSource.query(insertar, [usuarioId, fichaId, opId]);

      const error = await capturarError(() =>
        dataSource.query(insertar, [usuarioId, fichaId, opId]),
      );
      expect(error.codigo).toBe('23505');
      expect(error.restriccion).toBe('uq_check_in_op');

      // El reenvío de `/sync` usa la misma clave: no crea otra fila.
      for (let intento = 0; intento < 2; intento += 1) {
        await dataSource.query(
          `
            INSERT INTO check_in (usuario_id, ficha_id, metodo, op_id)
            VALUES ($1::uuid, $2::uuid, 'gps', $3::uuid)
            ON CONFLICT (op_id) DO NOTHING
          `,
          [usuarioId, fichaId, opId],
        );
      }

      const conteo = await dataSource.query<Array<{ total: number }>>(
        'SELECT count(*)::int AS total FROM check_in WHERE op_id = $1::uuid',
        [opId],
      );
      expect(conteo[0]?.total).toBe(1);
    });
  });

  describe('recalcular_calificacion (Tabla 43 de BACK-08)', () => {
    it('reproduce 4.17, 4.40 y 3.54 con C = 4.0 y m = 10', async () => {
      const fichaA = await crearFicha('formula-A');
      const fichaB = await crearFicha('formula-B');
      const fichaC = await crearFicha('formula-C');

      // A: R = 5.0, v = 2, más una reseña oculta que no debe contar.
      await crearResenasVerificadas(fichaA, [5, 5, 1]);
      await dataSource.query(
        'UPDATE resena SET oculta = true WHERE ficha_id = $1::uuid AND calificacion = 1',
        [fichaA],
      );
      // B: R = 4.5, v = 40 (20 de 5 y 20 de 4).
      await crearResenasVerificadas(fichaB, [
        ...Array<number>(20).fill(5),
        ...Array<number>(20).fill(4),
      ]);
      // C: R = 2.0, v = 3.
      await crearResenasVerificadas(fichaC, [2, 2, 2]);

      // La semilla no cuenta para R ni para v.
      await dataSource.query(
        `
          INSERT INTO resena (usuario_id, ficha_id, calificacion, origen)
          VALUES ($1::uuid, $2::uuid, 1, 'semilla')
        `,
        [usuarioId, fichaA],
      );

      for (const fichaId of [fichaA, fichaB, fichaC]) {
        await dataSource.query(
          'SELECT recalcular_calificacion($1::uuid, 4.0)',
          [fichaId],
        );
      }

      const resultados = await dataSource.query<
        Array<{
          nombre: string;
          calificacion: string;
          calificacion_ponderada: string;
          num_resenas: number;
        }>
      >(
        `
          SELECT
            nombre,
            calificacion::text AS calificacion,
            calificacion_ponderada::text AS calificacion_ponderada,
            num_resenas
          FROM ficha
          WHERE id = ANY($1::uuid[])
          ORDER BY nombre
        `,
        [[fichaA, fichaB, fichaC]],
      );

      expect(resultados).toEqual([
        expect.objectContaining({
          nombre: `${prefijo} formula-A`,
          calificacion: '5.00',
          calificacion_ponderada: '4.17',
          num_resenas: 2,
        }),
        expect.objectContaining({
          nombre: `${prefijo} formula-B`,
          calificacion: '4.50',
          calificacion_ponderada: '4.40',
          num_resenas: 40,
        }),
        expect.objectContaining({
          nombre: `${prefijo} formula-C`,
          calificacion: '2.00',
          calificacion_ponderada: '3.54',
          num_resenas: 3,
        }),
      ]);
    });
  });

  describe('favoritos', () => {
    it('no permite duplicados por (usuario_id, ficha_id)', async () => {
      const fichaId = await crearFicha('favorito');

      await dataSource.query(
        'INSERT INTO favorito (usuario_id, ficha_id) VALUES ($1::uuid, $2::uuid)',
        [usuarioId, fichaId],
      );
      const error = await capturarError(() =>
        dataSource.query(
          'INSERT INTO favorito (usuario_id, ficha_id) VALUES ($1::uuid, $2::uuid)',
          [usuarioId, fichaId],
        ),
      );

      expect(error.codigo).toBe('23505');
      expect(error.restriccion).toBe('pk_favorito');
    });
  });

  describe('duración observada', () => {
    it('cambia con los aportes aprobados y con los check-ins', async () => {
      const fichaId = await crearFicha('duracion');

      const insertarAporte = async (duracionMin: number): Promise<string> => {
        const filas = await dataSource.query<Array<{ id: string }>>(
          `
            INSERT INTO aporte (
              ficha_id, usuario_id, tipo, duracion_min, estado
            )
            VALUES ($1::uuid, $2::uuid, 'duracion', $3::smallint, 'aprobado')
            RETURNING id
          `,
          [fichaId, usuarioId, duracionMin],
        );
        return filas[0]?.id ?? '';
      };

      const aporte30 = await insertarAporte(30);
      await insertarAporte(60);
      await insertarAporte(90);

      const leerAporte = async (): Promise<{
        p50_min: number;
        p90_min: number;
        n: number;
      } | null> => {
        const filas = await dataSource.query<
          Array<{ p50_min: number; p90_min: number; n: number }>
        >(
          `
            SELECT p50_min, p90_min, n
            FROM duracion_observada
            WHERE ficha_id = $1::uuid AND fuente = 'aporte'
          `,
          [fichaId],
        );
        return filas[0] ?? null;
      };

      // 30, 60, 90: mediana 60 y p90 84 (percentile_cont).
      expect(await leerAporte()).toEqual({ p50_min: 60, p90_min: 84, n: 3 });

      // 150, 60, 90 → mediana 90.
      await dataSource.query(
        'UPDATE aporte SET duracion_min = 150 WHERE id = $1::uuid',
        [aporte30],
      );
      expect(await leerAporte()).toEqual({ p50_min: 90, p90_min: 138, n: 3 });

      // Un aporte rechazado sale de la muestra: 60, 90 → mediana 75.
      await dataSource.query(
        "UPDATE aporte SET estado = 'rechazado' WHERE id = $1::uuid",
        [aporte30],
      );
      expect(await leerAporte()).toEqual({ p50_min: 75, p90_min: 87, n: 2 });

      // Un check-in con duración alimenta su propia fuente.
      await dataSource.query(
        `
          INSERT INTO check_in (
            usuario_id, ficha_id, metodo, op_id, duracion_min
          )
          VALUES ($1::uuid, $2::uuid, 'gps', gen_random_uuid(), 45)
        `,
        [usuarioId, fichaId],
      );
      const checkin = await dataSource.query<
        Array<{ p50_min: number; p90_min: number; n: number }>
      >(
        `
          SELECT p50_min, p90_min, n
          FROM duracion_observada
          WHERE ficha_id = $1::uuid AND fuente = 'check_in'
        `,
        [fichaId],
      );
      expect(checkin).toEqual([{ p50_min: 45, p90_min: 45, n: 1 }]);
    });
  });

  describe('autoría de rutas', () => {
    it('derivar crea otra ruta con origen y atribución sin tocar la original', async () => {
      const pois = await dataSource.query<Array<{ id: string }>>(
        `
          INSERT INTO poi (nombre, categoria_id, municipio_id, ubicacion, es_ejemplo)
          VALUES
            ($1, $2, $3, ${PUNTO}, true),
            ($4, $2, $3, ${PUNTO}, true)
          RETURNING id
        `,
        [
          `${prefijo} parada 1`,
          categoriaId,
          municipioId,
          `${prefijo} parada 2`,
        ],
      );
      const [poi1, poi2] = pois.map((poi) => poi.id);
      const poiIds = [poi1, poi2];

      const creadas = await dataSource.query<Array<{ id: string }>>(
        `
          INSERT INTO ruta (
            autor_id, tipo, estado, titulo, municipio_id, costo_estimado,
            duracion_min, usos, guardados, publicada_en
          )
          VALUES (
            $1::uuid, 'comunitaria', 'publicada', $2, $3, 120, 90, 7, 3, now()
          )
          RETURNING id
        `,
        [usuarioId, `${prefijo} Ruta original`, municipioId],
      );
      const originalId = creadas[0]?.id ?? '';

      await dataSource.query(
        `
          INSERT INTO ruta_poi (ruta_id, poi_id, orden, duracion_visita_min)
          VALUES
            ($1::uuid, $2::uuid, 1, 30),
            ($1::uuid, $3::uuid, 2, 45)
        `,
        [originalId, poi1, poi2],
      );

      const derivada = await rutas.derivar(originalId, {
        id: usuarioId,
        roles: [Rol.Explorador],
        modo: Rol.Explorador,
      });

      expect(derivada).toMatchObject({
        rutaOrigenId: originalId,
        version: 2,
        esDerivada: true,
        titulo: `${prefijo} Ruta original`,
      });
      expect(derivada.atribucion).toContain(`${prefijo} Ruta original`);
      expect(derivada.atribucion).toContain(`${prefijo} Usuario`);
      expect(derivada.paradas).toEqual([
        { poiId: poi1, orden: 1, duracionVisitaMin: 30 },
        { poiId: poi2, orden: 2, duracionVisitaMin: 45 },
      ]);

      const filas = await dataSource.query<
        Array<{
          id: string;
          tipo: string;
          estado: string;
          usos: number;
          guardados: number;
          version: number;
          es_derivada: boolean;
          ruta_origen_id: string | null;
          atribucion: string | null;
        }>
      >(
        `
          SELECT
            id, tipo, estado, usos, guardados, version, es_derivada,
            ruta_origen_id, atribucion
          FROM ruta
          WHERE id = ANY($1::uuid[])
          ORDER BY version
        `,
        [[originalId, derivada.id]],
      );

      expect(filas).toHaveLength(2);
      // La original conserva sus estadísticas y su versión.
      expect(filas[0]).toMatchObject({
        id: originalId,
        usos: 7,
        guardados: 3,
        version: 1,
        es_derivada: false,
        ruta_origen_id: null,
        atribucion: null,
      });
      // La derivada empieza de cero y es comunitaria en borrador.
      expect(filas[1]).toMatchObject({
        id: derivada.id,
        tipo: 'comunitaria',
        estado: 'borrador',
        usos: 0,
        guardados: 0,
        version: 2,
        es_derivada: true,
        ruta_origen_id: originalId,
      });
      expect(filas[1]?.atribucion).toContain(`${prefijo} Ruta original`);

      // La original mantiene exactamente sus dos paradas.
      const paradasOriginal = await dataSource.query<
        Array<{ poi_id: string; orden: number }>
      >(
        'SELECT poi_id, orden FROM ruta_poi WHERE ruta_id = $1::uuid ORDER BY orden',
        [originalId],
      );
      expect(paradasOriginal).toEqual([
        { poi_id: poi1, orden: 1 },
        { poi_id: poi2, orden: 2 },
      ]);
      expect(poiIds).toHaveLength(2);
    });

    it('derivar una ruta sin paradas responde RUTA_DERIVADA_INVALIDA (OLA-4)', async () => {
      const creadas = await dataSource.query<Array<{ id: string }>>(
        `
          INSERT INTO ruta (
            autor_id, tipo, estado, titulo, municipio_id, costo_estimado,
            duracion_min, publicada_en
          )
          VALUES (
            $1::uuid, 'comunitaria', 'publicada', $2, $3, 0, 30, now()
          )
          RETURNING id
        `,
        [usuarioId, `${prefijo} Ruta vacía`, municipioId],
      );
      const vaciaId = creadas[0]?.id ?? '';

      let codigo = '';
      try {
        await rutas.derivar(vaciaId, {
          id: usuarioId,
          roles: [Rol.Explorador],
          modo: Rol.Explorador,
        });
      } catch (error) {
        codigo =
          (
            error as {
              getResponse?: () => { codigo?: string };
            }
          ).getResponse?.().codigo ?? '';
      }
      expect(codigo).toBe('RUTA_DERIVADA_INVALIDA');
    });

    it('borrar la original conserva la derivada como linaje huérfano con atribución', async () => {
      const creadas = await dataSource.query<Array<{ id: string }>>(
        `
          INSERT INTO ruta (
            autor_id, tipo, estado, titulo, municipio_id, costo_estimado,
            duracion_min, publicada_en
          )
          VALUES (
            $1::uuid, 'comunitaria', 'publicada', $2, $3, 0, 30, now()
          )
          RETURNING id
        `,
        [usuarioId, `${prefijo} Ruta que se borra`, municipioId],
      );
      const originalId = creadas[0]?.id ?? '';

      // OLA-4: una ruta derivable debe tener paradas.
      const parada = await dataSource.query<Array<{ id: string }>>(
        `
          INSERT INTO poi (nombre, categoria_id, municipio_id, ubicacion, es_ejemplo)
          VALUES ($1, $2, $3, ${PUNTO}, true)
          RETURNING id
        `,
        [`${prefijo} parada ruta que se borra`, categoriaId, municipioId],
      );
      await dataSource.query(
        `
          INSERT INTO ruta_poi (ruta_id, poi_id, orden, duracion_visita_min)
          VALUES ($1::uuid, $2::uuid, 1, 30)
        `,
        [originalId, parada[0]?.id],
      );

      const derivada = await rutas.derivar(originalId, {
        id: usuarioId,
        roles: [Rol.Explorador],
        modo: Rol.Explorador,
      });
      // La derivada tiene estadísticas propias antes de que se borre el origen.
      await dataSource.query(
        'UPDATE ruta SET usos = 2, guardados = 1 WHERE id = $1::uuid',
        [derivada.id],
      );

      await dataSource.query('DELETE FROM ruta WHERE id = $1::uuid', [
        originalId,
      ]);

      const original = await dataSource.query<Array<{ id: string }>>(
        'SELECT id FROM ruta WHERE id = $1::uuid',
        [originalId],
      );
      expect(original).toEqual([]);

      const huerfana = await dataSource.query<
        Array<{
          ruta_origen_id: string | null;
          es_derivada: boolean;
          atribucion: string | null;
          usos: number;
          guardados: number;
        }>
      >(
        `
          SELECT ruta_origen_id, es_derivada, atribucion, usos, guardados
          FROM ruta
          WHERE id = $1::uuid
        `,
        [derivada.id],
      );

      // `ON DELETE SET NULL` deja el linaje nulo, pero la atribución textual
      // mantiene válido el CHECK y la derivada conserva sus estadísticas.
      expect(huerfana).toEqual([
        {
          ruta_origen_id: null,
          es_derivada: true,
          atribucion: derivada.atribucion,
          usos: 2,
          guardados: 1,
        },
      ]);
    });
  });
});
