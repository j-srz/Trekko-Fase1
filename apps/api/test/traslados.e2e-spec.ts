import { dataSource } from '../src/database/data-source';
import { TrasladosYGenerador1796883000000 } from '../src/database/migrations/1796883000000-TrasladosYGenerador';
import { TrasladoRepository } from '../src/modules/traslados/repositories/traslado.repository';
import { TrasladosService } from '../src/modules/traslados/services/traslados.service';
import { codificarPolyline } from '../src/modules/traslados/services/polyline';
import type {
  CeldaMatriz,
  ClienteValhalla,
  PeticionMatriz,
  PeticionRuta,
  RespuestaRuta,
} from '../src/modules/traslados/services/valhalla.client';
import type {
  Coordenada,
  PerfilTraslado,
} from '../src/modules/traslados/tipos';

/**
 * OLA-3-B2 — configuración del generador, matriz de traslados, trigger,
 * funciones de costo/respaldo y workers.
 *
 * Datos propios con prefijo `[E2E-TRAS-<runId>]`; limpieza en `afterAll`.
 * Valhalla NO se usa: el cliente se sustituye por un doble determinista. La
 * evidencia con el motor real se produce con `cli:traslados`.
 */

const RUN = String(Date.now());
const PREFIJO = `[E2E-TRAS-${RUN}]`;
const CORREO_PREFIJO = `traslados-e2e-${RUN}-`;
const SLUG_PREFIJO = `e2e-traslados-${RUN}`;
const CLAVE_PREFIJO = `e2e-tras-mun-${RUN}`;

const COORDENADAS = {
  calvillo: { lat: 21.8455, lng: -102.7192 },
  codorniz: { lat: 21.9997, lng: -102.6675 },
  centro: { lat: 21.88, lng: -102.3 },
} as const;

/** Distancia plana suficiente para un doble: no pretende ser geodésica. */
function distanciaAproximada(a: Coordenada, b: Coordenada): number {
  const latMedia = ((a.lat + b.lat) / 2) * (Math.PI / 180);
  const dx = (b.lng - a.lng) * 111_320 * Math.cos(latMedia);
  const dy = (b.lat - a.lat) * 110_574;
  return Math.max(1, Math.round(Math.hypot(dx, dy)));
}

class ValhallaFalso implements ClienteValhalla {
  readonly matrices: PeticionMatriz[] = [];
  readonly rutas: PeticionRuta[] = [];

  async matriz(peticion: PeticionMatriz): Promise<CeldaMatriz[]> {
    this.matrices.push(peticion);
    const celdas: CeldaMatriz[] = [];
    peticion.origenes.forEach((origen, desde) => {
      peticion.destinos.forEach((destino, hasta) => {
        const distanciaM = distanciaAproximada(origen, destino);
        celdas.push({
          desde,
          hasta,
          distanciaM,
          duracionS: Math.round((distanciaM / 1000 / 40) * 3600),
        });
      });
    });
    return celdas;
  }

  async ruta(peticion: PeticionRuta): Promise<RespuestaRuta> {
    this.rutas.push(peticion);
    const coordenadas = [peticion.origen, peticion.destino];
    return {
      distanciaM: distanciaAproximada(peticion.origen, peticion.destino),
      duracionS: 600,
      polyline: codificarPolyline(coordenadas),
      coordenadas,
    };
  }
}

function codigoDeError(error: unknown): string | undefined {
  const directo = error as { code?: string };
  if (typeof directo.code === 'string') {
    return directo.code;
  }
  const anidado = error as { driverError?: { code?: string } };
  return anidado.driverError?.code;
}

describe('OLA-3-B2 — traslados y configuración del generador', () => {
  let categoriaId = 0;
  let municipioId = 0;
  let usuarioId = '';
  let poiCalvillo = '';
  let poiCodorniz = '';
  let poiCentro = '';

  let repositorio: TrasladoRepository;
  let valhalla: ValhallaFalso;
  let servicio: TrasladosService;

  async function crearPoi(
    nombre: string,
    punto: Coordenada,
    conPuntoRuteo = false,
  ): Promise<string> {
    const filas = await dataSource.query<Array<{ id: string }>>(
      `
        INSERT INTO poi (
          nombre, categoria_id, municipio_id, ubicacion, costo_promedio,
          duracion_visita_min, horario, contacto, activo, punto_ruteo
        )
        VALUES (
          $1, $2::smallint, $3::smallint,
          ST_SetSRID(ST_MakePoint($5, $4), 4326),
          0, 60, '{}'::jsonb, '{}'::jsonb, true,
          CASE WHEN $6 THEN ST_SetSRID(ST_MakePoint($5, $4), 4326) END
        )
        RETURNING id
      `,
      [nombre, categoriaId, municipioId, punto.lat, punto.lng, conPuntoRuteo],
    );
    return filas[0].id;
  }

  async function insertarTraslado(
    origenId: string,
    destinoId: string,
    perfil: string,
    distanciaM = 1000,
  ): Promise<void> {
    await dataSource.query(
      `
        INSERT INTO traslado (
          origen_id, destino_id, perfil, distancia_m, duracion_s,
          proveedor, version_red, calculado_en
        )
        VALUES ($1::uuid, $2::uuid, $3, $4, 60, 'prueba', 'osm-test', now())
      `,
      [origenId, destinoId, perfil, distanciaM],
    );
  }

  async function limpiarTraslados(): Promise<void> {
    await dataSource.query(
      `
        DELETE FROM traslado
        WHERE origen_id = ANY($1::uuid[]) OR destino_id = ANY($1::uuid[])
      `,
      [[poiCalvillo, poiCodorniz, poiCentro]],
    );
  }

  async function filasDeTraslado(): Promise<
    Array<{
      origen_id: string;
      destino_id: string;
      perfil: PerfilTraslado;
      distancia_m: number | null;
      duracion_s: number | null;
      obsoleto: boolean;
      calculado_en: Date | null;
      polyline: string | null;
      proveedor: string | null;
      version_red: string | null;
    }>
  > {
    return dataSource.query(
      `
        SELECT origen_id, destino_id, perfil, distancia_m, duracion_s,
               obsoleto, calculado_en, polyline, proveedor, version_red
        FROM traslado
        WHERE origen_id = ANY($1::uuid[])
        ORDER BY origen_id, destino_id, perfil
      `,
      [[poiCalvillo, poiCodorniz, poiCentro]],
    );
  }

  beforeAll(async () => {
    await dataSource.initialize();
    await dataSource.runMigrations();

    const categoria = await dataSource.query<Array<{ id: number }>>(
      `
        INSERT INTO categoria (slug, nombre, tipo_gasto)
        VALUES ($1, $2, 'otro')
        RETURNING id
      `,
      [`${SLUG_PREFIJO}-cat`, `${PREFIJO} Categoría`],
    );
    categoriaId = categoria[0].id;

    const municipio = await dataSource.query<Array<{ id: number }>>(
      `
        INSERT INTO municipio (clave, nombre, es_pueblo_magico, centroide)
        VALUES ($1, $2, false, ST_SetSRID(ST_MakePoint(-102.3, 21.88), 4326))
        RETURNING id
      `,
      [`${CLAVE_PREFIJO}-mun`, `${PREFIJO} Municipio`],
    );
    municipioId = municipio[0].id;

    const usuario = await dataSource.query<Array<{ id: string }>>(
      `
        INSERT INTO usuario (
          nombre, correo, proveedor_auth, acepto_aviso_en
        )
        VALUES ($1, $2, 'google', now())
        RETURNING id
      `,
      [`${PREFIJO} Autora`, `${CORREO_PREFIJO}autora@trekko.test`],
    );
    usuarioId = usuario[0].id;

    poiCalvillo = await crearPoi(`${PREFIJO} Calvillo`, COORDENADAS.calvillo);
    poiCodorniz = await crearPoi(
      `${PREFIJO} Codorniz`,
      COORDENADAS.codorniz,
    );
    poiCentro = await crearPoi(
      `${PREFIJO} Centro`,
      COORDENADAS.centro,
      true,
    );

    repositorio = new TrasladoRepository(dataSource);
    valhalla = new ValhallaFalso();
    servicio = new TrasladosService(repositorio, valhalla, {
      versionRed: 'osm-test',
    });
  });

  afterAll(async () => {
    if (!dataSource.isInitialized) {
      return;
    }
    await dataSource.query('DELETE FROM ruta WHERE municipio_id = $1', [
      municipioId,
    ]);
    await dataSource.query('DELETE FROM poi WHERE nombre LIKE $1', [
      `${PREFIJO}%`,
    ]);
    await dataSource.query('DELETE FROM usuario WHERE correo LIKE $1', [
      `${CORREO_PREFIJO}%`,
    ]);
    await dataSource.query('DELETE FROM municipio WHERE clave LIKE $1', [
      `${CLAVE_PREFIJO}%`,
    ]);
    await dataSource.query('DELETE FROM categoria WHERE slug LIKE $1', [
      `${SLUG_PREFIJO}%`,
    ]);
    await dataSource.destroy();
  });

  it('config_generador tiene las ocho claves con sus valores', async () => {
    const filas = await dataSource.query<
      Array<{ clave: string; valor: string }>
    >('SELECT clave, valor::text AS valor FROM config_generador');

    const valores = Object.fromEntries(
      filas.map((fila) => [fila.clave, Number(fila.valor)]),
    );
    expect(valores).toEqual({
      tarifa_km_mxn: 5,
      factor_duracion_ruteo: 1.15,
      buffer_parada_min: 10,
      hora_inicio_default_min: 540,
      comida_ventana_ini_min: 780,
      comida_ventana_fin_min: 900,
      velocidad_estimada_kmh: 40,
      factor_sinuosidad: 1.35,
    });
  });

  it('respeta la PK, el CHECK origen≠destino y el catálogo de perfiles', async () => {
    await insertarTraslado(poiCalvillo, poiCodorniz, 'auto');

    const duplicado = await insertarTraslado(
      poiCalvillo,
      poiCodorniz,
      'auto',
    ).catch((error: unknown) => error);
    expect(codigoDeError(duplicado)).toBe('23505');

    const mismoPunto = await insertarTraslado(
      poiCalvillo,
      poiCalvillo,
      'auto',
    ).catch((error: unknown) => error);
    expect(codigoDeError(mismoPunto)).toBe('23514');

    const perfilInvalido = await insertarTraslado(
      poiCalvillo,
      poiCodorniz,
      'avion',
    ).catch((error: unknown) => error);
    expect(codigoDeError(perfilInvalido)).toBe('23514');

    await limpiarTraslados();
  });

  it('el trigger marca obsoletos los traslados al mover un POI', async () => {
    await insertarTraslado(poiCalvillo, poiCodorniz, 'auto');
    await insertarTraslado(poiCodorniz, poiCalvillo, 'auto');
    await insertarTraslado(poiCodorniz, poiCentro, 'auto');

    await dataSource.query(
      `
        UPDATE poi
        SET ubicacion = ST_SetSRID(ST_MakePoint(-102.7100, 21.8500), 4326)
        WHERE id = $1::uuid
      `,
      [poiCalvillo],
    );

    const traslados = await filasDeTraslado();
    const obsoletos = traslados
      .filter((fila) => fila.origen_id === poiCalvillo || fila.destino_id === poiCalvillo)
      .every((fila) => fila.obsoleto);
    const intacto = traslados.find(
      (fila) =>
        fila.origen_id === poiCodorniz && fila.destino_id === poiCentro,
    );
    expect(obsoletos).toBe(true);
    expect(intacto?.obsoleto).toBe(false);

    // Reescribir el mismo punto no invalida la matriz (IS DISTINCT FROM).
    await dataSource.query(
      `
        UPDATE traslado SET obsoleto = false
        WHERE origen_id = ANY($1::uuid[]) OR destino_id = ANY($1::uuid[])
      `,
      [[poiCalvillo, poiCodorniz, poiCentro]],
    );
    await dataSource.query(
      `
        UPDATE poi
        SET ubicacion = ST_SetSRID(ST_MakePoint(-102.7100, 21.8500), 4326)
        WHERE id = $1::uuid
      `,
      [poiCalvillo],
    );
    const sinCambio = await filasDeTraslado();
    expect(sinCambio.every((fila) => !fila.obsoleto)).toBe(true);

    await limpiarTraslados();
  });

  it('traslado_costo cobra solo auto: 10 km = 50.00 MXN', async () => {
    const filas = await dataSource.query<
      Array<{ auto: string; caminando: string; bicicleta: string }>
    >(`
      SELECT
        traslado_costo(10000, 'auto')::text AS auto,
        traslado_costo(10000, 'caminando')::text AS caminando,
        traslado_costo(10000, 'bicicleta')::text AS bicicleta
    `);

    expect(filas[0]).toEqual({
      auto: '50.00',
      caminando: '0',
      bicicleta: '0',
    });
    // La tarifa vive en config_generador: se cambia sin tocar código.
    await dataSource.query(
      "UPDATE config_generador SET valor = 3 WHERE clave = 'tarifa_km_mxn'",
    );
    const barata = await dataSource.query<Array<{ costo: string }>>(
      "SELECT traslado_costo(10000, 'auto')::text AS costo",
    );
    expect(barata[0].costo).toBe('30.00');
    await dataSource.query(
      "UPDATE config_generador SET valor = 5 WHERE clave = 'tarifa_km_mxn'",
    );
  });

  it('traslado_estimado_min es positivo y coherente con el haversine', async () => {
    const filas = await dataSource.query<
      Array<{ estimado: string; metros: number }>
    >(
      `
        SELECT
          traslado_estimado_min($1::uuid, $2::uuid)::text AS estimado,
          ST_Distance(
            COALESCE(a.punto_ruteo, a.ubicacion)::geography,
            COALESCE(b.punto_ruteo, b.ubicacion)::geography
          ) AS metros
        FROM poi a
        JOIN poi b ON b.ficha_id = $2::uuid
        WHERE a.ficha_id = $1::uuid
      `,
      [poiCalvillo, poiCodorniz],
    );

    const estimado = Number(filas[0].estimado);
    const esperado =
      Math.round((Number(filas[0].metros) * 1.35 / 1000 / 40) * 60 * 100) /
      100;
    expect(estimado).toBeGreaterThan(0);
    expect(estimado).toBeCloseTo(esperado, 2);
    // Sin filas en la tabla no hay NaN: el respaldo es el haversine.
    expect(Number.isFinite(estimado)).toBe(true);
  });

  it('el worker inserta, reejecuta sin duplicar, reanuda y actualiza obsoletos', async () => {
    await limpiarTraslados();

    const primera = await servicio.procesarMatriz({ perfiles: ['auto'] });
    expect(primera.errores).toEqual([]);
    expect(primera.escritos).toBe(6);

    let traslados = await filasDeTraslado();
    expect(traslados).toHaveLength(6);
    expect(traslados.every((fila) => fila.proveedor === 'valhalla')).toBe(true);
    expect(traslados.every((fila) => fila.version_red === 'osm-test')).toBe(
      true,
    );
    expect(
      traslados.every(
        (fila) => (fila.distancia_m ?? 0) > 0 && (fila.duracion_s ?? 0) > 0,
      ),
    ).toBe(true);
    expect(traslados.every((fila) => fila.polyline === null)).toBe(true);
    const calculadosEn = new Map(
      traslados.map((fila) => [
        `${fila.origen_id}:${fila.destino_id}`,
        fila.calculado_en?.getTime(),
      ]),
    );

    // Reejecutar no duplica ni reescribe lo vigente.
    const segunda = await servicio.procesarMatriz({ perfiles: ['auto'] });
    expect(segunda.escritos).toBe(0);
    traslados = await filasDeTraslado();
    expect(traslados).toHaveLength(6);
    expect(
      traslados.every(
        (fila) =>
          fila.calculado_en?.getTime() ===
          calculadosEn.get(`${fila.origen_id}:${fila.destino_id}`),
      ),
    ).toBe(true);

    // Reanudar: si faltan filas, la vista las vuelve a ofrecer.
    await dataSource.query(
      `
        DELETE FROM traslado
        WHERE perfil = 'auto'
          AND origen_id = $1::uuid
          AND destino_id IN ($2::uuid, $3::uuid)
      `,
      [poiCalvillo, poiCodorniz, poiCentro],
    );
    const tercera = await servicio.procesarMatriz({ perfiles: ['auto'] });
    expect(tercera.escritos).toBe(2);
    expect(await filasDeTraslado()).toHaveLength(6);

    // Mover un POI marca obsoletos; la siguiente corrida los recalcula.
    await dataSource.query(
      `
        UPDATE poi
        SET ubicacion = ST_SetSRID(ST_MakePoint(-102.7050, 21.8480), 4326)
        WHERE id = $1::uuid
      `,
      [poiCalvillo],
    );
    const obsoletos = await dataSource.query<Array<{ total: number }>>(
      `
        SELECT count(*)::int AS total
        FROM traslado
        WHERE obsoleto AND origen_id = ANY($1::uuid[])
      `,
      [[poiCalvillo, poiCodorniz, poiCentro]],
    );
    expect(obsoletos[0].total).toBe(4);

    const cuarta = await servicio.procesarMatriz({ perfiles: ['auto'] });
    expect(cuarta.escritos).toBe(4);
    traslados = await filasDeTraslado();
    expect(traslados).toHaveLength(6);
    expect(traslados.every((fila) => !fila.obsoleto)).toBe(true);

    const cobertura = (await servicio.resumenCobertura()).find(
      (fila) => fila.perfil === 'auto',
    );
    expect(cobertura).toEqual({
      perfil: 'auto',
      esperados: 6,
      calculados: 6,
      pendientes: 0,
    });
  });

  it('el worker de trazos solo calcula los pares usados por una ruta', async () => {
    const ruta = await dataSource.query<Array<{ id: string }>>(
      `
        INSERT INTO ruta (
          autor_id, tipo, estado, titulo, municipio_id
        )
        VALUES ($1::uuid, 'comunitaria', 'borrador', $2, $3::smallint)
        RETURNING id
      `,
      [usuarioId, `${PREFIJO} Ruta`, municipioId],
    );
    const rutaId = ruta[0].id;

    await dataSource.query(
      `
        INSERT INTO ruta_poi (ruta_id, poi_id, ficha_id, orden, duracion_visita_min)
        VALUES
          ($1::uuid, $2::uuid, $2::uuid, 1, 30),
          ($1::uuid, $3::uuid, $3::uuid, 2, 45),
          ($1::uuid, $4::uuid, $4::uuid, 3, 60)
      `,
      [rutaId, poiCalvillo, poiCodorniz, poiCentro],
    );

    valhalla.rutas.length = 0;
    const resultado = await servicio.procesarPolylines({ perfil: 'auto' });

    // Solo calvillo→codorniz y codorniz→centro; nunca los seis pares.
    expect(resultado.errores).toEqual([]);
    expect(resultado.trazos).toBe(2);
    expect(resultado.pendientes).toBe(0);
    expect(valhalla.rutas).toHaveLength(2);

    const traslados = await filasDeTraslado();
    const conTrazo = traslados.filter((fila) => fila.polyline !== null);
    expect(conTrazo).toHaveLength(2);
    expect(
      conTrazo.map((fila) => `${fila.origen_id}:${fila.destino_id}`).sort(),
    ).toEqual(
      [`${poiCalvillo}:${poiCodorniz}`, `${poiCodorniz}:${poiCentro}`].sort(),
    );

    const geometrias = await dataSource.query<
      Array<{ tipo: string; srid: number; puntos: number }>
    >(
      `
        SELECT
          GeometryType(ruta) AS tipo,
          ST_SRID(ruta) AS srid,
          ST_NPoints(ruta) AS puntos
        FROM traslado
        WHERE polyline IS NOT NULL
          AND origen_id = ANY($1::uuid[])
      `,
      [[poiCalvillo, poiCodorniz, poiCentro]],
    );
    expect(geometrias).toHaveLength(2);
    for (const geometria of geometrias) {
      expect(geometria.tipo).toBe('LINESTRING');
      expect(geometria.srid).toBe(4326);
      expect(geometria.puntos).toBeGreaterThanOrEqual(2);
    }

    // Idempotente: ya no queda nada pendiente.
    const repetido = await servicio.procesarPolylines({ perfil: 'auto' });
    expect(repetido.trazos).toBe(0);
    expect(valhalla.rutas).toHaveLength(2);
  });

  it('down y up de la migración son reversibles sin tocar poi', async () => {
    const migracion = new TrasladosYGenerador1796883000000();
    const queryRunner = dataSource.createQueryRunner();
    await queryRunner.connect();

    try {
      await migracion.down(queryRunner);

      const objetos = await dataSource.query<
        Array<{
          traslado: string | null;
          config: string | null;
          vista: string | null;
          trigger_poi: number;
          funciones: number;
        }>
      >(`
        SELECT
          to_regclass('public.traslado')::text AS traslado,
          to_regclass('public.config_generador')::text AS config,
          to_regclass('public.v_traslados_faltantes')::text AS vista,
          (SELECT count(*)::int FROM pg_trigger WHERE tgname = 'poi_geo_cambio')
            AS trigger_poi,
          (
            SELECT count(*)::int
            FROM pg_proc
            WHERE proname IN (
              'traslado_costo', 'traslado_estimado_min',
              'marcar_traslados_obsoletos'
            )
          ) AS funciones
      `);
      expect(objetos[0]).toEqual({
        traslado: null,
        config: null,
        vista: null,
        trigger_poi: 0,
        funciones: 0,
      });

      // El POI y su ficha siguen intactos.
      const poi = await dataSource.query<
        Array<{ poi: number; ficha: number }>
      >(
        `
          SELECT
            (SELECT count(*)::int FROM poi WHERE id = $1::uuid) AS poi,
            (SELECT count(*)::int FROM ficha WHERE id = $1::uuid) AS ficha
        `,
        [poiCalvillo],
      );
      expect(poi[0]).toEqual({ poi: 1, ficha: 1 });

      await migracion.up(queryRunner);

      const restaurados = await dataSource.query<
        Array<{
          traslado: string | null;
          config: string | null;
          vista: string | null;
        }>
      >(`
        SELECT
          to_regclass('public.traslado')::text AS traslado,
          to_regclass('public.config_generador')::text AS config,
          to_regclass('public.v_traslados_faltantes')::text AS vista
      `);
      expect(restaurados[0]).toEqual({
        traslado: 'traslado',
        config: 'config_generador',
        vista: 'v_traslados_faltantes',
      });

      const claves = await dataSource.query<Array<{ total: number }>>(
        'SELECT count(*)::int AS total FROM config_generador',
      );
      expect(claves[0].total).toBe(8);
    } finally {
      await queryRunner.release();
    }
  });
});
