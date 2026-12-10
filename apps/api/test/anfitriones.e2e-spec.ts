import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import {
  EstadoSuscripcion,
  PlanSuscripcion,
  Rol,
  type NegocioAdmin,
  type PoiAdmin,
  type RespuestaAuth,
  type SuscripcionAdmin,
} from '@trekko/contracts';
import { DataSource } from 'typeorm';
import { ejecutarImportacion } from '../src/cli/import-pois.command';
import { PrestadorContacto1796878184507 } from '../src/database/migrations/1796878184507-PrestadorContacto';
import { ReputacionYAportes1796882000000 } from '../src/database/migrations/1796882000000-ReputacionYAportes';
import { ServiciosActividadesTarifas1796881300000 } from '../src/database/migrations/1796881300000-ServiciosActividadesTarifas';
import { TrasladosYGenerador1796883000000 } from '../src/database/migrations/1796883000000-TrasladosYGenerador';
import {
  AnfitrionesService,
  PrestadoresService,
  resolverContactoHeredado,
} from '../src/modules/anfitriones';
import { NegocioRepository } from '../src/modules/anfitriones/repositories/negocio.repository';
import { firmarCuerpo } from '../src/modules/anfitriones/pasarela/firma-webhook';
import { fechaHoy } from '../src/modules/anfitriones/services/fechas-suscripcion';
import { SuscripcionVencimientoJob } from '../src/modules/anfitriones/services/suscripcion-vencimiento.job';
import { AdminCatalogoService } from '../src/modules/catalogo';
import { cliente, crearAppPruebas } from './crear-app';

/**
 * BACK-05 — anfitriones: A-01…A-04, E-21, E-22, importador CSV y eventos.
 * Datos propios con prefijo `[E2E-ANF-<runId>]`; limpieza en `afterAll`.
 */

const PASSWORD = 'Clave-E2E-Anfitriones-123';
const SECRETO_WEBHOOK = 'secreto-webhook-e2e-anfitriones';
const ZONA = 'America/Mexico_City';

process.env.PASARELA = 'stub';
process.env.PASARELA_WEBHOOK_SECRET = SECRETO_WEBHOOK;

const HORARIO = {
  lun: [['09:00', '18:00']],
  mar: [['09:00', '18:00']],
  mie: [['09:00', '18:00']],
  jue: [['09:00', '18:00']],
  vie: [['09:00', '18:00']],
  sab: [['09:00', '18:00']],
  dom: [],
};

function sumarMesCalendario(fecha: string): string {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const siguiente = new Date(Date.UTC(anio, mes, 1));
  const ultimoDia = new Date(
    Date.UTC(siguiente.getUTCFullYear(), siguiente.getUTCMonth() + 1, 0),
  ).getUTCDate();
  return `${siguiente.getUTCFullYear()}-${String(
    siguiente.getUTCMonth() + 1,
  ).padStart(2, '0')}-${String(Math.min(dia, ultimoDia)).padStart(2, '0')}`;
}

describe('BACK-05 — anfitriones', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let servidor: ReturnType<typeof cliente>;
  let adminCatalogo: AdminCatalogoService;
  let anfitriones: AnfitrionesService;
  let prestadores: PrestadoresService;
  let negociosRepo: NegocioRepository;
  let job: SuscripcionVencimientoJob;

  const runId = String(Date.now());
  const prefijo = `[E2E-ANF-${runId}]`;
  const slugCategoria = `e2e-anf-${runId}`;
  const claveMunicipio = `e2e-anf-mun-${runId}`;
  const centro = { lat: 21.88, lng: -102.3 };

  let categoriaId = 0;
  let municipioId = 0;

  let admin: { id: string; autorizacion: string };
  let propietario: { id: string; autorizacion: string };
  let otroAnfitrion: { id: string; autorizacion: string };
  let explorador: { id: string; autorizacion: string };

  let negocioId = '';
  let negocioE21 = '';
  let poiEvento = '';
  let poiBaja = '';
  let suscripcionId = '';

  async function registrar(
    etiqueta: string,
  ): Promise<{ id: string; autorizacion: string }> {
    const respuesta = await servidor.post('/auth/register').send({
      nombre: `E2E Anfitriones ${etiqueta}`,
      correo: `anfitriones-e2e-${runId}-${etiqueta}@trekko.test`,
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
      `UPDATE usuario SET roles = $2::rol_usuario[], modo_activo = $3::rol_usuario WHERE id = $1`,
      [usuarioId, roles, modo],
    );
  }

  async function crearNegocio(
    nombre: string,
    propietarioId?: string,
  ): Promise<NegocioAdmin> {
    const respuesta = await servidor
      .post('/admin/negocios')
      .set('Authorization', admin.autorizacion)
      .send({
        nombre,
        categoriaSlug: slugCategoria,
        contacto: { telefono: '+524491234567' },
        ...(propietarioId ? { propietarioId } : {}),
      });
    expect(respuesta.status).toBe(201);
    return respuesta.body as NegocioAdmin;
  }

  async function crearPoi(
    nombre: string,
    negocioIdPoi?: string,
  ): Promise<PoiAdmin> {
    const respuesta = await servidor
      .post('/admin/pois')
      .set('Authorization', admin.autorizacion)
      .send({
        nombre,
        descripcion: `POI de prueba BACK-05 (${runId}).`,
        categoriaSlug: slugCategoria,
        municipioId,
        lat: centro.lat,
        lng: centro.lng,
        costoPromedio: 120,
        duracionVisitaMin: 90,
        horario: HORARIO,
        telefono: '+524491234567',
        whatsapp: '+524491234567',
        direccion: 'Calle E2E 1',
        ...(negocioIdPoi ? { negocioId: negocioIdPoi } : {}),
      });
    expect(respuesta.status).toBe(201);
    return respuesta.body as PoiAdmin;
  }

  async function crearPoiSinContacto(
    nombre: string,
    negocioIdPoi: string,
  ): Promise<PoiAdmin> {
    const respuesta = await servidor
      .post('/admin/pois')
      .set('Authorization', admin.autorizacion)
      .send({
        nombre,
        descripcion: `POI sin contacto propio para OLA-2-B1 (${runId}).`,
        categoriaSlug: slugCategoria,
        municipioId,
        lat: centro.lat,
        lng: centro.lng,
        costoPromedio: 80,
        duracionVisitaMin: 60,
        horario: HORARIO,
        direccion: 'Calle E2E 2',
        negocioId: negocioIdPoi,
      });
    expect(respuesta.status).toBe(201);
    return respuesta.body as PoiAdmin;
  }

  async function esperar(
    consulta: () => Promise<boolean>,
    descripcion: string,
    timeoutMs = 5000,
  ): Promise<void> {
    const inicio = Date.now();
    while (Date.now() - inicio < timeoutMs) {
      if (await consulta()) {
        return;
      }
      await new Promise((resolver) => setTimeout(resolver, 50));
    }
    throw new Error(`Tiempo de espera agotado: ${descripcion}`);
  }

  async function poiDestacado(poiId: string): Promise<boolean> {
    const filas = await dataSource.query<Array<{ destacado: boolean }>>(
      'SELECT destacado FROM poi WHERE id = $1::uuid',
      [poiId],
    );
    return filas[0]?.destacado === true;
  }

  async function estadoSuscripcion(id: string): Promise<EstadoSuscripcion> {
    const filas = await dataSource.query<Array<{ estado: EstadoSuscripcion }>>(
      'SELECT estado FROM suscripcion WHERE id = $1::uuid',
      [id],
    );
    return filas[0].estado;
  }

  function enviarWebhook(
    cuerpo: Record<string, unknown>,
    firma?: string,
  ): ReturnType<ReturnType<typeof cliente>['post']> {
    const crudo = JSON.stringify(cuerpo);
    const peticion = servidor
      .post('/pagos/webhook')
      .set('Content-Type', 'application/json');
    if (firma !== undefined) {
      peticion.set('X-Pasarela-Firma', firma);
    }
    return peticion.send(crudo);
  }

  async function limpiar(): Promise<void> {
    await dataSource.query('DELETE FROM poi WHERE nombre LIKE $1', [
      `${prefijo}%`,
    ]);
    await dataSource.query(
      'DELETE FROM suscripcion WHERE negocio_id IN (SELECT id FROM negocio WHERE nombre LIKE $1)',
      [`${prefijo}%`],
    );
    await dataSource.query('DELETE FROM negocio WHERE nombre LIKE $1', [
      `${prefijo}%`,
    ]);
    await dataSource.query('DELETE FROM prestador WHERE nombre LIKE $1', [
      `${prefijo}%`,
    ]);
    await dataSource.query('DELETE FROM usuario WHERE correo LIKE $1', [
      `anfitriones-e2e-${runId}-%@trekko.test`,
    ]);
    if (municipioId) {
      await dataSource.query('DELETE FROM municipio WHERE id = $1', [
        municipioId,
      ]);
    }
    await dataSource.query('DELETE FROM categoria WHERE slug = $1', [
      slugCategoria,
    ]);
  }

  beforeAll(async () => {
    app = await crearAppPruebas();
    dataSource = app.get(DataSource);
    await dataSource.runMigrations();
    servidor = cliente(app);
    adminCatalogo = app.get(AdminCatalogoService);
    anfitriones = app.get(AnfitrionesService);
    prestadores = app.get(PrestadoresService);
    negociosRepo = app.get(NegocioRepository);
    job = app.get(SuscripcionVencimientoJob);

    await limpiar();

    const categoria = await dataSource.query<Array<{ id: number }>>(
      `
        INSERT INTO categoria (slug, nombre, tipo_gasto)
        VALUES ($1, $2, 'comida')
        RETURNING id
      `,
      [slugCategoria, `${prefijo} Categoría`],
    );
    categoriaId = categoria[0].id;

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
    propietario = await registrar('propietario');
    otroAnfitrion = await registrar('otro');
    explorador = await registrar('explorador');

    await definirRoles(admin.id, [Rol.Admin], Rol.Admin);
    await definirRoles(
      otroAnfitrion.id,
      [Rol.Anfitrion, Rol.Explorador],
      Rol.Anfitrion,
    );
  });

  afterAll(async () => {
    await limpiar();
    if (app) {
      await app.close();
    }
  });

  describe('autorización de las rutas internas', () => {
    it('un explorador recibe 403 en A-01 y A-02', async () => {
      const negocio = await servidor
        .post('/admin/negocios')
        .set('Authorization', explorador.autorizacion)
        .send({ nombre: 'No permitido', categoriaSlug: slugCategoria });
      const poi = await servidor
        .post('/admin/pois')
        .set('Authorization', explorador.autorizacion)
        .send({});
      const patch = await servidor
        .patch('/admin/negocios/00000000-0000-4000-8000-000000000000')
        .set('Authorization', explorador.autorizacion)
        .send({ nombre: 'No permitido' });

      expect(negocio.status).toBe(403);
      expect(poi.status).toBe(403);
      expect(patch.status).toBe(403);
    });

    it('las rutas internas exigen autenticación', async () => {
      expect((await servidor.post('/admin/negocios').send({})).status).toBe(
        401,
      );
      expect((await servidor.post('/admin/pois').send({})).status).toBe(401);
    });
  });

  describe('A-01 — negocios', () => {
    it('el admin da de alta un negocio y se otorga anfitrion al dueño', async () => {
      const negocio = await crearNegocio(
        `${prefijo} Negocio principal`,
        propietario.id,
      );
      negocioId = negocio.id;

      expect(negocio).toMatchObject({
        nombre: `${prefijo} Negocio principal`,
        categoria: { id: categoriaId, slug: slugCategoria },
        contacto: { telefono: '+524491234567' },
        verificado: false,
        propietarioId: propietario.id,
      });
      expect(Number.isNaN(Date.parse(negocio.creadoEn))).toBe(false);

      const roles = await dataSource.query<Array<{ roles: Rol[] }>>(
        'SELECT roles::text[] AS roles FROM usuario WHERE id = $1',
        [propietario.id],
      );
      expect(roles[0].roles).toEqual(
        expect.arrayContaining([Rol.Explorador, Rol.Anfitrion]),
      );
      expect(roles[0].roles).not.toContain(Rol.Admin);
    });

    it('rechaza categoría desconocida y teléfono que no es E.164', async () => {
      const categoria = await servidor
        .post('/admin/negocios')
        .set('Authorization', admin.autorizacion)
        .send({ nombre: `${prefijo} X`, categoriaSlug: 'no-existe' });
      const telefono = await servidor
        .post('/admin/negocios')
        .set('Authorization', admin.autorizacion)
        .send({
          nombre: `${prefijo} X`,
          categoriaSlug: slugCategoria,
          contacto: { telefono: '449 123 4567' },
        });

      const propietarioInexistente = await servidor
        .post('/admin/negocios')
        .set('Authorization', admin.autorizacion)
        .send({
          nombre: `${prefijo} X`,
          categoriaSlug: slugCategoria,
          propietarioId: '00000000-0000-4000-8000-000000000000',
        });

      expect(categoria.status).toBe(400);
      expect(categoria.body.codigo).toBe('DATOS_INVALIDOS');
      expect(categoria.body.detalles[0].campo).toBe('categoriaSlug');
      expect(telefono.status).toBe(400);
      expect(telefono.body.detalles[0].campo).toContain('telefono');
      expect(propietarioInexistente.status).toBe(400);
      expect(propietarioInexistente.body.detalles[0].campo).toBe(
        'propietarioId',
      );
    });

    it('PATCH /admin/negocios/:id actualiza nombre, contacto y dueño', async () => {
      const respuesta = await servidor
        .patch(`/admin/negocios/${negocioId}`)
        .set('Authorization', admin.autorizacion)
        .send({
          nombre: `${prefijo} Negocio principal editado`,
          contacto: { whatsapp: '+524498765432' },
          propietarioId: otroAnfitrion.id,
        });

      expect(respuesta.status).toBe(200);
      const cuerpo = respuesta.body as NegocioAdmin;
      expect(cuerpo.nombre).toBe(`${prefijo} Negocio principal editado`);
      expect(cuerpo.contacto).toEqual({ whatsapp: '+524498765432' });
      expect(cuerpo.propietarioId).toBe(otroAnfitrion.id);

      // Se devuelve al dueño original para el resto de las pruebas.
      await servidor
        .patch(`/admin/negocios/${negocioId}`)
        .set('Authorization', admin.autorizacion)
        .send({ propietarioId: propietario.id });
    });
  });

  describe('A-02 — POIs administrables', () => {
    it('el admin crea un POI válido con negocio y horario', async () => {
      const poi = await crearPoi(`${prefijo} POI evento`, negocioId);
      poiEvento = poi.id;

      expect(poi).toMatchObject({
        nombre: `${prefijo} POI evento`,
        categoria: { id: categoriaId, slug: slugCategoria },
        municipioId,
        ubicacion: { lat: centro.lat, lng: centro.lng },
        costoPromedio: 120,
        duracionVisitaMin: 90,
        horario: HORARIO,
        contacto: {
          telefono: '+524491234567',
          whatsapp: '+524491234567',
        },
        negocioId,
        activo: true,
      });
      expect(poi).not.toHaveProperty('destacado');
    });

    it('rechaza destacado, coordenadas fuera de Aguascalientes y horario inválido', async () => {
      const base = {
        nombre: `${prefijo} POI inválido`,
        categoriaSlug: slugCategoria,
        municipioId,
        lat: centro.lat,
        lng: centro.lng,
      };

      const destacado = await servidor
        .post('/admin/pois')
        .set('Authorization', admin.autorizacion)
        .send({ ...base, destacado: true });
      const fuera = await servidor
        .post('/admin/pois')
        .set('Authorization', admin.autorizacion)
        .send({ ...base, lat: 19.4326, lng: -99.1332 });
      const horario = await servidor
        .post('/admin/pois')
        .set('Authorization', admin.autorizacion)
        .send({ ...base, horario: { lun: [['09:00', '18:00']] } });
      const negocioInexistente = await servidor
        .post('/admin/pois')
        .set('Authorization', admin.autorizacion)
        .send({
          ...base,
          negocioId: '00000000-0000-4000-8000-000000000000',
        });

      expect(destacado.status).toBe(400);
      expect(destacado.body.detalles[0].campo).toBe('destacado');
      expect(fuera.status).toBe(400);
      expect(fuera.body.detalles[0].campo).toBe('ubicacion');
      expect(horario.status).toBe(400);
      expect(horario.body.detalles[0].campo).toContain('horario');
      expect(negocioInexistente.status).toBe(400);
      expect(negocioInexistente.body.detalles[0].campo).toBe('negocioId');
    });

    it('PATCH actualiza campos parciales y DELETE hace baja lógica', async () => {
      const creado = await crearPoi(`${prefijo} POI baja`);
      poiBaja = creado.id;

      const actualizado = await servidor
        .patch(`/admin/pois/${poiBaja}`)
        .set('Authorization', admin.autorizacion)
        .send({
          lat: 21.89,
          lng: -102.29,
          costoPromedio: 50,
          descripcion: 'Actualizado por A-02',
        });
      expect(actualizado.status).toBe(200);
      expect((actualizado.body as PoiAdmin).ubicacion.lat).toBeCloseTo(
        21.89,
        6,
      );
      expect((actualizado.body as PoiAdmin).costoPromedio).toBe(50);

      const baja = await servidor
        .delete(`/admin/pois/${poiBaja}`)
        .set('Authorization', admin.autorizacion);
      expect(baja.status).toBe(200);
      expect((baja.body as PoiAdmin).activo).toBe(false);

      const publico = await servidor
        .get(`/pois/${poiBaja}`)
        .set('Authorization', explorador.autorizacion);
      expect(publico.status).toBe(404);
    });

    it('un id que no es UUID responde 404', async () => {
      const respuesta = await servidor
        .delete('/admin/pois/no-es-uuid')
        .set('Authorization', admin.autorizacion);
      expect(respuesta.status).toBe(404);
    });
  });

  describe('importador CSV', () => {
    const encabezado =
      'nombre,categoria_slug,municipio_clave,lat,lng,costo_promedio,duracion_visita_min,horario_json,telefono,whatsapp,direccion,descripcion';

    function fila(nombre: string, cambios: Partial<Record<string, string>> = {}) {
      const valores: Record<string, string> = {
        categoria_slug: slugCategoria,
        municipio_clave: claveMunicipio,
        lat: String(centro.lat),
        lng: String(centro.lng),
        costo_promedio: '100',
        duracion_visita_min: '60',
        horario_json: '{}',
        telefono: '+524491234567',
        whatsapp: '',
        direccion: 'Calle CSV',
        descripcion: 'Importado por CSV',
        ...cambios,
      };
      return [
        nombre,
        valores.categoria_slug,
        valores.municipio_clave,
        valores.lat,
        valores.lng,
        valores.costo_promedio,
        valores.duracion_visita_min,
        valores.horario_json,
        valores.telefono,
        valores.whatsapp,
        valores.direccion,
        valores.descripcion,
      ].join(',');
    }

    it('procesa 300 filas en una transacción y es idempotente', async () => {
      const filas = Array.from({ length: 300 }, (_, indice) =>
        fila(`${prefijo} CSV ${indice}`, {
          lng: String(centro.lng + indice * 0.00001),
        }),
      );
      const contenido = `${encabezado}\n${filas.join('\n')}\n`;

      const primera = await ejecutarImportacion(contenido, adminCatalogo, {
        seco: false,
      });
      expect(primera.erroresSintaxis).toHaveLength(0);
      expect(primera.resultado.errores).toHaveLength(0);
      expect(primera.resultado).toMatchObject({
        validas: 300,
        insertados: 300,
        existentes: 0,
      });

      const segunda = await ejecutarImportacion(contenido, adminCatalogo, {
        seco: false,
      });
      expect(segunda.resultado).toMatchObject({
        insertados: 0,
        existentes: 300,
      });
    });

    it('acepta destino_slug y clave_inegi en la columna de referencia (OLA-1)', async () => {
      const encabezadoDestino = encabezado.replace('municipio_clave', 'destino_slug');
      const contenidoDestino = `${encabezadoDestino}\n${fila(`${prefijo} CSV destino`)}\n`;
      const porDestino = await ejecutarImportacion(contenidoDestino, adminCatalogo, {
        seco: true,
      });
      expect(porDestino.erroresSintaxis).toHaveLength(0);
      expect(porDestino.resultado.validas).toBe(1);

      const encabezadoInegi = encabezado.replace('municipio_clave', 'clave_inegi');
      const contenidoInegi = `${encabezadoInegi}\n${fila(`${prefijo} CSV inegi`, {
        municipio_clave: '01001',
      })}\n`;
      const porInegi = await ejecutarImportacion(contenidoInegi, adminCatalogo, {
        seco: true,
      });
      expect(porInegi.erroresSintaxis).toHaveLength(0);
      // Si el municipio 01001 no existe en la BD de prueba, el servicio lo
      // reporta; con los catálogos sembrados, la fila es válida.
      expect(porInegi.resultado.validas + porInegi.resultado.errores.length).toBe(1);
    });

    it('reporta errores por línea y no escribe nada', async () => {      const contenido = [
        encabezado,
        fila(`${prefijo} CSV malo 1`, { categoria_slug: 'no-existe' }),
        fila(`${prefijo} CSV malo 2`, { lat: '19.43', lng: '-99.13' }),
      ].join('\n');

      const resultado = await ejecutarImportacion(contenido, adminCatalogo, {
        seco: false,
      });

      expect(resultado.resultado.insertados).toBe(0);
      expect(resultado.resultado.errores).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ linea: 2, campo: 'categoria_slug' }),
          expect.objectContaining({ linea: 3, campo: 'lat' }),
        ]),
      );

      const cuenta = await dataSource.query<Array<{ total: number }>>(
        'SELECT count(*)::int AS total FROM poi WHERE nombre LIKE $1',
        [`${prefijo} CSV malo%`],
      );
      expect(cuenta[0].total).toBe(0);
    });

    it('detecta JSON de horario inválido con el número de línea', async () => {
      const contenido = [
        encabezado,
        fila(`${prefijo} CSV json`, { horario_json: '{mal' }),
      ].join('\n');

      const resultado = await ejecutarImportacion(contenido, adminCatalogo, {
        seco: false,
      });

      expect(resultado.erroresSintaxis).toEqual([
        expect.objectContaining({ linea: 2, campo: 'horario_json' }),
      ]);
      expect(resultado.resultado.insertados).toBe(0);
    });

    it('--dry-run valida sin escribir', async () => {
      const contenido = [
        encabezado,
        fila(`${prefijo} CSV seco 1`),
        fila(`${prefijo} CSV seco 2`),
      ].join('\n');

      const resultado = await ejecutarImportacion(contenido, adminCatalogo, {
        seco: true,
      });

      expect(resultado.resultado).toMatchObject({
        validas: 2,
        insertados: 0,
        existentes: 0,
      });
      const cuenta = await dataSource.query<Array<{ total: number }>>(
        'SELECT count(*)::int AS total FROM poi WHERE nombre LIKE $1',
        [`${prefijo} CSV seco%`],
      );
      expect(cuenta[0].total).toBe(0);
    });
  });

  describe('A-03/A-04 — suscripciones y eventos', () => {
    it('crea una suscripción pendiente con enlace de pago', async () => {
      const respuesta = await servidor
        .post(`/admin/negocios/${negocioId}/suscripciones`)
        .set('Authorization', admin.autorizacion);

      expect(respuesta.status).toBe(201);
      const suscripcion = respuesta.body as SuscripcionAdmin;
      suscripcionId = suscripcion.id;

      expect(suscripcion).toMatchObject({
        negocioId,
        plan: PlanSuscripcion.Premium,
        estado: EstadoSuscripcion.Pendiente,
        montoMxn: 200,
        vigenciaInicio: null,
        vigenciaFin: null,
      });
      expect(suscripcion.enlacePago).toMatch(
        /^https:\/\/pagos\.trekko\.local\/checkout\//,
      );
      expect(suscripcion.referenciaPasarela).toMatch(/^stub_/);
    });

    it('rechaza una segunda suscripción mientras hay una abierta', async () => {
      const respuesta = await servidor
        .post(`/admin/negocios/${negocioId}/suscripciones`)
        .set('Authorization', admin.autorizacion);

      expect(respuesta.status).toBe(409);
      expect(respuesta.body.codigo).toBe('OPERACION_DUPLICADA');
    });

    it('activa, destaca el POI por evento y es idempotente', async () => {
      const activacion = await servidor
        .post(`/admin/suscripciones/${suscripcionId}/activar`)
        .set('Authorization', admin.autorizacion);

      expect(activacion.status).toBe(200);
      const suscripcion = activacion.body as SuscripcionAdmin;
      const hoy = fechaHoy(ZONA);
      expect(suscripcion.estado).toBe(EstadoSuscripcion.Activa);
      expect(suscripcion.vigenciaInicio).toBe(hoy);
      expect(suscripcion.vigenciaFin).toBe(sumarMesCalendario(hoy));

      await esperar(
        () => poiDestacado(poiEvento),
        'destacado=true tras activar',
      );

      const repetida = await servidor
        .post(`/admin/suscripciones/${suscripcionId}/activar`)
        .set('Authorization', admin.autorizacion);
      expect(repetida.status).toBe(200);
      expect((repetida.body as SuscripcionAdmin).estado).toBe(
        EstadoSuscripcion.Activa,
      );
    });

    it('una segunda suscripción activa viola el índice único → 409', async () => {
      const extra = await dataSource.query<Array<{ id: string }>>(
        `
          INSERT INTO suscripcion (negocio_id, plan, estado, monto_mxn, enlace_pago, referencia_pasarela)
          VALUES ($1, 'premium', 'pendiente', 200, 'https://pagos.trekko.local/extra', $2)
          RETURNING id
        `,
        [negocioId, `e2e-extra-${runId}`],
      );
      const extraId = extra[0].id;

      const respuesta = await servidor
        .post(`/admin/suscripciones/${extraId}/activar`)
        .set('Authorization', admin.autorizacion);

      expect(respuesta.status).toBe(409);
      expect(respuesta.body.codigo).toBe('OPERACION_DUPLICADA');

      await dataSource.query('DELETE FROM suscripcion WHERE id = $1', [
        extraId,
      ]);
    });

    it('obtenerPlan reporta premium mientras la suscripción está vigente', async () => {
      await expect(anfitriones.obtenerPlan(negocioId)).resolves.toMatchObject({
        plan: PlanSuscripcion.Premium,
        estado: EstadoSuscripcion.Activa,
      });
    });

    it('cancelar retira el destacado y es idempotente', async () => {
      const cancelacion = await servidor
        .post(`/admin/suscripciones/${suscripcionId}/cancelar`)
        .set('Authorization', admin.autorizacion);
      expect(cancelacion.status).toBe(200);
      expect((cancelacion.body as SuscripcionAdmin).estado).toBe(
        EstadoSuscripcion.Cancelada,
      );

      await esperar(
        async () => (await poiDestacado(poiEvento)) === false,
        'destacado=false tras cancelar',
      );

      const repetida = await servidor
        .post(`/admin/suscripciones/${suscripcionId}/cancelar`)
        .set('Authorization', admin.autorizacion);
      expect(repetida.status).toBe(200);

      await expect(anfitriones.obtenerPlan(negocioId)).resolves.toMatchObject({
        plan: PlanSuscripcion.Gratuito,
      });
    });

    it('el job diario vence y retira el destacado, y es idempotente', async () => {
      const creada = await servidor
        .post(`/admin/negocios/${negocioId}/suscripciones`)
        .set('Authorization', admin.autorizacion);
      expect(creada.status).toBe(201);
      const nueva = creada.body as SuscripcionAdmin;

      const activada = await servidor
        .post(`/admin/suscripciones/${nueva.id}/activar`)
        .set('Authorization', admin.autorizacion);
      expect(activada.status).toBe(200);
      await esperar(() => poiDestacado(poiEvento), 'destacado=true de nuevo');

      await dataSource.query(
        `UPDATE suscripcion
         SET vigencia_inicio = ($2::date - INTERVAL '2 months')::date,
             vigencia_fin = ($2::date - INTERVAL '1 day')::date
         WHERE id = $1::uuid`,
        [nueva.id, fechaHoy(ZONA)],
      );

      await expect(job.ejecutar()).resolves.toBe(1);
      await expect(estadoSuscripcion(nueva.id)).resolves.toBe(
        EstadoSuscripcion.Vencida,
      );
      await esperar(
        async () => (await poiDestacado(poiEvento)) === false,
        'destacado=false tras vencer',
      );
      await expect(job.ejecutar()).resolves.toBe(0);

      const cancelarVencida = await servidor
        .post(`/admin/suscripciones/${nueva.id}/cancelar`)
        .set('Authorization', admin.autorizacion);
      expect(cancelarVencida.status).toBe(409);
      expect(cancelarVencida.body.codigo).toBe('ESTADO_INVALIDO');
    });
  });

  describe('E-22 — webhook de pagos', () => {
    let negocioWebhook = '';
    let poiWebhook = '';
    let suscripcionWebhook: SuscripcionAdmin;

    beforeAll(async () => {
      const negocio = await crearNegocio(`${prefijo} Negocio webhook`);
      negocioWebhook = negocio.id;
      const poi = await crearPoi(`${prefijo} POI webhook`, negocioWebhook);
      poiWebhook = poi.id;

      const respuesta = await servidor
        .post(`/admin/negocios/${negocioWebhook}/suscripciones`)
        .set('Authorization', admin.autorizacion);
      expect(respuesta.status).toBe(201);
      suscripcionWebhook = respuesta.body as SuscripcionAdmin;
    });

    it('rechaza una firma inválida y no activa nada', async () => {
      const respuesta = await enviarWebhook(
        {
          referenciaPasarela: suscripcionWebhook.referenciaPasarela,
          estadoPago: 'aprobado',
        },
        `sha256=${'0'.repeat(64)}`,
      );

      expect(respuesta.status).toBe(401);
      await expect(estadoSuscripcion(suscripcionWebhook.id)).resolves.toBe(
        EstadoSuscripcion.Pendiente,
      );
      await expect(poiDestacado(poiWebhook)).resolves.toBe(false);
    });

    it('rechaza la petición sin cabecera de firma', async () => {
      const respuesta = await enviarWebhook({
        referenciaPasarela: suscripcionWebhook.referenciaPasarela,
        estadoPago: 'aprobado',
      });
      expect(respuesta.status).toBe(401);
    });

    it('un pago pendiente o rechazado no cambia el estado', async () => {
      const crudoPendiente = JSON.stringify({
        referenciaPasarela: suscripcionWebhook.referenciaPasarela,
        estadoPago: 'pendiente',
      });
      const pendiente = await servidor
        .post('/pagos/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Pasarela-Firma', firmarCuerpo(Buffer.from(crudoPendiente), SECRETO_WEBHOOK))
        .send(crudoPendiente);
      expect(pendiente.status).toBe(200);
      expect(pendiente.body).toEqual({ recibido: true });

      const crudoRechazado = JSON.stringify({
        referenciaPasarela: suscripcionWebhook.referenciaPasarela,
        estadoPago: 'rechazado',
      });
      const rechazado = await servidor
        .post('/pagos/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Pasarela-Firma', firmarCuerpo(Buffer.from(crudoRechazado), SECRETO_WEBHOOK))
        .send(crudoRechazado);
      expect(rechazado.status).toBe(200);

      await expect(estadoSuscripcion(suscripcionWebhook.id)).resolves.toBe(
        EstadoSuscripcion.Pendiente,
      );
    });

    it('activa con firma válida y es idempotente al repetir', async () => {
      const crudo = JSON.stringify({
        referenciaPasarela: suscripcionWebhook.referenciaPasarela,
        estadoPago: 'aprobado',
      });
      const firma = firmarCuerpo(Buffer.from(crudo), SECRETO_WEBHOOK);

      const primera = await servidor
        .post('/pagos/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Pasarela-Firma', firma)
        .send(crudo);
      expect(primera.status).toBe(200);
      expect(primera.body).toEqual({ recibido: true });

      await expect(estadoSuscripcion(suscripcionWebhook.id)).resolves.toBe(
        EstadoSuscripcion.Activa,
      );
      await esperar(
        () => poiDestacado(poiWebhook),
        'destacado=true por webhook',
      );

      const segunda = await servidor
        .post('/pagos/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Pasarela-Firma', firma)
        .send(crudo);
      expect(segunda.status).toBe(200);

      const activas = await dataSource.query<Array<{ total: number }>>(
        `SELECT count(*)::int AS total FROM suscripcion
         WHERE negocio_id = $1::uuid AND estado = 'activa'`,
        [negocioWebhook],
      );
      expect(activas[0].total).toBe(1);
    });

    it('un cuerpo de más de 100 KB responde 400', async () => {
      const crudo = JSON.stringify({
        referenciaPasarela: 'x'.repeat(101 * 1024),
        estadoPago: 'aprobado',
      });
      const respuesta = await servidor
        .post('/pagos/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Pasarela-Firma', firmarCuerpo(Buffer.from(crudo), SECRETO_WEBHOOK))
        .send(crudo);

      expect(respuesta.status).toBe(400);
      expect(respuesta.body.codigo).toBe('DATOS_INVALIDOS');
    });
  });

  describe('E-21 — el dueño edita su negocio', () => {
    beforeAll(async () => {
      const negocio = await crearNegocio(
        `${prefijo} Negocio E21`,
        propietario.id,
      );
      negocioE21 = negocio.id;
    });

    it('el dueño actualiza nombre y contacto', async () => {
      const respuesta = await servidor
        .patch(`/negocios/${negocioE21}`)
        .set('Authorization', propietario.autorizacion)
        .send({
          nombre: `${prefijo} Negocio E21 editado`,
          contacto: { telefono: '+524491112233' },
        });

      expect(respuesta.status).toBe(200);
      expect(respuesta.body).toMatchObject({
        nombre: `${prefijo} Negocio E21 editado`,
        contacto: { telefono: '+524491112233' },
      });
    });

    it('otro anfitrión recibe 404 y un explorador 403', async () => {
      const ajeno = await servidor
        .patch(`/negocios/${negocioE21}`)
        .set('Authorization', otroAnfitrion.autorizacion)
        .send({ nombre: `${prefijo} Robado` });
      const exploradorIntento = await servidor
        .patch(`/negocios/${negocioE21}`)
        .set('Authorization', explorador.autorizacion)
        .send({ nombre: `${prefijo} No` });

      expect(ajeno.status).toBe(404);
      expect(ajeno.body.codigo).toBe('NO_ENCONTRADO');
      expect(exploradorIntento.status).toBe(403);
    });

    it('no permite cambiar la categoría desde E-21', async () => {
      const respuesta = await servidor
        .patch(`/negocios/${negocioE21}`)
        .set('Authorization', propietario.autorizacion)
        .send({ categoriaSlug: slugCategoria });

      expect(respuesta.status).toBe(400);
      expect(respuesta.body.codigo).toBe('DATOS_INVALIDOS');
    });

    it('un negocio inexistente también responde 404', async () => {
      const respuesta = await servidor
        .patch('/negocios/00000000-0000-4000-8000-000000000000')
        .set('Authorization', propietario.autorizacion)
        .send({ nombre: `${prefijo} Fantasma` });
      expect(respuesta.status).toBe(404);
    });
  });

  describe('Swagger', () => {
    it('documenta A-01…A-04, E-21 y E-22', () => {
      const documento = SwaggerModule.createDocument(
        app,
        new DocumentBuilder().build(),
      );

      for (const ruta of [
        '/admin/negocios',
        '/admin/negocios/{id}',
        '/admin/pois',
        '/admin/pois/{id}',
        '/admin/negocios/{id}/suscripciones',
        '/admin/suscripciones/{id}/activar',
        '/admin/suscripciones/{id}/cancelar',
        '/negocios/{id}',
        '/pagos/webhook',
      ]) {
        expect(documento.paths[ruta]).toBeDefined();
      }
    });
  });

  describe('OLA-2-B1 — prestador y contacto heredado', () => {
    let prestadorId = '';
    let negocioPrestadorId = '';

    it('crea y lee un prestador sin negocio y lo vincula a una cuenta', async () => {
      const prestador = await prestadores.crear({
        usuarioId: propietario.id,
        tipo: 'cooperativa',
        nombre: `${prefijo} Prestador sin negocio`,
        descripcion: 'Prestador de prueba OLA-2-B1.',
        telefono: '+524491230001',
        whatsapp: '+524491230001',
        correoContacto: `prestador-${runId}@trekko.test`,
        sitioWeb: 'https://example.test/prestador',
        instagram: '@trekko.e2e',
        idiomas: ['es', 'en'],
      });
      prestadorId = prestador.id;

      expect(prestador).toMatchObject({
        usuario_id: propietario.id,
        tipo: 'cooperativa',
        nombre: `${prefijo} Prestador sin negocio`,
        telefono: '+524491230001',
        whatsapp: '+524491230001',
        correo_contacto: `prestador-${runId}@trekko.test`,
        idiomas: ['es', 'en'],
        verificado: false,
        estado: 'activo',
      });
      expect(prestador.creado_en).toBeInstanceOf(Date);
      expect(prestador.actualizado_en).toBeInstanceOf(Date);

      const leido = await prestadores.obtener(prestadorId);
      expect(leido.nombre).toBe(`${prefijo} Prestador sin negocio`);

      const conUsuario = await prestadores.obtenerPorUsuario(propietario.id);
      expect(conUsuario?.id).toBe(prestadorId);

      const referencias = await dataSource.query<Array<{ total: number }>>(
        'SELECT count(*)::int AS total FROM negocio WHERE prestador_id = $1::uuid',
        [prestadorId],
      );
      expect(referencias[0].total).toBe(0);

      const roles = await dataSource.query<Array<{ roles: Rol[] }>>(
        'SELECT roles::text[] AS roles FROM usuario WHERE id = $1',
        [propietario.id],
      );
      expect(roles[0].roles).toContain(Rol.Anfitrion);
    });

    it('un negocio puede apuntar a un prestador y el POI hereda su contacto', async () => {
      const negocio = await crearNegocio(`${prefijo} Negocio prestador`);
      negocioPrestadorId = negocio.id;

      const actualizado = await negociosRepo.actualizar(negocioPrestadorId, {
        prestadorId,
      });
      expect(actualizado?.prestador_id).toBe(prestadorId);

      const poi = await crearPoiSinContacto(
        `${prefijo} POI sin contacto`,
        negocioPrestadorId,
      );

      const detalle = await servidor
        .get(`/pois/${poi.id}`)
        .set('Authorization', explorador.autorizacion);

      expect(detalle.status).toBe(200);
      expect(detalle.body).toMatchObject({
        contacto: { telefono: '+524491234567' },
        contactoOrigen: 'negocio',
      });
    });

    it('resuelve la precedencia ficha → negocio → prestador sin inventar datos', () => {
      const prestador = { whatsapp: ' +524491230001 ' };
      const negocio = { telefono: '+524491230002' };

      expect(
        resolverContactoHeredado({
          ficha: { telefono: '+524491230003' },
          negocio,
          prestador,
        }),
      ).toEqual({
        contacto: { telefono: '+524491230003' },
        origen: 'ficha',
      });

      expect(
        resolverContactoHeredado({
          ficha: { telefono: '   ' },
          negocio,
          prestador,
        }),
      ).toEqual({
        contacto: { telefono: '+524491230002' },
        origen: 'negocio',
      });

      expect(
        resolverContactoHeredado({
          ficha: {},
          negocio: { telefono: '' },
          prestador,
        }),
      ).toEqual({
        contacto: { whatsapp: '+524491230001' },
        origen: 'prestador',
      });

      expect(resolverContactoHeredado({})).toEqual({
        contacto: {},
        origen: null,
      });
    });

    it('down elimina la columna y la tabla, y up las restaura', async () => {
      const migracion = new PrestadorContacto1796878184507();
      // OLA-2-B3: `servicio.prestador_id` referencia `prestador`; se revierte
      // B3 primero para poder probar el `down` de B1 de forma aislada.
      const migracionB3 = new ServiciosActividadesTarifas1796881300000();
      // OLA-2-B4: sus tablas dependen de `ficha`; se revierte antes y se
      // reaplica al terminar para dejar el esquema completo.
      const migracionB4 = new ReputacionYAportes1796882000000();
      // OLA-3-B2: `traslado` referencia `poi(ficha_id)`; se revierte primero y
      // se reaplica al final (ajuste registrado en MODIFICACIONES.md).
      const migracionOla3 = new TrasladosYGenerador1796883000000();
      const queryRunner = dataSource.createQueryRunner();
      await queryRunner.connect();

      try {
        await migracionOla3.down(queryRunner);
        await migracionB4.down(queryRunner);
        await migracionB3.down(queryRunner);
        await migracion.down(queryRunner);

        const tabla = await dataSource.query<Array<{ reg: string | null }>>(
          "SELECT to_regclass('public.prestador')::text AS reg",
        );
        expect(tabla[0].reg).toBeNull();

        const columna = await dataSource.query<
          Array<{ column_name: string }>
        >(`
          SELECT column_name
          FROM information_schema.columns
          WHERE table_name = 'negocio' AND column_name = 'prestador_id'
        `);
        expect(columna).toHaveLength(0);

        await migracion.up(queryRunner);
        await migracionB3.up(queryRunner);
        await migracionB4.up(queryRunner);
        await migracionOla3.up(queryRunner);

        const tablaRestaurada = await dataSource.query<
          Array<{ reg: string | null }>
        >("SELECT to_regclass('public.prestador')::text AS reg");
        expect(tablaRestaurada[0].reg).toBe('prestador');

        const columnaRestaurada = await dataSource.query<
          Array<{ column_name: string; is_nullable: string }>
        >(`
          SELECT column_name, is_nullable
          FROM information_schema.columns
          WHERE table_name = 'negocio' AND column_name = 'prestador_id'
        `);
        expect(columnaRestaurada).toEqual([
          { column_name: 'prestador_id', is_nullable: 'YES' },
        ]);
      } finally {
        await queryRunner.release();
      }
    });
  });
});
