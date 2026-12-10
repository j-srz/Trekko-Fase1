import type { INestApplication } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import {
  EstadoRuta,
  Rol,
  TipoRuta,
  type Horario,
  type ItinerarioGuardado,
  type ItinerarioPropuesta,
  type RespuestaAuth,
  type Ruta,
} from '@trekko/contracts';
import { haversineMetros } from '@trekko/itinerario-core';
import { randomUUID } from 'node:crypto';
import { DataSource } from 'typeorm';
import {
  EVENTO_RUTA_PUBLICADA,
  EVENTO_RUTA_USADA,
  type RutaPublicadaEvent,
  type RutaUsadaEvent,
} from '../src/modules/rutas';
import { RutaRepository } from '../src/modules/rutas/repositories/ruta.repository';
import { ValhallaClient } from '../src/modules/traslados';
import { cliente, crearAppPruebas } from './crear-app';

/**
 * BACK-04 — rutas e itinerarios (E-12…E-19).
 * Datos propios con prefijo `[E2E-RUTAS-<runId>]`; limpieza en `afterAll`.
 */

const PASSWORD = 'Clave-E2E-Rutas-123';

const ABIERTO_24H: Horario = {
  lun: [['00:00', '24:00']],
  mar: [['00:00', '24:00']],
  mie: [['00:00', '24:00']],
  jue: [['00:00', '24:00']],
  vie: [['00:00', '24:00']],
  sab: [['00:00', '24:00']],
  dom: [['00:00', '24:00']],
};

const CIERRA_DOMINGO: Horario = {
  ...ABIERTO_24H,
  dom: [],
};

interface UsuarioE2e {
  id: string;
  autorizacion: string;
}

interface DatosPoi {
  nombre: string;
  categoriaId: number;
  municipioId: number;
  lat: number;
  lng: number;
  costo: number;
  duracionVisitaMin: number;
  horario: Horario;
  puntuacionVisible?: number;
  activo?: boolean;
}

/** Próximo domingo (la generación debe omitir POIs cerrados ese día). */
function proximoDomingo(): string {
  const hoy = new Date();
  for (let salto = 1; salto <= 7; salto += 1) {
    const fecha = new Date(
      Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth(), hoy.getUTCDate() + salto),
    );
    if (fecha.getUTCDay() === 0) {
      return fecha.toISOString().slice(0, 10);
    }
  }
  return hoy.toISOString().slice(0, 10);
}

describe('BACK-04 — rutas e itinerarios', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let servidor: ReturnType<typeof cliente>;
  let eventos: EventEmitter2;

  const runId = String(Date.now());
  const prefijo = `[E2E-RUTAS-${runId}]`;
  const correoPrefijo = `rutas-e2e-${runId}-`;
  const clavePrefijo = `e2e-rutas-${runId}`;
  const fechaDomingo = proximoDomingo();

  let creador: UsuarioE2e;
  let otro: UsuarioE2e;
  let explorador: UsuarioE2e;
  let admin: UsuarioE2e;

  let slugAtr = '';
  let slugRest = '';
  let slugArt = '';
  let slugHos = '';

  let catAtr = 0;
  let catRest = 0;
  let catArt = 0;
  let catHos = 0;

  let munGeneracion = 0;
  let munRutas = 0;
  let munVacio = 0;
  let munCaro = 0;
  let munPerformance = 0;
  let munRuteo = 0;
  let munPerformanceRuteo = 0;

  let pA = '';
  let pB = '';
  let pC = '';
  let pD = '';
  let pHotel = '';
  let pCerrado = '';

  let pR1 = '';
  let pR2 = '';
  let pRLejos = '';
  let pRInactivo = '';

  let rA = '';
  let rB = '';
  let rC = '';

  let propuesta: ItinerarioPropuesta;
  let itinerarioGuardado: ItinerarioGuardado;
  let rutaPublicada: Ruta;

  const publicadas: RutaPublicadaEvent[] = [];
  const usadas: RutaUsadaEvent[] = [];

  async function registrar(etiqueta: string): Promise<UsuarioE2e> {
    const respuesta = await servidor.post('/auth/register').send({
      nombre: `E2E Rutas ${etiqueta}`,
      correo: `${correoPrefijo}${etiqueta}@trekko.test`,
      password: PASSWORD,
      aceptaAviso: true,
    });
    expect(respuesta.status).toBe(201);
    const cuerpo = respuesta.body as RespuestaAuth;
    return {
      id: cuerpo.usuario.id,
      autorizacion: `Bearer ${cuerpo.tokens.accessToken}`,
    };
  }

  async function definirRoles(
    usuarioId: string,
    roles: Rol[],
    modo: Rol,
  ): Promise<void> {
    await dataSource.query(
      'UPDATE usuario SET roles = $2::rol_usuario[], modo_activo = $3::rol_usuario WHERE id = $1',
      [usuarioId, roles, modo],
    );
  }

  async function crearCategoria(
    slug: string,
    tipoGasto: string,
  ): Promise<number> {
    const filas = await dataSource.query<Array<{ id: number }>>(
      `
        INSERT INTO categoria (slug, nombre, tipo_gasto)
        VALUES ($1, $2, $3)
        RETURNING id
      `,
      [slug, `${prefijo} ${slug}`, tipoGasto],
    );
    return filas[0].id;
  }

  async function crearMunicipio(clave: string): Promise<number> {
    const filas = await dataSource.query<Array<{ id: number }>>(
      `
        INSERT INTO municipio (clave, nombre, es_pueblo_magico, centroide)
        VALUES ($1, $2, false, ST_SetSRID(ST_MakePoint(-102.3, 21.88), 4326))
        RETURNING id
      `,
      [clave, `${prefijo} ${clave}`],
    );
    return filas[0].id;
  }

  async function crearPoi(datos: DatosPoi): Promise<string> {
    const filas = await dataSource.query<Array<{ id: string }>>(
      `
        INSERT INTO poi (
          nombre, categoria_id, municipio_id, ubicacion, costo_promedio,
          duracion_visita_min, puntuacion_visible, activo
        )
        VALUES (
          $1, $2::smallint, $3::smallint,
          ST_SetSRID(ST_MakePoint($5, $4), 4326),
          $6, $7::smallint, $8, $9
        )
        RETURNING id
      `,
      [
        datos.nombre,
        datos.categoriaId,
        datos.municipioId,
        datos.lat,
        datos.lng,
        datos.costo,
        datos.duracionVisitaMin,
        datos.puntuacionVisible ?? 4,
        datos.activo ?? true,
      ],
    );
    const id = filas[0].id;
    // OLA-4-B3: el horario vive en `poi_horario`.
    const dias = `(VALUES ('lun',1),('mar',2),('mie',3),('jue',4),('vie',5),('sab',6),('dom',7))`;
    await dataSource.query(
      `INSERT INTO poi_horario (poi_id, dia_semana, orden, cerrado, abierto_24h)
       SELECT $1::uuid, d.dia, 1, true, false FROM ${dias} AS d(clave, dia)
       WHERE jsonb_typeof($2::jsonb -> d.clave) = 'array'
         AND jsonb_array_length($2::jsonb -> d.clave) = 0`,
      [id, JSON.stringify(datos.horario)],
    );
    await dataSource.query(
      `INSERT INTO poi_horario (poi_id, dia_semana, orden, cerrado, abierto_24h)
       SELECT $1::uuid, d.dia, 1, false, true FROM ${dias} AS d(clave, dia)
       WHERE ($2::jsonb -> d.clave) = '[["00:00","24:00"]]'::jsonb`,
      [id, JSON.stringify(datos.horario)],
    );
    await dataSource.query(
      `INSERT INTO poi_horario (
         poi_id, dia_semana, orden, cerrado, abierto_24h, abre, cierra
       )
       SELECT $1::uuid, d.dia, r.orden::smallint, false, false,
         (r.rango ->> 0)::time, (r.rango ->> 1)::time
       FROM ${dias} AS d(clave, dia),
         LATERAL jsonb_array_elements($2::jsonb -> d.clave) WITH ORDINALITY AS r(rango, orden)
       WHERE jsonb_typeof($2::jsonb -> d.clave) = 'array'
         AND jsonb_array_length($2::jsonb -> d.clave) > 0
         AND ($2::jsonb -> d.clave) <> '[["00:00","24:00"]]'::jsonb`,
      [id, JSON.stringify(datos.horario)],
    );
    return id;
  }

  async function contar(sql: string, parametros: unknown[] = []): Promise<number> {
    const filas = await dataSource.query<Array<{ total: number }>>(sql, parametros);
    return filas[0]?.total ?? 0;
  }

  async function sembrarTraslado(
    origenId: string,
    destinoId: string,
    perfil: 'auto' | 'caminando' | 'bicicleta',
    distanciaM: number,
    duracionS: number,
    polyline: string | null = null,
  ): Promise<void> {
    await dataSource.query(
      `
        INSERT INTO traslado (
          origen_id, destino_id, perfil, distancia_m, duracion_s, polyline,
          proveedor, version_red, obsoleto, calculado_en
        )
        VALUES (
          $1::uuid, $2::uuid, $3, $4::integer, $5::integer, $6,
          'e2e', 'e2e-ola3-b3', false, now()
        )
        ON CONFLICT (origen_id, destino_id, perfil) DO UPDATE
        SET distancia_m = EXCLUDED.distancia_m,
            duracion_s = EXCLUDED.duracion_s,
            polyline = EXCLUDED.polyline,
            obsoleto = false
      `,
      [origenId, destinoId, perfil, distanciaM, duracionS, polyline],
    );
  }

  async function limpiar(): Promise<void> {
    const usuarios = `SELECT id FROM usuario WHERE correo LIKE $1`;
    await dataSource.query(
      `DELETE FROM itinerario WHERE usuario_id IN (${usuarios})`,
      [`${correoPrefijo}%`],
    );
    await dataSource.query(
      `DELETE FROM ruta WHERE autor_id IN (${usuarios})`,
      [`${correoPrefijo}%`],
    );
    await dataSource.query('DELETE FROM poi WHERE nombre LIKE $1', [
      `${prefijo}%`,
    ]);
    await dataSource.query('DELETE FROM usuario WHERE correo LIKE $1', [
      `${correoPrefijo}%`,
    ]);
    await dataSource.query('DELETE FROM municipio WHERE clave LIKE $1', [
      `${clavePrefijo}%`,
    ]);
    await dataSource.query('DELETE FROM categoria WHERE slug LIKE $1', [
      `${clavePrefijo}%`,
    ]);
  }

  function cabecera(usuario: UsuarioE2e): Record<string, string> {
    return { Authorization: usuario.autorizacion };
  }

  async function crearRuta(
    usuario: UsuarioE2e,
    cuerpo: Record<string, unknown>,
  ): Promise<ReturnType<ReturnType<typeof cliente>['post']>> {
    return servidor.post('/rutas').set(cabecera(usuario)).send(cuerpo);
  }

  beforeAll(async () => {
    app = await crearAppPruebas();
    dataSource = app.get(DataSource);
    await dataSource.runMigrations();
    servidor = cliente(app);
    eventos = app.get(EventEmitter2);
    eventos.on(EVENTO_RUTA_PUBLICADA, (evento: RutaPublicadaEvent) =>
      publicadas.push(evento),
    );
    eventos.on(EVENTO_RUTA_USADA, (evento: RutaUsadaEvent) =>
      usadas.push(evento),
    );

    await limpiar();

    slugAtr = `${clavePrefijo}-atr`;
    slugRest = `${clavePrefijo}-rest`;
    slugArt = `${clavePrefijo}-art`;
    slugHos = `${clavePrefijo}-hos`;
    catAtr = await crearCategoria(slugAtr, 'acceso');
    catRest = await crearCategoria(slugRest, 'comida');
    catArt = await crearCategoria(slugArt, 'compra');
    catHos = await crearCategoria(slugHos, 'hospedaje');

    munGeneracion = await crearMunicipio(`${clavePrefijo}-gen`);
    munRutas = await crearMunicipio(`${clavePrefijo}-rutas`);
    munVacio = await crearMunicipio(`${clavePrefijo}-vacio`);
    munCaro = await crearMunicipio(`${clavePrefijo}-caro`);
    munPerformance = await crearMunicipio(`${clavePrefijo}-perf`);
    munRuteo = await crearMunicipio(`${clavePrefijo}-ruteo`);
    munPerformanceRuteo = await crearMunicipio(`${clavePrefijo}-perf-ruteo`);

    creador = await registrar('creador');
    otro = await registrar('otro');
    explorador = await registrar('explorador');
    admin = await registrar('admin');
    await definirRoles(creador.id, [Rol.Explorador, Rol.Creador], Rol.Creador);
    await definirRoles(otro.id, [Rol.Explorador, Rol.Creador], Rol.Creador);
    await definirRoles(admin.id, [Rol.Explorador, Rol.Admin], Rol.Admin);

    pA = await crearPoi({
      nombre: `${prefijo} Plaza`,
      categoriaId: catAtr,
      municipioId: munGeneracion,
      lat: 21.88,
      lng: -102.3,
      costo: 0,
      duracionVisitaMin: 60,
      horario: ABIERTO_24H,
      puntuacionVisible: 5,
    });
    pB = await crearPoi({
      nombre: `${prefijo} Mirador`,
      categoriaId: catAtr,
      municipioId: munGeneracion,
      lat: 21.999909,
      lng: -102.3,
      costo: 50,
      duracionVisitaMin: 90,
      horario: ABIERTO_24H,
      puntuacionVisible: 4.5,
    });
    pC = await crearPoi({
      nombre: `${prefijo} Comida`,
      categoriaId: catRest,
      municipioId: munGeneracion,
      lat: 22.119818,
      lng: -102.3,
      costo: 250,
      duracionVisitaMin: 75,
      horario: ABIERTO_24H,
      puntuacionVisible: 4.8,
    });
    pD = await crearPoi({
      nombre: `${prefijo} Artesanías`,
      categoriaId: catArt,
      municipioId: munGeneracion,
      lat: 22.239727,
      lng: -102.3,
      costo: 150,
      duracionVisitaMin: 45,
      horario: ABIERTO_24H,
      puntuacionVisible: 4,
    });
    pHotel = await crearPoi({
      nombre: `${prefijo} Hotel`,
      categoriaId: catHos,
      municipioId: munGeneracion,
      lat: 22.2398,
      lng: -102.3001,
      costo: 300,
      duracionVisitaMin: 60,
      horario: ABIERTO_24H,
      puntuacionVisible: 4.5,
    });
    pCerrado = await crearPoi({
      nombre: `${prefijo} Cerrado domingo`,
      categoriaId: catAtr,
      municipioId: munGeneracion,
      lat: 21.8801,
      lng: -102.3001,
      costo: 1,
      duracionVisitaMin: 60,
      horario: CIERRA_DOMINGO,
      puntuacionVisible: 5,
    });

    pR1 = await crearPoi({
      nombre: `${prefijo} Ruta 1`,
      categoriaId: catAtr,
      municipioId: munRutas,
      lat: 21.88,
      lng: -102.3,
      costo: 100,
      duracionVisitaMin: 60,
      horario: ABIERTO_24H,
    });
    pR2 = await crearPoi({
      nombre: `${prefijo} Ruta 2`,
      categoriaId: catRest,
      municipioId: munRutas,
      lat: 21.98,
      lng: -102.3,
      costo: 200,
      duracionVisitaMin: 90,
      horario: ABIERTO_24H,
    });
    pRLejos = await crearPoi({
      nombre: `${prefijo} Ruta lejana`,
      categoriaId: catAtr,
      municipioId: munRutas,
      lat: 23.5,
      lng: -102.3,
      costo: 0,
      duracionVisitaMin: 60,
      horario: ABIERTO_24H,
    });
    pRInactivo = await crearPoi({
      nombre: `${prefijo} Ruta inactiva`,
      categoriaId: catArt,
      municipioId: munRutas,
      lat: 21.881,
      lng: -102.301,
      costo: 0,
      duracionVisitaMin: 60,
      horario: ABIERTO_24H,
      activo: false,
    });

    rA = await crearPoi({
      nombre: `${prefijo} Ruteo A`,
      categoriaId: catAtr,
      municipioId: munRuteo,
      lat: 21.88,
      lng: -102.3,
      costo: 0,
      duracionVisitaMin: 60,
      horario: ABIERTO_24H,
      puntuacionVisible: 5,
    });
    rB = await crearPoi({
      nombre: `${prefijo} Ruteo B`,
      categoriaId: catAtr,
      municipioId: munRuteo,
      lat: 21.9,
      lng: -102.3,
      costo: 0,
      duracionVisitaMin: 60,
      horario: ABIERTO_24H,
      puntuacionVisible: 4.5,
    });
    rC = await crearPoi({
      nombre: `${prefijo} Ruteo C`,
      categoriaId: catRest,
      municipioId: munRuteo,
      lat: 21.92,
      lng: -102.3,
      costo: 0,
      duracionVisitaMin: 60,
      horario: ABIERTO_24H,
      puntuacionVisible: 4.8,
    });

    // Matriz de prueba: el orden esperado es A → B → C (B es el más cercano).
    for (const perfil of ['auto', 'caminando'] as const) {
      const factor = perfil === 'auto' ? 1 : 6;
      const prefijoTrazo = perfil === 'auto' ? 'AUTO' : 'WALK';
      await sembrarTraslado(
        rA,
        rB,
        perfil,
        10_000,
        600 * factor,
        `${prefijoTrazo}-AB`,
      );
      await sembrarTraslado(
        rB,
        rA,
        perfil,
        10_000,
        600 * factor,
        `${prefijoTrazo}-BA`,
      );
      await sembrarTraslado(
        rB,
        rC,
        perfil,
        5_000,
        300 * factor,
        `${prefijoTrazo}-BC`,
      );
      await sembrarTraslado(
        rC,
        rB,
        perfil,
        5_000,
        300 * factor,
        `${prefijoTrazo}-CB`,
      );
      await sembrarTraslado(
        rA,
        rC,
        perfil,
        30_000,
        1_800 * factor,
        `${prefijoTrazo}-AC`,
      );
      await sembrarTraslado(
        rC,
        rA,
        perfil,
        30_000,
        1_800 * factor,
        `${prefijoTrazo}-CA`,
      );
    }

    // Trazo para GET /rutas/:id (perfil auto por defecto).
    await sembrarTraslado(pR1, pR2, 'auto', 11_000, 900, 'RUTA-12');

    await crearPoi({
      nombre: `${prefijo} Caro`,
      categoriaId: catRest,
      municipioId: munCaro,
      lat: 21.88,
      lng: -102.3,
      costo: 500,
      duracionVisitaMin: 60,
      horario: ABIERTO_24H,
      puntuacionVisible: 5,
    });

    await dataSource.query(
      `
        INSERT INTO poi (
          nombre, categoria_id, municipio_id, ubicacion, costo_promedio,
          duracion_visita_min, puntuacion_visible, activo
        )
        SELECT
          $1 || ' ' || serie,
          $2::smallint,
          $3::smallint,
          ST_SetSRID(
            ST_MakePoint(
              -102.3 + ((serie % 20) * 0.001),
              21.88 + (floor(serie / 20.0) * 0.001)
            ),
            4326
          ),
          (serie % 5) * 10,
          30,
          4,
          true
        FROM generate_series(1, 500) AS serie
      `,
      [prefijo, catAtr, munPerformance],
    );
    // OLA-4-B3: sin `poi.horario`, el horario abierto 24 h se siembra aparte.
    await dataSource.query(
      `INSERT INTO poi_horario (poi_id, dia_semana, orden, cerrado, abierto_24h)
       SELECT p.id, d.dia, 1, false, true
       FROM poi p CROSS JOIN (VALUES (1),(2),(3),(4),(5),(6),(7)) AS d(dia)
       WHERE p.municipio_id = $1::smallint`,
      [munPerformance],
    );

    // 300 POIs con matriz completa del perfil auto para medir p95 del generador.
    await dataSource.query(
      `
        INSERT INTO poi (
          nombre, categoria_id, municipio_id, ubicacion, costo_promedio,
          duracion_visita_min, puntuacion_visible, activo
        )
        SELECT
          $1 || ' PR ' || serie,
          $2::smallint,
          $3::smallint,
          ST_SetSRID(
            ST_MakePoint(
              -102.3 + ((serie % 20) * 0.002),
              21.88 + (floor(serie / 20.0) * 0.002)
            ),
            4326
          ),
          0,
          45,
          4,
          true
        FROM generate_series(1, 300) AS serie
      `,
      [prefijo, catAtr, munPerformanceRuteo],
    );
    await dataSource.query(
      `INSERT INTO poi_horario (poi_id, dia_semana, orden, cerrado, abierto_24h)
       SELECT p.id, d.dia, 1, false, true
       FROM poi p CROSS JOIN (VALUES (1),(2),(3),(4),(5),(6),(7)) AS d(dia)
       WHERE p.municipio_id = $1::smallint`,
      [munPerformanceRuteo],
    );

    await dataSource.query(
      `
        INSERT INTO traslado (
          origen_id, destino_id, perfil, distancia_m, duracion_s, proveedor,
          version_red, obsoleto, calculado_en
        )
        SELECT
          o.ficha_id,
          d.ficha_id,
          'auto',
          1_000 + (abs(hashtext(o.ficha_id::text || d.ficha_id::text)) % 4_000),
          round(
            (1_000 + (abs(hashtext(o.ficha_id::text || d.ficha_id::text)) % 4_000))
              / 40 * 3.6
          )::integer,
          'e2e',
          'e2e-ola3-b3',
          false,
          now()
        FROM poi o
        JOIN poi d ON d.municipio_id = o.municipio_id
        WHERE o.municipio_id = $1::smallint
          AND o.ficha_id <> d.ficha_id
      `,
      [munPerformanceRuteo],
    );
  });

  afterAll(async () => {
    await limpiar();
    if (app) {
      await app.close();
    }
  });

  describe('E-12 — generación', () => {
    it('genera un itinerario con origen servidor, sin persistirlo', async () => {
      const respuesta = await servidor
        .post('/itinerarios/generar')
        .set(cabecera(creador))
        .send({
          municipioId: munGeneracion,
          fecha: fechaDomingo,
          duracionHoras: 6,
          presupuestoMxn: 1000,
          intereses: [],
          ambiente: 'combinado',
          medioTransporte: 'auto',
        });

      expect(respuesta.status).toBe(200);
      propuesta = respuesta.body as ItinerarioPropuesta;
      expect(propuesta.origen).toBe('servidor');
      expect(propuesta.parametros).toMatchObject({
        ambiente: 'combinado',
        medioTransporte: 'auto',
        modoTransporte: 'auto',
      });
      expect(propuesta.dias).toHaveLength(1);
      expect(propuesta.dias[0].paradas.map((parada) => parada.poiId)).toEqual([
        pA,
        pB,
        pC,
      ]);
      expect(propuesta.dias[0].paradas.map((parada) => parada.poiId)).not.toContain(
        pCerrado,
      );
      expect(propuesta.dias[0].paradas.map((parada) => parada.poiId)).not.toContain(
        pD,
      );
      expect(propuesta.advertencias.map((item) => item.codigo)).toContain(
        'POI_CERRADO_OMITIDO',
      );
      expect(propuesta.costoTotalMxn).toBeCloseTo(480, 2);
      expect(propuesta.duracionTotalMin).toBe(317);
      expect(propuesta.distanciaTotalM).toBe(36_000);
      expect(propuesta.dias[0].paradas[1].traslado).toMatchObject({
        m: 18_000,
        km: 18,
        estimado: true,
      });
      expect(propuesta.desglose).toMatchObject({
        accesos: 50,
        comida: 250,
        compras: 0,
        hospedaje: 0,
        traslados: 180,
      });
      expect(
        await contar(
          'SELECT count(*)::int AS total FROM itinerario WHERE usuario_id = $1',
          [creador.id],
        ),
      ).toBe(0);
    });

    it('filtra por intereses', async () => {
      const respuesta = await servidor
        .post('/itinerarios/generar')
        .set(cabecera(creador))
        .send({
          municipioId: munGeneracion,
          fecha: fechaDomingo,
          duracionHoras: 4,
          presupuestoMxn: 1000,
          intereses: [slugRest],
        });

      expect(respuesta.status).toBe(200);
      const paradas = (respuesta.body as ItinerarioPropuesta).dias.flatMap(
        (dia) => dia.paradas,
      );
      expect(paradas.length).toBeGreaterThan(0);
      expect(paradas.every((parada) => parada.categoriaSlug === slugRest)).toBe(
        true,
      );
    });

    it('añade el hospedaje de una noche si cabe en el presupuesto', async () => {
      const respuesta = await servidor
        .post('/itinerarios/generar')
        .set(cabecera(creador))
        .send({
          municipioId: munGeneracion,
          fecha: fechaDomingo,
          duracionHoras: 6,
          presupuestoMxn: 1200,
          intereses: [],
          incluirHospedaje: true,
        });

      expect(respuesta.status).toBe(200);
      const cuerpo = respuesta.body as ItinerarioPropuesta;
      const paradas = cuerpo.dias[0].paradas;
      expect(paradas[paradas.length - 1].poiId).toBe(pHotel);
      expect(cuerpo.desglose.hospedaje).toBe(300);
      // La pernocta no consume el presupuesto de duración de actividades.
      expect(cuerpo.duracionTotalMin).toBe(317);
      expect(cuerpo.costoTotalMxn).toBeCloseTo(870.05, 2);
    });

    it('devuelve SIN_CANDIDATOS en un municipio sin POIs', async () => {
      const respuesta = await servidor
        .post('/itinerarios/generar')
        .set(cabecera(creador))
        .send({
          municipioId: munVacio,
          fecha: fechaDomingo,
          duracionHoras: 4,
          presupuestoMxn: 500,
          intereses: [],
        });

      expect(respuesta.status).toBe(200);
      const cuerpo = respuesta.body as ItinerarioPropuesta;
      expect(cuerpo.dias).toEqual([]);
      expect(cuerpo.advertencias.map((item) => item.codigo)).toContain(
        'SIN_CANDIDATOS',
      );
    });

    it('avisa cuando el presupuesto no alcanza', async () => {
      const respuesta = await servidor
        .post('/itinerarios/generar')
        .set(cabecera(creador))
        .send({
          municipioId: munCaro,
          fecha: fechaDomingo,
          duracionHoras: 4,
          presupuestoMxn: 100,
          intereses: [],
        });

      expect(respuesta.status).toBe(200);
      const cuerpo = respuesta.body as ItinerarioPropuesta;
      expect(cuerpo.dentroDePresupuesto).toBe(true);
      expect(cuerpo.costoTotalMxn).toBeLessThanOrEqual(100);
      expect(cuerpo.dias.flatMap((dia) => dia.paradas)).toHaveLength(0);
      expect(cuerpo.advertencias.map((item) => item.codigo)).toContain(
        'PRESUPUESTO_LIMITADO',
      );
    });

    it('divide en dos días si se permite', async () => {
      const respuesta = await servidor
        .post('/itinerarios/generar')
        .set(cabecera(creador))
        .send({
          municipioId: munGeneracion,
          fecha: fechaDomingo,
          duracionHoras: 8,
          presupuestoMxn: 1000,
          intereses: [],
          permitirDividirDias: true,
        });

      expect(respuesta.status).toBe(200);
      const cuerpo = respuesta.body as ItinerarioPropuesta;
      expect(cuerpo.dias).toHaveLength(2);
      expect(cuerpo.duracionTotalMin).toBeLessThanOrEqual(480);
      expect(cuerpo.dias.map((dia) => dia.paradas.length)).toEqual([2, 2]);
      expect(cuerpo.sugerencias.map((item) => item.tipo)).toContain(
        'DIVIDIR_DOS_DIAS',
      );
    });

    it('valida fecha, duración y municipio', async () => {
      const pasada = await servidor
        .post('/itinerarios/generar')
        .set(cabecera(creador))
        .send({
          municipioId: munGeneracion,
          fecha: '2020-01-01',
          duracionHoras: 4,
          presupuestoMxn: 500,
          intereses: [],
        });
      const duracion = await servidor
        .post('/itinerarios/generar')
        .set(cabecera(creador))
        .send({
          municipioId: munGeneracion,
          fecha: fechaDomingo,
          duracionHoras: 15,
          presupuestoMxn: 500,
          intereses: [],
        });
      const municipio = await servidor
        .post('/itinerarios/generar')
        .set(cabecera(creador))
        .send({
          municipioId: 999999,
          fecha: fechaDomingo,
          duracionHoras: 4,
          presupuestoMxn: 500,
          intereses: [],
        });

      expect(pasada.status).toBe(400);
      expect(pasada.body.codigo).toBe('DATOS_INVALIDOS');
      expect(duracion.status).toBe(400);
      expect(municipio.status).toBe(400);
    });

    it('genera con 500 POIs en menos de 3 s', async () => {
      const inicio = Date.now();
      const respuesta = await servidor
        .post('/itinerarios/generar')
        .set(cabecera(creador))
        .send({
          municipioId: munPerformance,
          fecha: fechaDomingo,
          duracionHoras: 8,
          presupuestoMxn: 100000,
          intereses: [],
        });
      const transcurrido = Date.now() - inicio;

      expect(respuesta.status).toBe(200);
      expect((respuesta.body as ItinerarioPropuesta).dias.length).toBeGreaterThan(
        0,
      );
      expect(transcurrido).toBeLessThan(3000);
    });
  });

  describe('OLA-3-B3 — matriz de traslados y modo de transporte', () => {
    let propuestaAuto: ItinerarioPropuesta;
    let propuestaCaminando: ItinerarioPropuesta;

    function generar(modo: 'auto' | 'caminando') {
      return servidor
        .post('/itinerarios/generar')
        .set(cabecera(creador))
        .send({
          municipioId: munRuteo,
          fecha: fechaDomingo,
          duracionHoras: 6,
          presupuestoMxn: 1000,
          intereses: [],
          modoTransporte: modo,
        });
    }

    it('auto y caminando usan la misma matriz con tiempos y costo distintos', async () => {
      const auto = await generar('auto');
      const caminando = await generar('caminando');
      expect(auto.status).toBe(200);
      expect(caminando.status).toBe(200);
      propuestaAuto = auto.body as ItinerarioPropuesta;
      propuestaCaminando = caminando.body as ItinerarioPropuesta;

      expect(propuestaAuto.parametros.modoTransporte).toBe('auto');
      expect(propuestaCaminando.parametros.modoTransporte).toBe('caminando');
      expect(propuestaAuto.dias[0].paradas.map((p) => p.poiId)).toEqual([
        rA,
        rB,
        rC,
      ]);
      expect(propuestaCaminando.dias[0].paradas.map((p) => p.poiId)).toEqual([
        rA,
        rB,
        rC,
      ]);

      expect(propuestaAuto.distanciaTotalM).toBe(15_000);
      expect(propuestaCaminando.distanciaTotalM).toBe(15_000);
      expect(propuestaAuto.dias[0].paradas[1].traslado).toMatchObject({
        m: 10_000,
        min: 12,
        costoMxn: 50,
        estimado: false,
        polyline: 'AUTO-AB',
      });
      expect(propuestaAuto.dias[0].paradas[2].traslado).toMatchObject({
        m: 5_000,
        min: 6,
        costoMxn: 25,
        estimado: false,
        polyline: 'AUTO-BC',
      });
      expect(propuestaCaminando.dias[0].paradas[1].traslado).toMatchObject({
        m: 10_000,
        min: 69,
        costoMxn: 0,
        estimado: false,
      });

      expect(propuestaAuto.costoTotalMxn).toBe(75);
      expect(propuestaAuto.desglose.traslados).toBe(75);
      expect(propuestaCaminando.costoTotalMxn).toBe(0);
      expect(propuestaCaminando.desglose.traslados).toBe(0);
      expect(propuestaCaminando.duracionTotalMin).toBeGreaterThan(
        propuestaAuto.duracionTotalMin,
      );
      expect(propuestaAuto.duracionTotalMin).toBe(227);
      expect(propuestaCaminando.duracionTotalMin).toBe(314);
    });

    it('guarda las columnas nuevas y devuelve la polyline al leer', async () => {
      const opId = randomUUID();
      const guardado = await servidor
        .post('/itinerarios')
        .set(cabecera(creador))
        .send({ opId, titulo: 'Ruteo auto', propuesta: propuestaAuto });
      expect(guardado.status).toBe(201);
      const itinerario = guardado.body as ItinerarioGuardado;
      expect(itinerario.distanciaTotalM).toBe(15_000);
      expect(itinerario.parametros.modoTransporte).toBe('auto');
      expect(itinerario.dias[0].paradas[1].traslado?.polyline).toBe('AUTO-AB');

      const leido = await servidor
        .get(`/itinerarios/${itinerario.id}`)
        .set(cabecera(creador));
      expect(leido.status).toBe(200);
      expect(
        (leido.body as ItinerarioGuardado).dias[0].paradas[1].traslado
          ?.polyline,
      ).toBe('AUTO-AB');

      const columnas = await dataSource.query<
        Array<{
          modo_transporte: string;
          distancia_total_m: number;
          num_dias: number;
          origen: string;
          generado_por: string;
          hora_inicio: string;
        }>
      >(
        `
          SELECT
            modo_transporte, distancia_total_m, num_dias, origen,
            generado_por, hora_inicio::text AS hora_inicio
          FROM itinerario
          WHERE id = $1::uuid
        `,
        [itinerario.id],
      );
      expect(columnas[0]).toMatchObject({
        modo_transporte: 'auto',
        distancia_total_m: 15_000,
        num_dias: 1,
        origen: 'generador',
        generado_por: 'servidor',
        hora_inicio: '09:00:00',
      });

      const paradas = await dataSource.query<
        Array<{
          traslado_m: number | null;
          traslado_polyline: string | null;
          salida: string;
        }>
      >(
        `
          SELECT traslado_m, traslado_polyline, salida::text AS salida
          FROM itinerario_parada
          WHERE itinerario_id = $1::uuid
          ORDER BY orden
        `,
        [itinerario.id],
      );
      expect(paradas.map((parada) => parada.traslado_m)).toEqual([
        null,
        10_000,
        5_000,
      ]);
      expect(paradas[1].traslado_polyline).toBe('AUTO-AB');
      expect(paradas[1].salida).toBe('11:22:00');
    });

    it('no llama a Valhalla al generar', async () => {
      const matriz = jest
        .spyOn(ValhallaClient.prototype, 'matriz')
        .mockRejectedValue(new Error('Valhalla no debe usarse en la petición'));
      const ruta = jest
        .spyOn(ValhallaClient.prototype, 'ruta')
        .mockRejectedValue(new Error('Valhalla no debe usarse en la petición'));
      try {
        const respuesta = await generar('auto');
        expect(respuesta.status).toBe(200);
        expect(matriz).not.toHaveBeenCalled();
        expect(ruta).not.toHaveBeenCalled();
      } finally {
        matriz.mockRestore();
        ruta.mockRestore();
      }
    });

    it('genera con 300 POIs y matriz precargada con p95 menor a 3 s', async () => {
      const tiempos: number[] = [];
      for (let intento = 0; intento < 5; intento += 1) {
        const inicio = Date.now();
        const respuesta = await servidor
          .post('/itinerarios/generar')
          .set(cabecera(creador))
          .send({
            municipioId: munPerformanceRuteo,
            fecha: fechaDomingo,
            duracionHoras: 8,
            presupuestoMxn: 100_000,
            intereses: [],
            modoTransporte: 'auto',
          });
        tiempos.push(Date.now() - inicio);
        expect(respuesta.status).toBe(200);
        expect(
          (respuesta.body as ItinerarioPropuesta).dias.length,
        ).toBeGreaterThan(0);
      }
      const ordenados = [...tiempos].sort((a, b) => a - b);
      const p95 = ordenados[Math.ceil(ordenados.length * 0.95) - 1];
      expect(p95).toBeLessThan(3000);
    });
  });

  describe('E-13/E-14 — guardado y consulta', () => {
    it('guarda de forma idempotente por opId', async () => {
      const opId = randomUUID();
      const primera = await servidor
        .post('/itinerarios')
        .set(cabecera(creador))
        .send({ opId, titulo: 'Mi itinerario', propuesta });

      expect(primera.status).toBe(201);
      itinerarioGuardado = primera.body as ItinerarioGuardado;
      expect(itinerarioGuardado.id).toBeDefined();
      expect(itinerarioGuardado.dias).toHaveLength(1);
      expect(itinerarioGuardado.parametros.municipioId).toBe(munGeneracion);

      const repetida = await servidor
        .post('/itinerarios')
        .set(cabecera(creador))
        .send({ opId, titulo: 'Mi itinerario', propuesta });
      expect(repetida.status).toBe(200);
      expect((repetida.body as ItinerarioGuardado).id).toBe(
        itinerarioGuardado.id,
      );

      expect(
        await contar(
          'SELECT count(*)::int AS total FROM itinerario WHERE usuario_id = $1 AND op_id = $2',
          [creador.id, opId],
        ),
      ).toBe(1);
    });

    it('lista y consulta solo los itinerarios propios', async () => {
      const lista = await servidor
        .get('/itinerarios')
        .set(cabecera(creador));
      expect(lista.status).toBe(200);
      expect(
        (lista.body as { data: ItinerarioGuardado[] }).data.map(
          (item) => item.id,
        ),
      ).toContain(itinerarioGuardado.id);

      const propio = await servidor
        .get(`/itinerarios/${itinerarioGuardado.id}`)
        .set(cabecera(creador));
      expect(propio.status).toBe(200);

      const ajeno = await servidor
        .get(`/itinerarios/${itinerarioGuardado.id}`)
        .set(cabecera(explorador));
      expect(ajeno.status).toBe(404);
      expect(ajeno.body.codigo).toBe('NO_ENCONTRADO');
    });

    it('rechaza propuestas con totales inconsistentes o POIs inexistentes', async () => {
      const inconsistente = await servidor
        .post('/itinerarios')
        .set(cabecera(creador))
        .send({
          opId: randomUUID(),
          propuesta: {
            ...propuesta,
            costoTotalMxn: propuesta.costoTotalMxn + 100,
          },
        });
      expect(inconsistente.status).toBe(400);
      expect(inconsistente.body.codigo).toBe('DATOS_INVALIDOS');

      const inexistente = await servidor
        .post('/itinerarios')
        .set(cabecera(creador))
        .send({
          opId: randomUUID(),
          propuesta: {
            ...propuesta,
            dias: [
              {
                ...propuesta.dias[0],
                paradas: [
                  {
                    ...propuesta.dias[0].paradas[0],
                    poiId: randomUUID(),
                  },
                  ...propuesta.dias[0].paradas.slice(1),
                ],
              },
            ],
          },
        });
      expect(inexistente.status).toBe(400);
    });

    it('elimina en baja lógica y de forma idempotente', async () => {
      const ajeno = await servidor
        .delete(`/itinerarios/${itinerarioGuardado.id}`)
        .set(cabecera(explorador));
      expect(ajeno.status).toBe(404);

      const primera = await servidor
        .delete(`/itinerarios/${itinerarioGuardado.id}`)
        .set(cabecera(creador));
      expect(primera.status).toBe(204);

      const repetida = await servidor
        .delete(`/itinerarios/${itinerarioGuardado.id}`)
        .set(cabecera(creador));
      expect(repetida.status).toBe(204);

      const despues = await servidor
        .get(`/itinerarios/${itinerarioGuardado.id}`)
        .set(cabecera(creador));
      expect(despues.status).toBe(404);
    });
  });

  describe('E-16/E-17/E-18 — ciclo de vida de rutas', () => {
    it('un explorador no puede crear rutas', async () => {
      const respuesta = await crearRuta(explorador, {
        titulo: `${prefijo} No permitida`,
        municipioId: munRutas,
        paradas: [
          { poiId: pR1, orden: 1, duracionVisitaMin: 60 },
          { poiId: pR2, orden: 2, duracionVisitaMin: 60 },
        ],
      });
      expect(respuesta.status).toBe(403);
    });

    it('crea un borrador comunitario y otro original con el admin', async () => {
      const respuesta = await crearRuta(creador, {
        titulo: `${prefijo} Ruta comunitaria`,
        descripcion: 'Dos paradas de prueba.',
        municipioId: munRutas,
        paradas: [
          { poiId: pR1, orden: 1, duracionVisitaMin: 60 },
          { poiId: pR2, orden: 2, duracionVisitaMin: 90 },
        ],
      });
      expect(respuesta.status).toBe(201);
      const ruta = respuesta.body as Ruta;
      expect(ruta.tipo).toBe(TipoRuta.Comunitaria);
      expect(ruta.estado).toBe(EstadoRuta.Borrador);
      expect(ruta.autor.id).toBe(creador.id);
      expect(ruta.costoEstimado).toBeGreaterThan(0);
      expect(ruta.paradas[0]).toMatchObject({
        poiId: pR1,
        nombre: `${prefijo} Ruta 1`,
        categoriaSlug: slugAtr,
      });

      const original = await crearRuta(admin, {
        titulo: `${prefijo} Ruta original`,
        municipioId: munRutas,
        paradas: [
          { poiId: pR1, orden: 1, duracionVisitaMin: 60 },
          { poiId: pR2, orden: 2, duracionVisitaMin: 60 },
        ],
      });
      expect(original.status).toBe(201);
      expect((original.body as Ruta).tipo).toBe(TipoRuta.Original);

      rutaPublicada = ruta;
    });

    it('rechaza paradas inválidas y POIs repetidos', async () => {
      const una = await crearRuta(creador, {
        titulo: `${prefijo} Una parada`,
        municipioId: munRutas,
        paradas: [{ poiId: pR1, orden: 1, duracionVisitaMin: 60 }],
      });
      const repetida = await crearRuta(creador, {
        titulo: `${prefijo} Repetida`,
        municipioId: munRutas,
        paradas: [
          { poiId: pR1, orden: 1, duracionVisitaMin: 60 },
          { poiId: pR1, orden: 2, duracionVisitaMin: 60 },
        ],
      });
      const desordenada = await crearRuta(creador, {
        titulo: `${prefijo} Desordenada`,
        municipioId: munRutas,
        paradas: [
          { poiId: pR1, orden: 1, duracionVisitaMin: 60 },
          { poiId: pR2, orden: 3, duracionVisitaMin: 60 },
        ],
      });

      expect(una.status).toBe(400);
      expect(repetida.status).toBe(400);
      expect(desordenada.status).toBe(400);
    });

    it('solo el dueño o admin edita un borrador', async () => {
      const editada = await servidor
        .patch(`/rutas/${rutaPublicada.id}`)
        .set(cabecera(creador))
        .send({ titulo: `${prefijo} Ruta comunitaria editada` });
      expect(editada.status).toBe(200);
      expect((editada.body as Ruta).titulo).toContain('editada');

      const ajena = await servidor
        .patch(`/rutas/${rutaPublicada.id}`)
        .set(cabecera(otro))
        .send({ titulo: `${prefijo} Intruso` });
      expect(ajena.status).toBe(404);
    });

    it('rechaza publicar rutas con distancia excesiva o POIs inactivos', async () => {
      const lejana = await crearRuta(creador, {
        titulo: `${prefijo} Ruta lejana`,
        municipioId: munRutas,
        paradas: [
          { poiId: pR1, orden: 1, duracionVisitaMin: 60 },
          { poiId: pRLejos, orden: 2, duracionVisitaMin: 60 },
        ],
      });
      const publicarLejana = await servidor
        .post(`/rutas/${(lejana.body as Ruta).id}/publicar`)
        .set(cabecera(creador));
      expect(publicarLejana.status).toBe(400);
      expect(publicarLejana.body.codigo).toBe('RUTA_INVALIDA');
      expect(publicarLejana.body.detalles.length).toBeGreaterThan(0);

      const inactiva = await crearRuta(creador, {
        titulo: `${prefijo} Ruta inactiva`,
        municipioId: munRutas,
        paradas: [
          { poiId: pR1, orden: 1, duracionVisitaMin: 60 },
          { poiId: pRInactivo, orden: 2, duracionVisitaMin: 60 },
        ],
      });
      const publicarInactiva = await servidor
        .post(`/rutas/${(inactiva.body as Ruta).id}/publicar`)
        .set(cabecera(creador));
      expect(publicarInactiva.status).toBe(400);
      expect(publicarInactiva.body.codigo).toBe('RUTA_INVALIDA');
    });

    it('publica en una transición y emite el evento tras el commit', async () => {
      const publicada = await servidor
        .post(`/rutas/${rutaPublicada.id}/publicar`)
        .set(cabecera(creador));

      expect(publicada.status).toBe(200);
      const ruta = publicada.body as Ruta;
      expect(ruta.estado).toBe(EstadoRuta.Publicada);
      expect(ruta.publicadaEn).toBeDefined();
      expect(publicadas.some((evento) => evento.rutaId === ruta.id)).toBe(true);

      const editar = await servidor
        .patch(`/rutas/${ruta.id}`)
        .set(cabecera(creador))
        .send({ titulo: `${prefijo} Ya publicada` });
      expect(editar.status).toBe(409);
      expect(editar.body.codigo).toBe('ESTADO_INVALIDO');
    });

    it('lista solo publicadas y oculta borradores ajenos', async () => {
      const lista = await servidor
        .get(`/rutas?municipioId=${munRutas}`)
        .set(cabecera(explorador));
      expect(lista.status).toBe(200);
      const datos = (lista.body as { data: Ruta[] }).data;
      expect(datos.map((ruta) => ruta.id)).toContain(rutaPublicada.id);
      expect(datos.every((ruta) => ruta.estado === EstadoRuta.Publicada)).toBe(
        true,
      );

      const publica = await servidor
        .get(`/rutas/${rutaPublicada.id}`)
        .set(cabecera(explorador));
      expect(publica.status).toBe(200);

      const borradorAjeno = await crearRuta(admin, {
        titulo: `${prefijo} Borrador ajeno`,
        municipioId: munRutas,
        paradas: [
          { poiId: pR1, orden: 1, duracionVisitaMin: 60 },
          { poiId: pR2, orden: 2, duracionVisitaMin: 60 },
        ],
      });
      const oculto = await servidor
        .get(`/rutas/${(borradorAjeno.body as Ruta).id}`)
        .set(cabecera(explorador));
      expect(oculto.status).toBe(404);
    });
  });

  describe('E-19 — copiar ruta e itinerarios', () => {
    it('crea un itinerario desde la ruta y cuenta usos una vez por usuario', async () => {
      const usosIniciales = await contar(
        'SELECT usos AS total FROM ruta WHERE id = $1',
        [rutaPublicada.id],
      );
      const opIdPrimero = randomUUID();

      const primero = await servidor
        .post(`/rutas/${rutaPublicada.id}/copiar`)
        .set(cabecera(explorador))
        .send({
          opId: opIdPrimero,
          fecha: fechaDomingo,
          horaInicio: '09:00',
        });
      expect(primero.status).toBe(201);
      const itinerario = primero.body as ItinerarioGuardado;
      expect(itinerario.origenRutaId).toBe(rutaPublicada.id);
      expect(itinerario.dias[0].paradas.map((parada) => parada.poiId)).toEqual([
        pR1,
        pR2,
      ]);
      expect(itinerario.dentroDePresupuesto).toBe(true);
      expect(itinerario.parametros.modoTransporte).toBe('auto');
      expect(itinerario.distanciaTotalM).toBeGreaterThan(0);
      expect(
        itinerario.dias[0].paradas[1].traslado?.estimado,
      ).toBe(true);

      expect(
        await contar('SELECT usos AS total FROM ruta WHERE id = $1', [
          rutaPublicada.id,
        ]),
      ).toBe(usosIniciales + 1);
      expect(
        usadas.filter(
          (evento) => evento.rutaId === rutaPublicada.id,
        ),
      ).toHaveLength(1);

      const repetido = await servidor
        .post(`/rutas/${rutaPublicada.id}/copiar`)
        .set(cabecera(explorador))
        .send({
          opId: opIdPrimero,
          fecha: fechaDomingo,
        });
      expect(repetido.status).toBe(201);
      expect((repetido.body as ItinerarioGuardado).id).toBe(itinerario.id);

      const mismoUsuario = await servidor
        .post(`/rutas/${rutaPublicada.id}/copiar`)
        .set(cabecera(explorador))
        .send({
          opId: randomUUID(),
          fecha: fechaDomingo,
        });
      expect(mismoUsuario.status).toBe(201);
      expect(
        await contar('SELECT usos AS total FROM ruta WHERE id = $1', [
          rutaPublicada.id,
        ]),
      ).toBe(usosIniciales + 1);
      expect(
        usadas.filter((evento) => evento.rutaId === rutaPublicada.id),
      ).toHaveLength(1);

      const otroUsuario = await servidor
        .post(`/rutas/${rutaPublicada.id}/copiar`)
        .set(cabecera(otro))
        .send({
          opId: randomUUID(),
          fecha: fechaDomingo,
        });
      expect(otroUsuario.status).toBe(201);
      expect(
        await contar('SELECT usos AS total FROM ruta WHERE id = $1', [
          rutaPublicada.id,
        ]),
      ).toBe(usosIniciales + 2);
      expect(
        usadas.filter((evento) => evento.rutaId === rutaPublicada.id),
      ).toHaveLength(2);
    });

    it('incluye el trazo por parada en GET /rutas/:id', async () => {
      const respuesta = await servidor
        .get(`/rutas/${rutaPublicada.id}`)
        .set(cabecera(creador));
      expect(respuesta.status).toBe(200);
      const ruta = respuesta.body as Ruta;
      expect(ruta.paradas[0].polyline).toBeNull();
      expect(ruta.paradas[1].polyline).toBe('RUTA-12');
    });

    it('no copia rutas en borrador', async () => {
      const borrador = await crearRuta(creador, {
        titulo: `${prefijo} Borrador no copiable`,
        municipioId: munRutas,
        paradas: [
          { poiId: pR1, orden: 1, duracionVisitaMin: 60 },
          { poiId: pR2, orden: 2, duracionVisitaMin: 60 },
        ],
      });
      const respuesta = await servidor
        .post(`/rutas/${(borrador.body as Ruta).id}/copiar`)
        .set(cabecera(explorador))
        .send({
          opId: randomUUID(),
          fecha: fechaDomingo,
        });
      expect(respuesta.status).toBe(404);
    });
  });

  describe('paridad y contrato', () => {
    it('la distancia del núcleo y PostGIS difieren menos del 1 %', async () => {
      const rutas = app.get(RutaRepository);
      const [postgis] = await rutas.distanciasConsecutivas([pR1, pR2]);
      const filas = await dataSource.query<
        Array<{ lat: number; lng: number }>
      >(
        'SELECT ST_Y(ubicacion) AS lat, ST_X(ubicacion) AS lng FROM poi WHERE id = ANY($1::uuid[]) ORDER BY id',
        [[pR1, pR2]],
      );
      // El orden de la consulta no garantiza el de entrada: se buscan por id.
      const porId = new Map(
        (
          await dataSource.query<
            Array<{ id: string; lat: number; lng: number }>
          >(
            'SELECT id, ST_Y(ubicacion) AS lat, ST_X(ubicacion) AS lng FROM poi WHERE id = ANY($1::uuid[])',
            [[pR1, pR2]],
          )
        ).map((fila) => [fila.id, fila]),
      );
      const a = porId.get(pR1);
      const b = porId.get(pR2);
      expect(a).toBeDefined();
      expect(b).toBeDefined();
      const nucleo = haversineMetros(
        { lat: a!.lat, lng: a!.lng },
        { lat: b!.lat, lng: b!.lng },
      );
      expect(Math.abs(nucleo - postgis) / postgis).toBeLessThan(0.01);
      expect(filas.length).toBe(2);
    });

    it('documenta E-12…E-19 en Swagger', () => {
      const documento = SwaggerModule.createDocument(
        app,
        new DocumentBuilder().build(),
      );
      for (const ruta of [
        '/itinerarios/generar',
        '/itinerarios',
        '/itinerarios/{id}',
        '/rutas',
        '/rutas/{id}',
        '/rutas/{id}/publicar',
        '/rutas/{id}/copiar',
      ]) {
        expect(documento.paths[ruta]).toBeDefined();
      }
    });
  });
});
