import { INestApplication, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type {
  CategoriaPublica,
  Horario,
  MunicipioPublico,
  PoiDelta,
  PoiDetalle,
  PoiResumen,
  RespuestaAuth,
  RespuestaPaginada,
} from '@trekko/contracts';
import { DataSource } from 'typeorm';
import {
  CatalogoService,
  EVENTO_SUSCRIPCION_ACTIVADA,
  EVENTO_SUSCRIPCION_VENCIDA,
} from '../src/modules/catalogo';
import { cliente, crearAppPruebas } from './crear-app';

/**
 * BACK-03 — Catálogo y POIs (E-08…E-11).
 *
 * Datos propios con prefijo `[E2E-CAT-<runId>]` para no depender de los seeds
 * ni de otras suites, y limpieza en `afterAll`. Incluye las pruebas exigidas:
 * cercanía/orden/radio/filtros, inyección, validación, delta con inactivos,
 * ficha, catálogos, eventos de suscripción, rendimiento con 5 000 POIs y uso
 * del índice geográfico.
 */

const PASSWORD = 'Clave-E2E-Catalogo-123';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const TODO_EL_DIA: Horario = {
  lun: [['00:00', '24:00']],
  mar: [['00:00', '24:00']],
  mie: [['00:00', '24:00']],
  jue: [['00:00', '24:00']],
  vie: [['00:00', '24:00']],
  sab: [['00:00', '24:00']],
  dom: [['00:00', '24:00']],
};

const LUNES_9_18: Horario = {
  lun: [['09:00', '18:00']],
  mar: [],
  mie: [],
  jue: [],
  vie: [],
  sab: [],
  dom: [],
};

const MARTES_9_18_CON_FERIADO: Horario = {
  lun: [],
  mar: [['09:00', '18:00']],
  mie: [],
  jue: [],
  vie: [],
  sab: [],
  dom: [],
  excepciones: { '2026-11-24': [] },
};

interface DatosPoi {
  etiqueta: string;
  categoriaId: number;
  dLat: number;
  dLng: number;
  costo: number;
  horario: Horario;
  activo?: boolean;
  negocioId?: string | null;
  contacto?: Record<string, string>;
  fotos?: string[];
}

describe('BACK-03 — catálogo y POIs', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let servidor: ReturnType<typeof cliente>;
  let autorizacion: string;

  const runId = String(Date.now());
  const prefijo = `[E2E-CAT-${runId}]`;
  const correo = `catalogo-e2e-${runId}@trekko.test`;
  const slugCategoria = `e2e-cat-${runId}`;
  const slugOtraCategoria = `e2e-otra-${runId}`;
  const slugPerf = `e2e-perf-${runId}`;
  const claveMunicipio = `e2e-mun-${runId}`;
  const centro = { lat: 21.88, lng: -102.3 };

  let categoriaId = 0;
  let otraCategoriaId = 0;
  let perfCategoriaId = 0;
  let municipioId = 0;
  let negocioId = '';
  let poiAlfa = '';
  let poiBeta = '';
  let poiCerrado = '';
  let poiExcepcion = '';
  let poiLejos = '';
  let poiInactivo = '';
  let poiContactoNegocio = '';
  let poiSinContacto = '';
  // OLA-2-B3: prestador de prueba compartido por los servicios/actividades.
  let prestadorB3 = '';

  const baseDelta = new Date(Date.now() - 60_000).toISOString();
  const futuroDelta = new Date(Date.now() + 60 * 60_000).toISOString();

  /**
   * OLA-4-B3: `poi.horario`, `poi.fotos` y `poi.contacto` ya no existen. La
   * prueba escribe las columnas de contacto y las tablas normalizadas, igual
   * que la API.
   */
  async function insertarPoi(datos: DatosPoi): Promise<string> {
    const contacto = datos.contacto ?? {
      telefono: '+520000000000',
      whatsapp: '+520000000000',
    };
    const filas = await dataSource.query<Array<{ id: string }>>(
      `
        INSERT INTO poi (
          nombre, descripcion, categoria_id, municipio_id, ubicacion, direccion,
          costo_promedio, duracion_visita_min, telefono, whatsapp,
          negocio_id, destacado, punto_seguro, activo
        )
        VALUES (
          $1, $2, $3, $4,
          ST_SetSRID(ST_MakePoint($6, $5), 4326),
          $7, $8, $9, $10, $11,
          $12::uuid, false, true, $13
        )
        RETURNING id
      `,
      [
        `${prefijo} ${datos.etiqueta}`,
        `Dato de prueba BACK-03 (${datos.etiqueta}).`,
        datos.categoriaId,
        municipioId,
        centro.lat + datos.dLat,
        centro.lng + datos.dLng,
        `Calle E2E ${datos.etiqueta}`,
        datos.costo,
        90,
        contacto.telefono ?? null,
        contacto.whatsapp ?? null,
        datos.negocioId ?? null,
        datos.activo ?? true,
      ],
    );

    const id = filas[0]?.id ?? '';
    await normalizarHorario(id, datos.horario);
    await insertarFotos(id, datos.fotos ?? ['https://ejemplo.mx/foto.jpg']);
    return id;
  }

  async function normalizarHorario(poiId: string, horario: Horario): Promise<void> {
    const dias: Array<[keyof Horario, number]> = [
      ['lun', 1],
      ['mar', 2],
      ['mie', 3],
      ['jue', 4],
      ['vie', 5],
      ['sab', 6],
      ['dom', 7],
    ];
    for (const [clave, dia] of dias) {
      const rangos = horario[clave] as [string, string][];
      if (!Array.isArray(rangos) || rangos.length === 0) {
        await dataSource.query(
          `INSERT INTO poi_horario (poi_id, dia_semana, orden, cerrado, abierto_24h)
           VALUES ($1::uuid, $2::smallint, 1, true, false)`,
          [poiId, dia],
        );
        continue;
      }
      let orden = 1;
      for (const rango of rangos) {
        const abierto24h = rango[0] === '00:00' && rango[1] === '24:00';
        await dataSource.query(
          `INSERT INTO poi_horario (
             poi_id, dia_semana, orden, cerrado, abierto_24h, abre, cierra
           ) VALUES ($1::uuid, $2::smallint, $3::smallint, false, $4, $5::time, $6::time)`,
          [poiId, dia, orden, abierto24h, abierto24h ? null : rango[0], abierto24h ? null : rango[1]],
        );
        orden += 1;
      }
    }

    const excepciones = horario.excepciones ?? {};
    for (const [fecha, rangos] of Object.entries(excepciones)) {
      if (!Array.isArray(rangos) || rangos.length === 0) {
        await dataSource.query(
          `INSERT INTO poi_horario_excepcion (poi_id, fecha, cerrado, abierto_24h)
           VALUES ($1::uuid, $2::date, true, false)`,
          [poiId, fecha],
        );
        continue;
      }
      for (const rango of rangos) {
        await dataSource.query(
          `INSERT INTO poi_horario_excepcion (
             poi_id, fecha, cerrado, abierto_24h, abre, cierra
           ) VALUES ($1::uuid, $2::date, false, false, $3::time, $4::time)`,
          [poiId, fecha, rango[0], rango[1]],
        );
      }
    }
  }

  async function insertarFotos(poiId: string, fotos: string[]): Promise<void> {
    let orden = 0;
    for (const url of fotos) {
      if (url.trim().length === 0) continue;
      await dataSource.query(
        `INSERT INTO media (poi_id, ficha_id, url, orden, es_portada)
         VALUES ($1::uuid, $1::uuid, $2, $3::smallint, $4)`,
        [poiId, url, orden, orden === 0],
      );
      orden += 1;
    }
  }

  function cercanos(
    query: Record<string, string | number>,
  ): ReturnType<ReturnType<typeof cliente>['get']> {
    return servidor.get('/pois/cercanos').set('Authorization', autorizacion).query(query);
  }

  beforeAll(async () => {
    app = await crearAppPruebas();
    dataSource = app.get(DataSource);
    await dataSource.runMigrations();
    servidor = cliente(app);

    // Restos de una corrida anterior con el mismo prefijo (por si falló).
    await dataSource.query('DELETE FROM poi WHERE nombre LIKE $1', [`${prefijo}%`]);

    const categoria = await dataSource.query<Array<{ id: number }>>(
      `
        INSERT INTO categoria (slug, nombre, tipo_gasto)
        VALUES ($1, $2, 'comida')
        RETURNING id
      `,
      [slugCategoria, `${prefijo} Categoría principal`],
    );
    categoriaId = categoria[0]?.id ?? 0;

    const otra = await dataSource.query<Array<{ id: number }>>(
      `
        INSERT INTO categoria (slug, nombre, tipo_gasto)
        VALUES ($1, $2, 'compra')
        RETURNING id
      `,
      [slugOtraCategoria, `${prefijo} Categoría secundaria`],
    );
    otraCategoriaId = otra[0]?.id ?? 0;

    const perf = await dataSource.query<Array<{ id: number }>>(
      `
        INSERT INTO categoria (slug, nombre, tipo_gasto)
        VALUES ($1, $2, 'otro')
        RETURNING id
      `,
      [slugPerf, `${prefijo} Rendimiento`],
    );
    perfCategoriaId = perf[0]?.id ?? 0;

    const municipio = await dataSource.query<Array<{ id: number }>>(
      `
        INSERT INTO municipio (clave, nombre, es_pueblo_magico, centroide)
        VALUES ($1, $2, false, ST_SetSRID(ST_MakePoint($3, $4), 4326))
        RETURNING id
      `,
      [claveMunicipio, `${prefijo} Municipio`, centro.lng, centro.lat],
    );
    municipioId = municipio[0]?.id ?? 0;

    const negocio = await dataSource.query<Array<{ id: string }>>(
      `
        INSERT INTO negocio (nombre, categoria_id, contacto, verificado)
        VALUES ($1, $2, '{}'::jsonb, false)
        RETURNING id
      `,
      [`${prefijo} Negocio`, categoriaId],
    );
    negocioId = negocio[0]?.id ?? '';

    poiAlfa = await insertarPoi({
      etiqueta: 'Alfa',
      categoriaId,
      dLat: 0.001,
      dLng: 0.001,
      costo: 100,
      horario: TODO_EL_DIA,
    });

    poiBeta = await insertarPoi({
      etiqueta: 'Beta',
      categoriaId,
      dLat: 0.003,
      dLng: 0.002,
      costo: 250,
      horario: TODO_EL_DIA,
      negocioId,
    });

    poiCerrado = await insertarPoi({
      etiqueta: 'Cerrado',
      categoriaId,
      dLat: 0.002,
      dLng: -0.002,
      costo: 300,
      horario: LUNES_9_18,
      fotos: [],
    });

    poiExcepcion = await insertarPoi({
      etiqueta: 'Excepcion',
      categoriaId: otraCategoriaId,
      dLat: -0.002,
      dLng: 0.001,
      costo: 50,
      horario: MARTES_9_18_CON_FERIADO,
    });

    poiLejos = await insertarPoi({
      etiqueta: 'Lejos',
      categoriaId: otraCategoriaId,
      dLat: 0.05,
      dLng: 0.05,
      costo: 80,
      horario: TODO_EL_DIA,
    });

    poiInactivo = await insertarPoi({
      etiqueta: 'Inactivo',
      categoriaId,
      dLat: 0.0005,
      dLng: 0.0005,
      costo: 10,
      horario: TODO_EL_DIA,
      activo: false,
    });

    poiContactoNegocio = await insertarPoi({
      etiqueta: 'ContactoNegocio',
      categoriaId,
      dLat: 0.004,
      dLng: -0.001,
      costo: 500,
      horario: TODO_EL_DIA,
      contacto: {},
      negocioId,
      fotos: [],
    });

    poiSinContacto = await insertarPoi({
      etiqueta: 'SinContacto',
      categoriaId,
      dLat: 0.0045,
      dLng: 0.0005,
      costo: 500,
      horario: TODO_EL_DIA,
      contacto: {},
      fotos: [],
    });

    await dataSource.query(
      'UPDATE negocio SET contacto = $2::jsonb WHERE id = $1::uuid',
      [negocioId, JSON.stringify({ telefono: '+524491112233', whatsapp: '+524491112233' })],
    );

    const registro = await servidor.post('/auth/register').send({
      nombre: 'Catálogo E2E',
      correo,
      password: PASSWORD,
      aceptaAviso: true,
    });
    expect(registro.status).toBe(201);
    autorizacion = `Bearer ${(registro.body as RespuestaAuth).tokens.accessToken}`;

    await dataSource.query('ANALYZE poi');
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      // OLA-2-B3: los subtipos cuelgan de `ficha`. Se borran antes que los
      // POIs porque `servicio.lugar_id` es ON DELETE SET NULL: si el servicio
      // se quedara sin lugar, su CHECK de ubicación impediría borrar el POI.
      await dataSource.query(
        `DELETE FROM ficha WHERE nombre LIKE $1 AND tipo IN ('servicio','actividad')`,
        [`${prefijo}%`],
      );
      await dataSource.query('DELETE FROM poi WHERE nombre LIKE $1', [`${prefijo}%`]);
      if (prestadorB3) {
        await dataSource.query('DELETE FROM prestador WHERE id = $1', [prestadorB3]);
      }
      if (negocioId) {
        await dataSource.query('DELETE FROM negocio WHERE id = $1', [negocioId]);
      }
      if (municipioId) {
        await dataSource.query('DELETE FROM municipio WHERE id = $1', [municipioId]);
      }
      await dataSource.query(
        'DELETE FROM categoria WHERE slug = ANY($1::text[])',
        [[slugCategoria, slugOtraCategoria, slugPerf]],
      );
      await dataSource.query('DELETE FROM usuario WHERE correo = $1', [correo]);
    }
    if (app) {
      await app.close();
    }
  });

  describe('E-11 — catálogos de referencia', () => {
    it('exige autenticación', async () => {
      expect((await servidor.get('/categorias')).status).toBe(401);
      expect((await servidor.get('/municipios')).status).toBe(401);
    });

    it('GET /categorias devuelve id, slug, nombre, tipoGasto e icono', async () => {
      const respuesta = await servidor
        .get('/categorias')
        .set('Authorization', autorizacion);

      expect(respuesta.status).toBe(200);
      const categorias = respuesta.body as CategoriaPublica[];
      expect(Array.isArray(categorias)).toBe(true);

      const propia = categorias.find((categoria) => categoria.slug === slugCategoria);
      expect(propia).toMatchObject({
        id: categoriaId,
        slug: slugCategoria,
        nombre: `${prefijo} Categoría principal`,
        tipoGasto: 'comida',
        icono: null,
      });
    });

    it('GET /municipios incluye el centroide { lat, lng }', async () => {
      const respuesta = await servidor
        .get('/municipios')
        .set('Authorization', autorizacion);

      expect(respuesta.status).toBe(200);
      const municipios = respuesta.body as MunicipioPublico[];
      const propio = municipios.find((municipio) => municipio.clave === claveMunicipio);

      expect(propio).toBeDefined();
      expect(propio?.id).toBe(municipioId);
      expect(propio?.esPuebloMagico).toBe(false);
      expect(propio?.centroide.lat).toBeCloseTo(centro.lat, 6);
      expect(propio?.centroide.lng).toBeCloseTo(centro.lng, 6);
    });
  });

  describe('E-08 — GET /pois/cercanos', () => {
    it('exige autenticación', async () => {
      const respuesta = await servidor
        .get('/pois/cercanos')
        .query({ lat: centro.lat, lng: centro.lng });
      expect(respuesta.status).toBe(401);
    });

    it('ordena por distancia y excluye inactivos y fuera de radio', async () => {
      const respuesta = await cercanos({
        lat: centro.lat,
        lng: centro.lng,
        radioM: 1000,
      });

      expect(respuesta.status).toBe(200);
      const cuerpo = respuesta.body as RespuestaPaginada<PoiResumen>;
      const ids = cuerpo.data.map((poi) => poi.id);

      expect(ids).toEqual(
        expect.arrayContaining([poiAlfa, poiBeta, poiCerrado, poiExcepcion]),
      );
      expect(ids).not.toContain(poiLejos);
      expect(ids).not.toContain(poiInactivo);

      const distancias = cuerpo.data.map((poi) => poi.distanciaM ?? -1);
      expect(distancias.every((distancia) => distancia >= 0)).toBe(true);
      expect([...distancias].sort((a, b) => a - b)).toEqual(distancias);
      expect(cuerpo.meta.total).toBe(ids.length);
      expect(cuerpo.data.find((poi) => poi.id === poiAlfa)?.imagenUrl).toBe(
        'https://ejemplo.mx/foto.jpg',
      );
      expect(cuerpo.data.find((poi) => poi.id === poiCerrado)?.imagenUrl).toBeNull();
    });

    it('respeta radioM y no devuelve el POI lejano', async () => {
      const corto = await cercanos({
        lat: centro.lat,
        lng: centro.lng,
        radioM: 300,
      });
      const idsCorto = (corto.body as RespuestaPaginada<PoiResumen>).data.map(
        (poi) => poi.id,
      );

      expect(idsCorto).toContain(poiAlfa);
      expect(idsCorto).not.toContain(poiBeta);
      expect(idsCorto).not.toContain(poiLejos);
    });

    it('combina categoría, costoMax y municipioId', async () => {
      const respuesta = await cercanos({
        lat: centro.lat,
        lng: centro.lng,
        radioM: 5000,
        categoria: slugCategoria,
        costoMax: 100,
        municipioId,
      });

      const cuerpo = respuesta.body as RespuestaPaginada<PoiResumen>;
      expect(cuerpo.data.map((poi) => poi.id)).toEqual([poiAlfa]);
      expect(cuerpo.data[0]?.categoria.slug).toBe(slugCategoria);
      expect(cuerpo.data[0]?.costoPromedio).toBe(100);
    });

    it('orden=destacado prioriza el POI del negocio suscrito', async () => {
      const eventos = app.get(EventEmitter2);
      await eventos.emitAsync(EVENTO_SUSCRIPCION_ACTIVADA, { negocioId });

      const respuesta = await cercanos({
        lat: centro.lat,
        lng: centro.lng,
        radioM: 1000,
        orden: 'destacado',
      });

      const cuerpo = respuesta.body as RespuestaPaginada<PoiResumen>;
      expect(cuerpo.data[0]?.id).toBe(poiBeta);
      expect(cuerpo.data[0]?.destacado).toBe(true);
    });

    it('abiertoEn filtra por día/horario local y respeta excepciones', async () => {
      // Lunes 10:00 en America/Mexico_City (16:00Z): Abierto.
      const lunes = await cercanos({
        lat: centro.lat,
        lng: centro.lng,
        radioM: 5000,
        abiertoEn: '2026-11-23T16:00:00.000Z',
      });
      const idsLunes = (lunes.body as RespuestaPaginada<PoiResumen>).data.map(
        (poi) => poi.id,
      );
      expect(idsLunes).toContain(poiCerrado);

      // Domingo 12:00 local: el POI de lunes está cerrado.
      const domingo = await cercanos({
        lat: centro.lat,
        lng: centro.lng,
        radioM: 5000,
        abiertoEn: '2026-11-22T18:00:00.000Z',
      });
      const idsDomingo = (domingo.body as RespuestaPaginada<PoiResumen>).data.map(
        (poi) => poi.id,
      );
      expect(idsDomingo).not.toContain(poiCerrado);

      // Martes 10:00 local con excepción de feriado: cerrado.
      const martes = await cercanos({
        lat: centro.lat,
        lng: centro.lng,
        radioM: 5000,
        abiertoEn: '2026-11-24T16:00:00.000Z',
      });
      const idsMartes = (martes.body as RespuestaPaginada<PoiResumen>).data.map(
        (poi) => poi.id,
      );
      expect(idsMartes).not.toContain(poiExcepcion);
    });

    it('pagina con total real y sin solapamientos', async () => {
      const primera = await cercanos({
        lat: centro.lat,
        lng: centro.lng,
        radioM: 50000,
        page: 1,
        limit: 2,
      });
      const segunda = await cercanos({
        lat: centro.lat,
        lng: centro.lng,
        radioM: 50000,
        page: 2,
        limit: 2,
      });

      const cuerpo1 = primera.body as RespuestaPaginada<PoiResumen>;
      const cuerpo2 = segunda.body as RespuestaPaginada<PoiResumen>;
      expect(cuerpo1.data).toHaveLength(2);
      expect(cuerpo1.meta).toMatchObject({ page: 1, limit: 2 });
      expect(cuerpo1.meta.total).toBe(7);
      expect(cuerpo1.data.map((poi) => poi.id)).not.toEqual(
        cuerpo2.data.map((poi) => poi.id),
      );
    });

    it('valida lat/lng, radio, limit, orden, abiertoEn y categoría', async () => {
      const casos: Array<Record<string, string | number>> = [
        { lat: 91, lng: centro.lng },
        { lat: centro.lat, lng: 181 },
        { lat: centro.lat, lng: centro.lng, radioM: 99 },
        { lat: centro.lat, lng: centro.lng, limit: 1000 },
        { lat: centro.lat, lng: centro.lng, orden: 'precio' },
        { lat: centro.lat, lng: centro.lng, abiertoEn: 'no-es-fecha' },
        { lat: centro.lat, lng: centro.lng, categoria: 'no-existe' },
        { lat: 'abc', lng: centro.lng },
        { lat: centro.lat, lng: centro.lng, foo: 'bar' },
      ];

      for (const caso of casos) {
        const respuesta = await cercanos(caso);
        expect(respuesta.status).toBe(400);
        expect(respuesta.body.codigo).toBe('DATOS_INVALIDOS');
      }
    });

    it('neutraliza intentos de inyección sin tocar la tabla poi', async () => {
      const respuesta = await cercanos({
        lat: centro.lat,
        lng: centro.lng,
        categoria: "x'; DROP TABLE poi;--",
      });

      expect(respuesta.status).toBe(400);
      const tablas = await dataSource.query<Array<{ tabla: string | null }>>(
        "SELECT to_regclass('public.poi') AS tabla",
      );
      expect(tablas[0]?.tabla).toBe('poi');
    });
  });

  describe('E-09 — GET /pois/:id', () => {
    it('devuelve la ficha completa, enlaces y negocio resumido', async () => {
      const respuesta = await servidor
        .get(`/pois/${poiBeta}`)
        .set('Authorization', autorizacion);

      expect(respuesta.status).toBe(200);
      const detalle = respuesta.body as PoiDetalle;

      expect(detalle).toMatchObject({
        id: poiBeta,
        nombre: `${prefijo} Beta`,
        municipioId,
        costoPromedio: 250,
        duracionVisitaMin: 90,
        puntoSeguro: true,
        esEjemplo: false,
        negocio: { id: negocioId, nombre: `${prefijo} Negocio`, verificado: false },
        resenas: { total: 0, items: [] },
      });
      expect(detalle.destinoId).toBeGreaterThan(0);
      expect(detalle.puntuacionVisible).toBeNull();
      expect(detalle.contactoOrigen).toBe('lugar');
      expect(detalle.descripcion).toContain('BACK-03');
      expect(detalle.direccion).toBe('Calle E2E Beta');
      expect(detalle.fotos).toEqual(['https://ejemplo.mx/foto.jpg']);
      expect(detalle.horario.lun).toEqual([['00:00', '24:00']]);
      expect(detalle.contacto).toEqual({
        telefono: '+520000000000',
        whatsapp: '+520000000000',
      });
      expect(detalle.enlaces).toEqual({
        whatsapp: 'https://wa.me/520000000000',
        llamada: 'tel:+520000000000',
      });
      // No se exponen datos de usuarios ni del propietario del negocio.
      expect(JSON.stringify(detalle)).not.toMatch(/propietario|hash_password/i);
    });

    it('devuelve negocio null cuando el POI no tiene negocio', async () => {
      const respuesta = await servidor
        .get(`/pois/${poiAlfa}`)
        .set('Authorization', autorizacion);

      expect(respuesta.status).toBe(200);
      expect((respuesta.body as PoiDetalle).negocio).toBeNull();
    });

    it('hereda el contacto del negocio cuando el lugar no tiene (OLA-1)', async () => {
      const respuesta = await servidor
        .get(`/pois/${poiContactoNegocio}`)
        .set('Authorization', autorizacion);

      expect(respuesta.status).toBe(200);
      const detalle = respuesta.body as PoiDetalle;
      expect(detalle.contactoOrigen).toBe('negocio');
      expect(detalle.contacto).toEqual({
        telefono: '+524491112233',
        whatsapp: '+524491112233',
      });
      expect(detalle.enlaces).toEqual({
        whatsapp: 'https://wa.me/524491112233',
        llamada: 'tel:+524491112233',
      });
    });

    it('sin contacto no inventa enlaces ni origen (OLA-1)', async () => {
      const respuesta = await servidor
        .get(`/pois/${poiSinContacto}`)
        .set('Authorization', autorizacion);

      expect(respuesta.status).toBe(200);
      const detalle = respuesta.body as PoiDetalle;
      expect(detalle.contacto).toEqual({});
      expect(detalle.contactoOrigen).toBeNull();
      expect(detalle.enlaces).toEqual({});
    });

    it('usa las columnas de contacto de la ficha (OLA-1/OLA-4)', async () => {
      await dataSource.query(
        `
          UPDATE poi
          SET telefono = '+524495556677',
              whatsapp = '+524495556677',
              sitio_web = 'https://ejemplo.mx/lugar'
          WHERE id = $1::uuid
        `,
        [poiAlfa],
      );

      const respuesta = await servidor
        .get(`/pois/${poiAlfa}`)
        .set('Authorization', autorizacion);
      const detalle = respuesta.body as PoiDetalle;

      expect(detalle.contactoOrigen).toBe('lugar');
      expect(detalle.contacto).toEqual({
        telefono: '+524495556677',
        whatsapp: '+524495556677',
        sitioWeb: 'https://ejemplo.mx/lugar',
      });
      expect(detalle.enlaces.llamada).toBe('tel:+524495556677');
    });

    it('responde 404 para inactivos, UUID válido inexistente y UUID inválido', async () => {
      const inactivo = await servidor
        .get(`/pois/${poiInactivo}`)
        .set('Authorization', autorizacion);
      expect(inactivo.status).toBe(404);
      expect(inactivo.body.codigo).toBe('NO_ENCONTRADO');

      const inexistente = await servidor
        .get('/pois/00000000-0000-4000-8000-000000000000')
        .set('Authorization', autorizacion);
      expect(inexistente.status).toBe(404);

      const invalido = await servidor
        .get('/pois/no-es-un-uuid')
        .set('Authorization', autorizacion);
      expect(invalido.status).toBe(404);
      expect(invalido.body.codigo).toBe('NO_ENCONTRADO');
    });
  });

  describe('E-10 — GET /pois (listado y delta)', () => {
    it('sin actualizadoDesde solo devuelve activos', async () => {
      const respuesta = await servidor
        .get('/pois')
        .set('Authorization', autorizacion)
        .query({ municipioId, limit: 50 });

      expect(respuesta.status).toBe(200);
      const cuerpo = respuesta.body as RespuestaPaginada<PoiDelta>;
      expect(cuerpo.data.map((poi) => poi.id)).not.toContain(poiInactivo);
      expect(cuerpo.data.every((poi) => poi.activo)).toBe(true);
      expect(cuerpo.data.find((poi) => poi.id === poiCerrado)?.imagenUrl).toBeNull();
      expect(cuerpo.data.find((poi) => poi.id === poiCerrado)?.duracionVisitaMin).toBe(90);
      expect(cuerpo.data.find((poi) => poi.id === poiCerrado)?.horario).toEqual(
        LUNES_9_18,
      );
      const alfa = cuerpo.data.find((poi) => poi.id === poiAlfa);
      expect(alfa?.esEjemplo).toBe(false);
      expect(alfa?.destinoId).toBeGreaterThan(0);
      expect(alfa?.enlaces.llamada).toBe('tel:+524495556677');
    });

    it('con actualizadoDesde incluye inactivos y expone activo/actualizadoEn', async () => {
      const respuesta = await servidor
        .get('/pois')
        .set('Authorization', autorizacion)
        .query({ municipioId, actualizadoDesde: baseDelta, limit: 50 });

      const cuerpo = respuesta.body as RespuestaPaginada<PoiDelta>;
      const inactivo = cuerpo.data.find((poi) => poi.id === poiInactivo);
      expect(inactivo).toBeDefined();
      expect(inactivo?.activo).toBe(false);
      expect(Number.isNaN(Date.parse(inactivo?.actualizadoEn ?? ''))).toBe(false);

      const fechas = cuerpo.data.map((poi) => Date.parse(poi.actualizadoEn));
      expect([...fechas].sort((a, b) => a - b)).toEqual(fechas);
    });

    it('delta futuro no devuelve filas', async () => {
      const respuesta = await servidor
        .get('/pois')
        .set('Authorization', autorizacion)
        .query({ municipioId, actualizadoDesde: futuroDelta });

      const cuerpo = respuesta.body as RespuestaPaginada<PoiDelta>;
      expect(cuerpo.data).toEqual([]);
      expect(cuerpo.meta.total).toBe(0);
    });

    it('filtra por q, categoría y costoMax', async () => {
      const porNombre = await servidor
        .get('/pois')
        .set('Authorization', autorizacion)
        .query({ municipioId, q: 'Alfa', limit: 50 });
      expect((porNombre.body as RespuestaPaginada<PoiDelta>).data.map((p) => p.id)).toEqual([
        poiAlfa,
      ]);

      const porCategoria = await servidor
        .get('/pois')
        .set('Authorization', autorizacion)
        .query({ municipioId, categoria: slugOtraCategoria, limit: 50 });
      expect(
        (porCategoria.body as RespuestaPaginada<PoiDelta>).data.map((p) => p.id).sort(),
      ).toEqual([poiExcepcion, poiLejos].sort());

      const porCosto = await servidor
        .get('/pois')
        .set('Authorization', autorizacion)
        .query({ municipioId, costoMax: 60, limit: 50 });
      expect(
        (porCosto.body as RespuestaPaginada<PoiDelta>).data.map((p) => p.id).sort(),
      ).toEqual([poiExcepcion].sort());
    });

    it('pagina el delta de forma estable', async () => {
      const primera = await servidor
        .get('/pois')
        .set('Authorization', autorizacion)
        .query({ municipioId, actualizadoDesde: baseDelta, page: 1, limit: 2 });
      const segunda = await servidor
        .get('/pois')
        .set('Authorization', autorizacion)
        .query({ municipioId, actualizadoDesde: baseDelta, page: 2, limit: 2 });

      const ids1 = (primera.body as RespuestaPaginada<PoiDelta>).data.map((p) => p.id);
      const ids2 = (segunda.body as RespuestaPaginada<PoiDelta>).data.map((p) => p.id);
      expect(ids1).toHaveLength(2);
      expect(ids1.filter((id) => ids2.includes(id))).toEqual([]);
    });

    it('valida actualizadoDesde y categoría', async () => {
      const malaFecha = await servidor
        .get('/pois')
        .set('Authorization', autorizacion)
        .query({ actualizadoDesde: 'ayer' });
      expect(malaFecha.status).toBe(400);

      const malaCategoria = await servidor
        .get('/pois')
        .set('Authorization', autorizacion)
        .query({ categoria: 'otra-inventada' });
      expect(malaCategoria.status).toBe(400);
    });

    it('OLA-1-B2/OLA-4: el horario normalizado refleja el contrato', async () => {
      // OLA-4-B3: la fuente es `poi_horario`; `poi.horario` ya no existe.

      const abierto24 = await dataSource.query<
        Array<{ dia_semana: number; cerrado: boolean; abierto_24h: boolean }>
      >(
        'SELECT dia_semana, cerrado, abierto_24h FROM poi_horario WHERE poi_id = $1 ORDER BY dia_semana',
        [poiAlfa],
      );
      expect(abierto24).toHaveLength(7);
      expect(abierto24.every((fila) => fila.abierto_24h && !fila.cerrado)).toBe(true);

      const lunes = await dataSource.query<
        Array<{ dia_semana: number; cerrado: boolean; abre: string; cierra: string }>
      >(
        'SELECT dia_semana, cerrado, abre::text, cierra::text FROM poi_horario WHERE poi_id = $1 ORDER BY dia_semana',
        [poiCerrado],
      );
      expect(lunes).toHaveLength(7);
      expect(lunes.find((fila) => fila.dia_semana === 1)).toMatchObject({
        cerrado: false,
        abre: '09:00:00',
        cierra: '18:00:00',
      });
      expect(lunes.filter((fila) => fila.dia_semana !== 1).every((fila) => fila.cerrado)).toBe(
        true,
      );

      const media = await dataSource.query<Array<{ total: number }>>(
        'SELECT count(*)::int AS total FROM media WHERE poi_id = ANY($1::uuid[])',
        [[poiAlfa, poiCerrado]],
      );
      // Alfa tiene una foto y Cerrado ninguna (fixture de esta suite).
      expect(media[0]?.total).toBe(1);
    });
  });

  describe('Eventos de suscripción (destacado)', () => {
    it('activada marca destacado y vencida lo retira, sin tocar otros POIs', async () => {
      const eventos = app.get(EventEmitter2);

      await eventos.emitAsync(EVENTO_SUSCRIPCION_VENCIDA, { negocioId });
      let filas = await dataSource.query<Array<{ destacado: boolean }>>(
        'SELECT destacado FROM poi WHERE id = $1',
        [poiBeta],
      );
      expect(filas[0]?.destacado).toBe(false);

      await eventos.emitAsync(EVENTO_SUSCRIPCION_ACTIVADA, {
        negocioId,
        ocurridoEn: new Date().toISOString(),
      });
      filas = await dataSource.query<Array<{ destacado: boolean }>>(
        'SELECT destacado FROM poi WHERE id = $1',
        [poiBeta],
      );
      expect(filas[0]?.destacado).toBe(true);

      const ajeno = await dataSource.query<Array<{ destacado: boolean }>>(
        'SELECT destacado FROM poi WHERE id = $1',
        [poiAlfa],
      );
      expect(ajeno[0]?.destacado).toBe(false);
    });

    it('ignora payloads malformados sin lanzar', async () => {
      const eventos = app.get(EventEmitter2);
      await expect(
        eventos.emitAsync(EVENTO_SUSCRIPCION_ACTIVADA, { negocioId: 'no-uuid' }),
      ).resolves.toBeDefined();
    });
  });

  describe('API pública de CatalogoService (para BACK-04/BACK-08)', () => {
    let catalogo: CatalogoService;

    beforeAll(() => {
      catalogo = app.get(CatalogoService);
    });

    it('obtenerPoisPorIds conserva el orden e incluye inactivos', async () => {
      const pois = await catalogo.obtenerPoisPorIds([
        poiBeta,
        poiInactivo,
        'no-es-uuid',
      ]);

      expect(pois.map((poi) => poi.id)).toEqual([poiBeta, poiInactivo]);
      expect(pois[0]?.categoriaSlug).toBe(slugCategoria);
      expect(pois[1]?.activo).toBe(false);
      expect(UUID.test(pois[0]?.id ?? '')).toBe(true);
    });

    it('existenPoisActivos exige que TODOS existan y estén activos', async () => {
      await expect(catalogo.existenPoisActivos([poiAlfa, poiBeta])).resolves.toBe(true);
      await expect(catalogo.existenPoisActivos([poiAlfa, poiInactivo])).resolves.toBe(
        false,
      );
      await expect(catalogo.existenPoisActivos([])).resolves.toBe(false);
      await expect(catalogo.existenPoisActivos(['no-es-uuid'])).resolves.toBe(false);
      await expect(
        catalogo.existenPoisActivos([poiAlfa, 'no-es-uuid']),
      ).resolves.toBe(false);
    });

    it('alternativasCercanas excluye el origen, respeta categoría y límite', async () => {
      const alternativas = await catalogo.alternativasCercanas(poiAlfa, {
        radioM: 1000,
        limite: 10,
      });
      const ids = alternativas.map((poi) => poi.id);
      expect(ids).not.toContain(poiAlfa);
      expect(ids).not.toContain(poiLejos);
      expect(ids).toContain(poiBeta);
      expect(alternativas.every((poi) => typeof poi.distanciaM === 'number')).toBe(true);

      const mismaCategoria = await catalogo.alternativasCercanas(poiAlfa, {
        categoriaId: otraCategoriaId,
        radioM: 1000,
        limite: 10,
      });
      expect(mismaCategoria.map((poi) => poi.id)).toEqual([poiExcepcion]);

      await expect(catalogo.alternativasCercanas(poiInactivo, {
        radioM: 1000,
        limite: 10,
      })).rejects.toBeInstanceOf(NotFoundException);
    });

    it('actualizarPuntuacion persiste y redondea; un id inválido es no-op', async () => {
      await catalogo.actualizarPuntuacion(poiAlfa, {
        numResenas: 7,
        calificacionPromedio: 4.256,
        puntuacionVisible: 4.1,
      });

      const detalle = await catalogo.obtenerDetalle(poiAlfa);
      expect(detalle.numResenas).toBe(7);
      expect(detalle.puntuacionVisible).toBe(4.1);

      const filas = await dataSource.query<Array<{ calificacion_promedio: string }>>(
        'SELECT calificacion_promedio FROM poi WHERE id = $1',
        [poiAlfa],
      );
      expect(Number(filas[0]?.calificacion_promedio)).toBe(4.26);

      await expect(
        catalogo.actualizarPuntuacion('no-es-uuid', {
          numResenas: 1,
          calificacionPromedio: 5,
          puntuacionVisible: 5,
        }),
      ).resolves.toBeUndefined();
    });
  });

  describe('OLA-2-B2 — ficha y lugar', () => {
    it('mantiene la ficha sincronizada en alta y edición, y la vista conserva la forma antigua', async () => {
      const poiId = await insertarPoi({
        etiqueta: 'FichaB2',
        categoriaId,
        dLat: 0.006,
        dLng: 0.006,
        costo: 75,
        horario: TODO_EL_DIA,
        activo: false,
      });

      const fichas = await dataSource.query<Array<Record<string, unknown>>>(
        `
          SELECT
            id, tipo, nombre, categoria_id, destino_id,
            precio_min::text AS precio_min,
            precio_max::text AS precio_max,
            costo_estimado::text AS costo_estimado,
            duracion_visita_min, estado, es_ejemplo
          FROM ficha
          WHERE id = $1::uuid
        `,
        [poiId],
      );

      expect(fichas).toHaveLength(1);
      expect(fichas[0]).toMatchObject({
        id: poiId,
        tipo: 'lugar',
        nombre: `${prefijo} FichaB2`,
        categoria_id: categoriaId,
        precio_min: '75.00',
        precio_max: '75.00',
        costo_estimado: '75.00',
        duracion_visita_min: 90,
        estado: 'oculto',
        es_ejemplo: false,
      });
      expect(fichas[0]?.destino_id).toBeGreaterThan(0);

      await dataSource.query(
        `UPDATE poi SET nombre = $2, activo = true WHERE id = $1::uuid`,
        [poiId, `${prefijo} FichaB2 editado`],
      );

      const sincronizada = await dataSource.query<
        Array<{ nombre: string; estado: string }>
      >('SELECT nombre, estado FROM ficha WHERE id = $1::uuid', [poiId]);
      expect(sincronizada).toEqual([
        { nombre: `${prefijo} FichaB2 editado`, estado: 'publicado' },
      ]);

      const vista = await dataSource.query<Array<Record<string, unknown>>>(
        `
          SELECT f.id, f.nombre, f.categoria_id, p.municipio_id
          FROM ficha f
          JOIN poi p ON p.ficha_id = f.id
          WHERE f.id = $1::uuid
        `,
        [poiId],
      );
      expect(vista).toEqual([
        {
          id: poiId,
          nombre: `${prefijo} FichaB2 editado`,
          categoria_id: categoriaId,
          municipio_id: municipioId,
        },
      ]);

      await dataSource.query('DELETE FROM poi WHERE id = $1::uuid', [poiId]);
      const restantes = await dataSource.query<Array<{ total: number }>>(
        'SELECT count(*)::int AS total FROM ficha WHERE id = $1::uuid',
        [poiId],
      );
      expect(restantes[0]?.total).toBe(0);
    });
  });

  describe('OLA-2-B3 — servicio, actividad, tarifa y jerarquía', () => {
    let poiLugarB3 = '';
    let fichaGuiaB3 = '';
    let fichaRentaB3 = '';

    async function insertarFichaB3(
      tipo: 'servicio' | 'actividad',
      etiqueta: string,
    ): Promise<string> {
      const filas = await dataSource.query<Array<{ id: string }>>(
        'INSERT INTO ficha (tipo, nombre) VALUES ($1, $2) RETURNING id',
        [tipo, `${prefijo} B3 ${etiqueta}`],
      );
      return filas[0]?.id ?? '';
    }

    interface DatosServicioB3 {
      fichaId: string;
      etiqueta: string;
      clase: 'guia' | 'tour' | 'taller' | 'renta' | 'transporte' | 'fotografia';
      modalidad: 'en_sitio' | 'punto_encuentro' | 'a_domicilio' | 'zona';
      lugarId?: string;
      puntoEncuentro?: boolean;
      areaCobertura?: boolean;
    }

    async function insertarServicioB3(datos: DatosServicioB3): Promise<void> {
      await dataSource.query(
        `
          INSERT INTO servicio (
            ficha_id, prestador_id, lugar_id, nombre, clase, modalidad,
            punto_encuentro, area_cobertura
          )
          VALUES (
            $1, $2, $3, $4, $5, $6,
            CASE WHEN $7
              THEN ST_SetSRID(ST_MakePoint(-102.3, 21.88), 4326)
            END,
            CASE WHEN $8
              THEN ST_Multi(ST_GeomFromText(
                'POLYGON((-102.31 21.87,-102.29 21.87,-102.29 21.89,-102.31 21.89,-102.31 21.87))',
                4326
              ))
            END
          )
        `,
        [
          datos.fichaId,
          prestadorB3,
          datos.lugarId ?? null,
          `${prefijo} B3 ${datos.etiqueta}`,
          datos.clase,
          datos.modalidad,
          datos.puntoEncuentro ?? false,
          datos.areaCobertura ?? false,
        ],
      );
    }

    async function insertarActividadB3(
      fichaId: string,
      etiqueta: string,
    ): Promise<void> {
      await dataSource.query(
        `
          INSERT INTO actividad (
            ficha_id, lugar_id, nombre, modo, dificultad, duracion_min,
            duracion_max, requiere_equipo, edad_min, costo, es_recomendacion
          )
          VALUES ($1, $2, $3, 'autoguiada', 'media', 60, 90, false, 8, 0, false)
        `,
        [fichaId, poiLugarB3, `${prefijo} B3 ${etiqueta}`],
      );
    }

    beforeAll(async () => {
      const prestador = await dataSource.query<Array<{ id: string }>>(
        `
          INSERT INTO prestador (tipo, nombre, idiomas)
          VALUES ('persona', $1, ARRAY['es'])
          RETURNING id
        `,
        [`${prefijo} B3 Prestador`],
      );
      prestadorB3 = prestador[0]?.id ?? '';

      poiLugarB3 = await insertarPoi({
        etiqueta: 'B3 Lugar',
        categoriaId,
        dLat: 0.007,
        dLng: 0.007,
        costo: 40,
        horario: TODO_EL_DIA,
      });

      fichaGuiaB3 = await insertarFichaB3('servicio', 'Guía');
      await insertarServicioB3({
        fichaId: fichaGuiaB3,
        etiqueta: 'Guía',
        clase: 'guia',
        modalidad: 'punto_encuentro',
        puntoEncuentro: true,
      });

      fichaRentaB3 = await insertarFichaB3('servicio', 'Renta');
      await insertarServicioB3({
        fichaId: fichaRentaB3,
        etiqueta: 'Renta',
        clase: 'renta',
        modalidad: 'en_sitio',
        lugarId: poiLugarB3,
      });
    });

    it('crea un guía como servicio con punto de encuentro y sin lugar', async () => {
      const filas = await dataSource.query<Array<Record<string, unknown>>>(
        `
          SELECT
            s.tipo, s.nombre, s.clase, s.modalidad, s.lugar_id,
            ST_AsText(s.punto_encuentro) AS punto_encuentro,
            s.idiomas, s.incluye, s.requiere_reserva, s.estado, s.es_ejemplo,
            p.nombre AS prestador
          FROM servicio s
          JOIN prestador p ON p.id = s.prestador_id
          WHERE s.ficha_id = $1::uuid
        `,
        [fichaGuiaB3],
      );

      expect(filas).toHaveLength(1);
      expect(filas[0]).toMatchObject({
        tipo: 'servicio',
        nombre: `${prefijo} B3 Guía`,
        clase: 'guia',
        modalidad: 'punto_encuentro',
        lugar_id: null,
        idiomas: [],
        incluye: [],
        requiere_reserva: false,
        estado: 'borrador',
        es_ejemplo: false,
        prestador: `${prefijo} B3 Prestador`,
      });
      expect(String(filas[0]?.punto_encuentro)).toMatch(/^POINT\(/);
    });

    it('rechaza un servicio sin lugar, punto de encuentro ni área', async () => {
      const ficha = await insertarFichaB3('servicio', 'Sin ubicación');

      await expect(
        dataSource.query(
          `
            INSERT INTO servicio (ficha_id, prestador_id, nombre, clase, modalidad)
            VALUES ($1, $2, $3, 'tour', 'en_sitio')
          `,
          [ficha, prestadorB3, `${prefijo} B3 Sin ubicación`],
        ),
      ).rejects.toThrow(/ck_servicio_ubicacion/);
    });

    it('crea una renta en sitio y rechaza una renta con otra modalidad', async () => {
      const renta = await dataSource.query<Array<Record<string, unknown>>>(
        'SELECT clase, modalidad, lugar_id FROM servicio WHERE ficha_id = $1::uuid',
        [fichaRentaB3],
      );
      expect(renta).toEqual([
        { clase: 'renta', modalidad: 'en_sitio', lugar_id: poiLugarB3 },
      ]);

      const fichaMala = await insertarFichaB3('servicio', 'Renta zona');
      await expect(
        dataSource.query(
          `
            INSERT INTO servicio (
              ficha_id, prestador_id, lugar_id, nombre, clase, modalidad,
              area_cobertura
            )
            VALUES (
              $1, $2, $3, $4, 'renta', 'zona',
              ST_Multi(ST_GeomFromText(
                'POLYGON((-102.31 21.87,-102.29 21.87,-102.29 21.89,-102.31 21.89,-102.31 21.87))',
                4326
              ))
            )
          `,
          [fichaMala, prestadorB3, poiLugarB3, `${prefijo} B3 Renta zona`],
        ),
      ).rejects.toThrow(/ck_servicio_renta/);
    });

    it('acepta 3 tarifas y solo una base por ficha', async () => {
      await dataSource.query(
        `
          INSERT INTO tarifa (ficha_id, nombre, tipo_persona, precio, unidad, es_base)
          VALUES
            ($1, 'Adulto', 'adulto', 120, 'persona', true),
            ($1, 'Niño', 'nino', 60, 'persona', false),
            ($1, 'Estudiante', 'estudiante', 90, 'persona', false)
        `,
        [poiLugarB3],
      );

      const tarifas = await dataSource.query<
        Array<{ total: number; bases: number; moneda: string }>
      >(
        `
          SELECT
            count(*)::int AS total,
            count(*) FILTER (WHERE es_base)::int AS bases,
            min(btrim(moneda)) AS moneda
          FROM tarifa
          WHERE ficha_id = $1::uuid
        `,
        [poiLugarB3],
      );
      expect(tarifas[0]).toEqual({ total: 3, bases: 1, moneda: 'MXN' });

      await expect(
        dataSource.query(
          `
            INSERT INTO tarifa (ficha_id, nombre, tipo_persona, precio, es_base)
            VALUES ($1, 'INAPAM', 'inapam', 30, true)
          `,
          [poiLugarB3],
        ),
      ).rejects.toThrow(/uq_tarifa_base_ficha/);

      // La base de otra ficha no interfiere.
      await dataSource.query(
        `
          INSERT INTO tarifa (ficha_id, nombre, tipo_persona, precio, es_base)
          VALUES ($1, 'General', 'general', 50, true)
        `,
        [fichaRentaB3],
      );
      const otra = await dataSource.query<Array<{ bases: number }>>(
        'SELECT count(*) FILTER (WHERE es_base)::int AS bases FROM tarifa WHERE ficha_id = $1::uuid',
        [fichaRentaB3],
      );
      expect(otra[0]?.bases).toBe(1);
    });

    it('permite hijo y nieto, pero rechaza ciclos profundos y auto-referencia', async () => {
      const raiz = await insertarPoi({
        etiqueta: 'B3 Raíz',
        categoriaId,
        dLat: 0.008,
        dLng: 0.008,
        costo: 0,
        horario: TODO_EL_DIA,
      });
      const hijo = await insertarPoi({
        etiqueta: 'B3 Hijo',
        categoriaId,
        dLat: 0.0081,
        dLng: 0.008,
        costo: 0,
        horario: TODO_EL_DIA,
      });
      const nieto = await insertarPoi({
        etiqueta: 'B3 Nieto',
        categoriaId,
        dLat: 0.0082,
        dLng: 0.008,
        costo: 0,
        horario: TODO_EL_DIA,
      });

      await dataSource.query('UPDATE poi SET lugar_padre_id = $2 WHERE id = $1', [
        hijo,
        raiz,
      ]);
      await dataSource.query('UPDATE poi SET lugar_padre_id = $2 WHERE id = $1', [
        nieto,
        hijo,
      ]);

      const cadena = await dataSource.query<
        Array<{ nombre: string; padre: string | null }>
      >(
        `
          SELECT p.nombre, padre.nombre AS padre
          FROM poi p
          LEFT JOIN poi padre ON padre.id = p.lugar_padre_id
          WHERE p.id = ANY($1::uuid[])
          ORDER BY p.nombre
        `,
        [[raiz, hijo, nieto]],
      );
      expect(cadena).toEqual([
        { nombre: `${prefijo} B3 Hijo`, padre: `${prefijo} B3 Raíz` },
        { nombre: `${prefijo} B3 Nieto`, padre: `${prefijo} B3 Hijo` },
        { nombre: `${prefijo} B3 Raíz`, padre: null },
      ]);

      // El ancestro no puede convertirse en hijo de su descendiente.
      await expect(
        dataSource.query('UPDATE poi SET lugar_padre_id = $2 WHERE id = $1', [
          raiz,
          nieto,
        ]),
      ).rejects.toThrow(/Ciclo en la jerarquía de lugares/);

      // La auto-referencia sigue rechazándose.
      await expect(
        dataSource.query('UPDATE poi SET lugar_padre_id = id WHERE id = $1', [
          hijo,
        ]),
      ).rejects.toThrow(/propio lugar_padre/);
    });

    it('convive con ficha tipo lugar y el borrado en cascada limpia subtipos y tarifas', async () => {
      const fichaServicio = await insertarFichaB3('servicio', 'Cascada servicio');
      await insertarServicioB3({
        fichaId: fichaServicio,
        etiqueta: 'Cascada servicio',
        clase: 'tour',
        modalidad: 'en_sitio',
        lugarId: poiLugarB3,
      });
      const fichaActividad = await insertarFichaB3(
        'actividad',
        'Cascada actividad',
      );
      await insertarActividadB3(fichaActividad, 'Cascada actividad');
      await dataSource.query(
        `
          INSERT INTO tarifa (ficha_id, nombre, tipo_persona, precio)
          VALUES ($1, 'General', 'general', 10)
        `,
        [fichaServicio],
      );

      const tipos = await dataSource.query<Array<{ tipo: string }>>(
        'SELECT tipo FROM ficha WHERE id = ANY($1::uuid[]) ORDER BY tipo',
        [[poiLugarB3, fichaServicio, fichaActividad]],
      );
      expect(tipos.map((fila) => fila.tipo)).toEqual([
        'actividad',
        'lugar',
        'servicio',
      ]);

      // Una ficha de tipo lugar no puede hospedar un subtipo servicio.
      await expect(
        dataSource.query(
          `
            INSERT INTO servicio (
              ficha_id, prestador_id, lugar_id, nombre, clase, modalidad
            )
            VALUES ($1, $2, $3, $4, 'tour', 'en_sitio')
          `,
          [poiLugarB3, prestadorB3, poiLugarB3, `${prefijo} B3 Tipo incorrecto`],
        ),
      ).rejects.toThrow(/fk_servicio_ficha_tipo/);

      await dataSource.query('DELETE FROM ficha WHERE id = $1::uuid', [
        fichaServicio,
      ]);
      const restos = await dataSource.query<
        Array<{ servicios: number; tarifas: number }>
      >(
        `
          SELECT
            (SELECT count(*)::int FROM servicio WHERE ficha_id = $1::uuid) AS servicios,
            (SELECT count(*)::int FROM tarifa WHERE ficha_id = $1::uuid) AS tarifas
        `,
        [fichaServicio],
      );
      expect(restos[0]).toEqual({ servicios: 0, tarifas: 0 });

      await dataSource.query('DELETE FROM ficha WHERE id = $1::uuid', [
        fichaActividad,
      ]);
      const actividadRestante = await dataSource.query<Array<{ total: number }>>(
        'SELECT count(*)::int AS total FROM actividad WHERE ficha_id = $1::uuid',
        [fichaActividad],
      );
      expect(actividadRestante[0]?.total).toBe(0);

      const lugarIntacto = await dataSource.query<Array<{ tipo: string }>>(
        'SELECT tipo FROM ficha WHERE id = $1::uuid',
        [poiLugarB3],
      );
      expect(lugarIntacto).toEqual([{ tipo: 'lugar' }]);
    });
  });

  describe('Rendimiento e índice geográfico (RNF-01)', () => {
    it('5 000 POIs: p95 < 1 s y EXPLAIN usa idx_poi_ubicacion_geog', async () => {
      await dataSource.query(
        `
          INSERT INTO poi (
            nombre, descripcion, categoria_id, municipio_id, ubicacion, direccion,
            costo_promedio, duracion_visita_min, destacado, punto_seguro, activo
          )
          SELECT
            $1 || ' perf ' || i,
            'Dato sintético de rendimiento BACK-03.',
            $2,
            $3,
            ST_SetSRID(
              ST_MakePoint(
                $5 + ((i % 100) - 50) * 0.0008,
                $4 + ((i / 100)::int - 25) * 0.0008
              ),
              4326
            ),
            'Calle Perf ' || i,
            100,
            60,
            false,
            false,
            true
          FROM generate_series(1, 5000) AS i
        `,
        [`${prefijo}`, perfCategoriaId, municipioId, centro.lat, centro.lng],
      );
      await dataSource.query('ANALYZE poi');

      try {
        // Calentamiento + 20 mediciones secuenciales.
        await cercanos({
          lat: centro.lat,
          lng: centro.lng,
          radioM: 50000,
          categoria: slugPerf,
          limit: 20,
        });

        const tiempos: number[] = [];
        for (let i = 0; i < 20; i += 1) {
          const inicio = Date.now();
          const respuesta = await cercanos({
            lat: centro.lat,
            lng: centro.lng,
            radioM: 50000,
            categoria: slugPerf,
            limit: 20,
          });
          tiempos.push(Date.now() - inicio);
          expect(respuesta.status).toBe(200);
          expect((respuesta.body as RespuestaPaginada<PoiResumen>).data).toHaveLength(
            20,
          );
        }

        const ordenados = [...tiempos].sort((a, b) => a - b);
        const p95 = ordenados[Math.ceil(ordenados.length * 0.95) - 1] ?? Infinity;
        expect(p95).toBeLessThan(1000);

        const plan = await dataSource.query<Array<Record<string, unknown>>>(
          `
            EXPLAIN (FORMAT JSON)
            SELECT id
            FROM poi
            WHERE activo = true
              AND ST_DWithin(
                ubicacion::geography,
                ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
                200
              )
          `,
          [centro.lng, centro.lat],
        );
        expect(JSON.stringify(plan)).toContain('idx_poi_ubicacion_geog');
      } finally {
        await dataSource.query('DELETE FROM poi WHERE nombre LIKE $1', [
          `${prefijo} perf%`,
        ]);
      }
    });
  });

  describe('Swagger', () => {
    it('documenta E-08…E-11 y sus esquemas', () => {
      const documento = SwaggerModule.createDocument(
        app,
        new DocumentBuilder().setTitle('Trekko API').setVersion('0.1.0').build(),
      );

      for (const ruta of ['/pois/cercanos', '/pois', '/pois/{id}', '/categorias', '/municipios']) {
        expect(documento.paths[ruta]).toBeDefined();
      }

      for (const esquema of [
        'PoiResumenDto',
        'PoiDeltaDto',
        'PoiDetalleDto',
        'CategoriaPublicaDto',
        'MunicipioPublicoDto',
      ]) {
        expect(documento.components?.schemas?.[esquema]).toBeDefined();
      }
    });
  });
});
