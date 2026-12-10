import type { INestApplication } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  type Actividad,
  type Aporte,
  type CheckIn,
  type DuracionObservada,
  type EstadoFavorito,
  type EstadoFavoritoConsulta,
  type FichaAdmin,
  type FichaDetalle,
  type Lugar,
  type NegocioAdmin,
  type NegocioPropio,
  type PrestadorDetalle,
  type PrestadorPropio,
  type Resena,
  type ResenaFicha,
  type RespuestaAuth,
  type RespuestaPaginada,
  type Ruta,
  type RutaDerivada,
  type Servicio,
  type Tarifa,
} from '@trekko/contracts';
import { DataSource } from 'typeorm';
import { cliente, crearAppPruebas } from './crear-app';

/**
 * OLA-2-B5 — API de prestador, servicios, tarifas y reseñas (parte API).
 *
 * Datos efímeros con prefijo `[E2E-OLA2-<runId>]` y limpieza en `afterAll`.
 * Corre contra `trekko_test`; nunca toca `trekko_dev`.
 */

const PASSWORD = 'Clave-E2E-Ola2-123';
const CENTRO = { lat: 21.88, lng: -102.3 };
const PUNTO = `ST_SetSRID(ST_MakePoint(${CENTRO.lng}, ${CENTRO.lat}), 4326)`;

describe('OLA-2-B5 — API de prestador, servicios, tarifas y reseñas', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let servidor: ReturnType<typeof cliente>;

  const runId = String(Date.now());
  const prefijo = `[E2E-OLA2-${runId}]`;
  const slugCategoria = `e2e-ola2-${runId}`;
  const claveMunicipio = `e2e-ola2-mun-${runId}`;

  let municipioId = 0;
  let categoriaId = 0;

  let prestador: { id: string; autorizacion: string };
  let ajeno: { id: string; autorizacion: string };
  let admin: { id: string; autorizacion: string };

  let prestadorId = '';
  let negocioId = '';
  let negocio2Id = '';
  let lugarId = '';
  let lugar2Id = '';
  let lugarConContactoId = '';
  let servicioGuiaId = '';
  let servicioRentaId = '';
  let actividadId = '';
  let tarifaBaseId = '';
  let checkInId = '';
  let resenaId = '';
  let aporteId = '';
  let rutaId = '';
  let fichaSemillaId = '';

  async function registrar(
    etiqueta: string,
  ): Promise<{ id: string; autorizacion: string }> {
    const respuesta = await servidor.post('/auth/register').send({
      nombre: `${prefijo} ${etiqueta}`,
      correo: `ola2-e2e-${runId}-${etiqueta}@trekko.test`,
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

  async function hacerAdmin(usuarioId: string): Promise<void> {
    await dataSource.query(
      `
        UPDATE usuario
        SET roles = ARRAY['explorador','admin']::rol_usuario[],
            modo_activo = 'admin'::rol_usuario
        WHERE id = $1::uuid
      `,
      [usuarioId],
    );
  }

  function auth(usuario: { autorizacion: string }) {
    return usuario.autorizacion;
  }

  beforeAll(async () => {
    app = await crearAppPruebas();
    dataSource = app.get(DataSource);
    servidor = cliente(app);

    const municipios = await dataSource.query<Array<{ id: number }>>(
      `
        INSERT INTO municipio (clave, nombre, centroide)
        VALUES ($1, $2, ${PUNTO})
        RETURNING id
      `,
      [claveMunicipio, `${prefijo} Municipio`],
    );
    municipioId = municipios[0].id;

    const categorias = await dataSource.query<Array<{ id: number }>>(
      `
        INSERT INTO categoria (slug, nombre, tipo_gasto)
        VALUES ($1, $2, 'actividad')
        RETURNING id
      `,
      [slugCategoria, `${prefijo} Categoría`],
    );
    categoriaId = categorias[0].id;

    prestador = await registrar('prestador');
    ajeno = await registrar('ajeno');
    admin = await registrar('admin');
    await hacerAdmin(admin.id);
  });

  afterAll(async () => {
    try {
      await dataSource.query(
        `DELETE FROM ruta WHERE municipio_id = $1::smallint`,
        [municipioId],
      );
      await dataSource.query(`DELETE FROM ficha WHERE nombre LIKE $1`, [
        `${prefijo}%`,
      ]);
      await dataSource.query(
        `DELETE FROM negocio WHERE id = ANY($1::uuid[])`,
        [[negocioId, negocio2Id].filter(Boolean)],
      );
      await dataSource.query(
        `DELETE FROM prestador WHERE usuario_id = ANY($1::uuid[])`,
        [[prestador.id, ajeno.id, admin.id]],
      );
      await dataSource.query(
        `DELETE FROM usuario WHERE id = ANY($1::uuid[])`,
        [[prestador.id, ajeno.id, admin.id]],
      );
      await dataSource.query(`DELETE FROM categoria WHERE id = $1`, [
        categoriaId,
      ]);
      await dataSource.query(
        `DELETE FROM destino WHERE municipio_id = $1::smallint`,
        [municipioId],
      );
      await dataSource.query(`DELETE FROM municipio WHERE id = $1`, [
        municipioId,
      ]);
    } catch {
      // La limpieza no debe ocultar el resultado de las pruebas.
    }
    if (app) {
      await app.close();
    }
  });

  describe('prestador (E-47 / E-56)', () => {
    it('crea el prestador del token y lo lee en /mio y en público', async () => {
      const creado = await servidor
        .post('/prestadores')
        .set('Authorization', auth(prestador))
        .send({
          tipo: 'persona',
          nombre: `${prefijo} Prestador A`,
          descripcion: 'Guía local de prueba',
          telefono: '+524491111111',
          whatsapp: '+524491111111',
          idiomas: ['es', 'en'],
        });
      expect(creado.status).toBe(201);
      const cuerpo = creado.body as PrestadorPropio;
      expect(cuerpo.usuarioId).toBe(prestador.id);
      expect(cuerpo.estado).toBe('activo');
      prestadorId = cuerpo.id;

      const mio = await servidor
        .get('/prestadores/mio')
        .set('Authorization', auth(prestador));
      expect(mio.status).toBe(200);
      expect((mio.body as PrestadorPropio).id).toBe(prestadorId);

      const publico = await servidor.get(`/prestadores/${prestadorId}`);
      expect(publico.status).toBe(200);
      const detalle = publico.body as PrestadorDetalle;
      expect(detalle.telefono).toBe('+524491111111');
      expect(detalle.servicios).toEqual([]);
    });

    it('un usuario ajeno no puede editar el perfil del prestador', async () => {
      const intento = await servidor
        .patch('/prestadores/mio')
        .set('Authorization', auth(ajeno))
        .send({ nombre: `${prefijo} Intruso` });
      expect([403, 404]).toContain(intento.status);

      const mio = await servidor
        .get('/prestadores/mio')
        .set('Authorization', auth(prestador));
      expect((mio.body as PrestadorPropio).nombre).toBe(
        `${prefijo} Prestador A`,
      );
    });
  });

  describe('negocio y lugares (E-48)', () => {
    it('el dueño crea negocio y lugar; un ajeno recibe 403', async () => {
      const negocio = await servidor
        .post('/negocios')
        .set('Authorization', auth(prestador))
        .send({
          nombre: `${prefijo} Negocio A`,
          categoriaSlug: slugCategoria,
        });
      expect(negocio.status).toBe(201);
      negocioId = (negocio.body as NegocioAdmin).id;

      const lugar = await servidor
        .post(`/negocios/${negocioId}/lugares`)
        .set('Authorization', auth(prestador))
        .send({
          nombre: `${prefijo} Lugar sin contacto`,
          descripcion: 'Hereda el contacto del prestador',
          categoriaSlug: slugCategoria,
          municipioId,
          lat: CENTRO.lat,
          lng: CENTRO.lng,
          duracionVisitaMin: 90,
        });
      expect(lugar.status).toBe(201);
      const cuerpo = lugar.body as Lugar;
      expect(cuerpo.negocioId).toBe(negocioId);
      lugarId = cuerpo.id;

      const ajenoCrea = await servidor
        .post(`/negocios/${negocioId}/lugares`)
        .set('Authorization', auth(ajeno))
        .send({
          nombre: `${prefijo} Lugar ajeno`,
          categoriaSlug: slugCategoria,
          municipioId,
          lat: CENTRO.lat,
          lng: CENTRO.lng,
        });
      expect([403, 404]).toContain(ajenoCrea.status);

      const ajenoEdita = await servidor
        .patch(`/lugares/${lugarId}`)
        .set('Authorization', auth(ajeno))
        .send({ descripcion: 'Intento ajeno' });
      expect(ajenoEdita.status).toBe(403);

      const edita = await servidor
        .patch(`/lugares/${lugarId}`)
        .set('Authorization', auth(prestador))
        .send({ descripcion: 'Editado por el dueño' });
      expect(edita.status).toBe(200);
      expect((edita.body as Lugar).descripcion).toBe('Editado por el dueño');
    });

    it('un lugar aparece en GET /fichas/:id con contacto heredado', async () => {
      const ficha = await servidor.get(`/fichas/${lugarId}`);
      expect(ficha.status).toBe(200);
      const cuerpo = ficha.body as FichaDetalle;
      expect(cuerpo.tipo).toBe('lugar');
      expect(cuerpo.lugar?.id).toBe(lugarId);
      expect(cuerpo.contactoOrigen).toBe('prestador');
      expect(cuerpo.contacto.telefono).toBe('+524491111111');
    });

    it('la ficha propia gana al negocio y el negocio al prestador', async () => {
      const negocio2 = await servidor
        .post('/negocios')
        .set('Authorization', auth(prestador))
        .send({
          nombre: `${prefijo} Negocio con contacto`,
          categoriaSlug: slugCategoria,
          contacto: { telefono: '+524492222222' },
        });
      expect(negocio2.status).toBe(201);
      negocio2Id = (negocio2.body as NegocioAdmin).id;

      const lugar2 = await servidor
        .post(`/negocios/${negocio2Id}/lugares`)
        .set('Authorization', auth(prestador))
        .send({
          nombre: `${prefijo} Lugar hereda negocio`,
          categoriaSlug: slugCategoria,
          municipioId,
          lat: CENTRO.lat,
          lng: CENTRO.lng,
        });
      expect(lugar2.status).toBe(201);
      lugar2Id = (lugar2.body as Lugar).id;

      const fichaNegocio = await servidor.get(`/fichas/${lugar2Id}`);
      expect((fichaNegocio.body as FichaDetalle).contactoOrigen).toBe(
        'negocio',
      );
      expect(
        (fichaNegocio.body as FichaDetalle).contacto.telefono,
      ).toBe('+524492222222');

      const lugar3 = await servidor
        .post(`/negocios/${negocio2Id}/lugares`)
        .set('Authorization', auth(prestador))
        .send({
          nombre: `${prefijo} Lugar con contacto propio`,
          categoriaSlug: slugCategoria,
          municipioId,
          lat: CENTRO.lat,
          lng: CENTRO.lng,
          telefono: '+524493333333',
        });
      expect(lugar3.status).toBe(201);
      lugarConContactoId = (lugar3.body as Lugar).id;

      const fichaPropia = await servidor.get(`/fichas/${lugarConContactoId}`);
      expect((fichaPropia.body as FichaDetalle).contactoOrigen).toBe('ficha');
      expect(
        (fichaPropia.body as FichaDetalle).contacto.telefono,
      ).toBe('+524493333333');
    });
  });

  describe('negocios propios y lugares (B5 móvil)', () => {
    it('GET /negocios/mio lista los negocios del prestador y su suscripción', async () => {
      const sinSuscripcion = await servidor
        .get('/negocios/mio')
        .set('Authorization', auth(prestador));
      expect(sinSuscripcion.status).toBe(200);
      const lista = sinSuscripcion.body as NegocioPropio[];
      expect(lista.map((negocio) => negocio.id)).toEqual(
        expect.arrayContaining([negocioId, negocio2Id]),
      );
      expect(
        lista.find((negocio) => negocio.id === negocioId)?.suscripcion,
      ).toBeNull();

      await dataSource.query(
        `
          INSERT INTO suscripcion (
            negocio_id, plan, estado, monto_mxn, vigencia_inicio, vigencia_fin
          )
          VALUES (
            $1::uuid, 'premium', 'activa', 200,
            '2026-12-01'::date, '2027-01-01'::date
          )
        `,
        [negocio2Id],
      );

      const conSuscripcion = await servidor
        .get('/negocios/mio')
        .set('Authorization', auth(prestador));
      const conPlan = (conSuscripcion.body as NegocioPropio[]).find(
        (negocio) => negocio.id === negocio2Id,
      );
      expect(conPlan?.suscripcion).toEqual({
        plan: 'premium',
        estado: 'activa',
        vigenciaInicio: '2026-12-01',
        vigenciaFin: '2027-01-01',
      });

      const sinPrestador = await servidor
        .get('/negocios/mio')
        .set('Authorization', auth(ajeno));
      expect(sinPrestador.status).toBe(403);
    });

    it('GET /negocios/:id/lugares lista los lugares del negocio y protege al ajeno', async () => {
      const propios = await servidor
        .get(`/negocios/${negocioId}/lugares`)
        .set('Authorization', auth(prestador));
      expect(propios.status).toBe(200);
      expect((propios.body as Lugar[]).map((lugar) => lugar.id)).toEqual(
        expect.arrayContaining([lugarId]),
      );

      const ajenoVe = await servidor
        .get(`/negocios/${negocioId}/lugares`)
        .set('Authorization', auth(ajeno));
      expect([403, 404]).toContain(ajenoVe.status);
    });
  });

  describe('servicios y actividades (E-49 / E-50)', () => {
    it('crea un guía con punto de encuentro y una renta en sitio', async () => {
      const guia = await servidor
        .post('/servicios')
        .set('Authorization', auth(prestador))
        .send({
          nombre: `${prefijo} Recorrido guiado`,
          clase: 'guia',
          modalidad: 'punto_encuentro',
          puntoEncuentro: CENTRO,
          duracionMin: 90,
          precio: 250,
          unidadPrecio: 'persona',
          capacidad: 12,
          idiomas: ['es', 'en'],
        });
      expect(guia.status).toBe(201);
      const servicio = guia.body as Servicio;
      expect(servicio.estado).toBe('publicado');
      expect(servicio.puntoEncuentro).toEqual(CENTRO);
      expect(servicio.contactoOrigen).toBe('prestador');
      servicioGuiaId = servicio.id;

      const renta = await servidor
        .post('/servicios')
        .set('Authorization', auth(prestador))
        .send({
          nombre: `${prefijo} Renta de lancha`,
          clase: 'renta',
          modalidad: 'en_sitio',
          lugarId,
          precio: 200,
          unidadPrecio: 'persona',
          capacidad: 6,
        });
      expect(renta.status).toBe(201);
      servicioRentaId = (renta.body as Servicio).id;
    });

    it('un servicio sin ubicación y una renta fuera de sitio dan 400', async () => {
      const sinUbicacion = await servidor
        .post('/servicios')
        .set('Authorization', auth(prestador))
        .send({
          nombre: `${prefijo} Servicio sin ubicación`,
          clase: 'guia',
          modalidad: 'punto_encuentro',
        });
      expect(sinUbicacion.status).toBe(400);
      expect((sinUbicacion.body as { codigo: string }).codigo).toBe(
        'SERVICIO_SIN_UBICACION',
      );

      const rentaMal = await servidor
        .post('/servicios')
        .set('Authorization', auth(prestador))
        .send({
          nombre: `${prefijo} Renta inválida`,
          clase: 'renta',
          modalidad: 'zona',
          lugarId,
        });
      expect(rentaMal.status).toBe(400);
    });

    it('un ajeno no edita el servicio y el listado público lo muestra', async () => {
      const intento = await servidor
        .patch(`/servicios/${servicioGuiaId}`)
        .set('Authorization', auth(ajeno))
        .send({ nombre: `${prefijo} Intruso` });
      expect(intento.status).toBe(403);

      const listado = await servidor.get('/servicios?clase=guia');
      expect(listado.status).toBe(200);
      const pagina = listado.body as RespuestaPaginada<Servicio>;
      expect(pagina.data.map((item) => item.id)).toContain(servicioGuiaId);

      const conOwner = await servidor
        .get('/servicios')
        .set('Authorization', auth(prestador));
      expect(conOwner.status).toBe(200);
      const paginaOwner = conOwner.body as RespuestaPaginada<Servicio>;
      expect(paginaOwner.data.map((item) => item.id)).toContain(
        servicioRentaId,
      );

      const porLugar = await servidor.get(`/servicios?lugarId=${lugarId}`);
      expect(porLugar.status).toBe(200);
      const idsLugar = (porLugar.body as RespuestaPaginada<Servicio>).data.map(
        (item) => item.id,
      );
      expect(idsLugar).toContain(servicioRentaId);
      expect(idsLugar).not.toContain(servicioGuiaId);

      const porPrestador = await servidor.get(
        `/servicios?prestadorId=${prestadorId}`,
      );
      expect(
        (porPrestador.body as RespuestaPaginada<Servicio>).data.map(
          (item) => item.id,
        ),
      ).toContain(servicioGuiaId);

      const ficha = await servidor.get(`/fichas/${servicioGuiaId}`);
      expect((ficha.body as FichaDetalle).tipo).toBe('servicio');
      expect((ficha.body as FichaDetalle).contactoOrigen).toBe('prestador');
    });

    it('crea una actividad ligada al lugar y protege la edición', async () => {
      const actividad = await servidor
        .post('/actividades')
        .set('Authorization', auth(prestador))
        .send({
          lugarId,
          nombre: `${prefijo} Sendero del cañón`,
          modo: 'autoguiada',
          dificultad: 'media',
          duracionMin: 90,
          requiereEquipo: true,
          edadMin: 8,
        });
      expect(actividad.status).toBe(201);
      actividadId = (actividad.body as Actividad).id;

      const ajenoEdita = await servidor
        .patch(`/actividades/${actividadId}`)
        .set('Authorization', auth(ajeno))
        .send({ nombre: `${prefijo} Intruso` });
      expect(ajenoEdita.status).toBe(403);

      const listado = await servidor.get('/actividades');
      expect(listado.status).toBe(200);
      const pagina = listado.body as RespuestaPaginada<Actividad>;
      expect(pagina.data.map((item) => item.id)).toContain(actividadId);

      const porLugar = await servidor.get(`/actividades?lugarId=${lugarId}`);
      expect(
        (porLugar.body as RespuestaPaginada<Actividad>).data.map(
          (item) => item.id,
        ),
      ).toContain(actividadId);

      const ficha = await servidor.get(`/fichas/${actividadId}`);
      expect((ficha.body as FichaDetalle).tipo).toBe('actividad');
      expect((ficha.body as FichaDetalle).contactoOrigen).toBe('prestador');
    });
  });

  describe('visibilidad de fichas no publicadas', () => {
    it('GET /fichas/:id oculta borradores a anónimos/ajenos y los muestra al dueño y admin', async () => {
      const borrador = await servidor
        .post('/servicios')
        .set('Authorization', auth(prestador))
        .send({
          nombre: `${prefijo} Servicio en borrador`,
          clase: 'guia',
          modalidad: 'punto_encuentro',
          puntoEncuentro: CENTRO,
          estado: 'borrador',
        });
      expect(borrador.status).toBe(201);
      const fichaId = (borrador.body as Servicio).id;
      expect((borrador.body as Servicio).estado).toBe('borrador');

      const anonimo = await servidor.get(`/fichas/${fichaId}`);
      expect(anonimo.status).toBe(404);

      const ajenoVe = await servidor
        .get(`/fichas/${fichaId}`)
        .set('Authorization', auth(ajeno));
      expect(ajenoVe.status).toBe(404);

      const duenoVe = await servidor
        .get(`/fichas/${fichaId}`)
        .set('Authorization', auth(prestador));
      expect(duenoVe.status).toBe(200);
      expect((duenoVe.body as FichaDetalle).tipo).toBe('servicio');
      expect((duenoVe.body as FichaDetalle).servicio?.estado).toBe('borrador');

      const adminVe = await servidor
        .get(`/fichas/${fichaId}`)
        .set('Authorization', auth(admin));
      expect(adminVe.status).toBe(200);
    });
  });

  describe('tarifas (E-51)', () => {
    it('tres tarifas por ficha y una sola base', async () => {
      const tipos = ['adulto', 'nino', 'estudiante'] as const;
      for (let indice = 0; indice < tipos.length; indice += 1) {
        const respuesta = await servidor
          .post(`/fichas/${lugarId}/tarifas`)
          .set('Authorization', auth(prestador))
          .send({
            nombre: `${prefijo} ${tipos[indice]}`,
            tipoPersona: tipos[indice],
            precio: 100 + indice * 20,
            esBase: indice === 0,
          });
        expect(respuesta.status).toBe(201);
        if (indice === 0) {
          tarifaBaseId = (respuesta.body as Tarifa).id;
        }
      }

      const segundaBase = await servidor
        .post(`/fichas/${lugarId}/tarifas`)
        .set('Authorization', auth(prestador))
        .send({
          nombre: `${prefijo} base duplicada`,
          tipoPersona: 'general',
          precio: 300,
          esBase: true,
        });
      expect(segundaBase.status).toBe(409);
      expect(
        (segundaBase.body as { codigo: string }).codigo,
      ).toBe('TARIFA_BASE_DUPLICADA');

      const publico = await servidor.get(`/fichas/${lugarId}/tarifas`);
      expect(publico.status).toBe(200);
      expect((publico.body as Tarifa[]).length).toBe(3);

      const ajenoEdita = await servidor
        .patch(`/tarifas/${tarifaBaseId}`)
        .set('Authorization', auth(ajeno))
        .send({ precio: 1 });
      expect(ajenoEdita.status).toBe(403);
    });
  });

  describe('media (E-54)', () => {
    it('asocia fotos al lugar, las lista en la ficha y rechaza a un ajeno', async () => {
      const portada = await servidor
        .post('/media')
        .set('Authorization', auth(prestador))
        .send({
          fichaId: lugarId,
          url: 'https://cdn.trekko.test/ola2/lugar.jpg',
          alt: 'Fachada',
          orden: 5,
          esPortada: true,
        });
      expect(portada.status).toBe(201);
      expect((portada.body as { fichaId: string }).fichaId).toBe(lugarId);
      const portadaId = (portada.body as { id: string }).id;

      const segunda = await servidor
        .post('/media')
        .set('Authorization', auth(prestador))
        .send({
          fichaId: lugarId,
          url: 'https://cdn.trekko.test/ola2/lugar-2.jpg',
          alt: 'Interior',
          orden: 0,
          esPortada: false,
        });
      expect(segunda.status).toBe(201);
      const segundaId = (segunda.body as { id: string }).id;

      const ficha = await servidor.get(`/fichas/${lugarId}`);
      expect(ficha.status).toBe(200);
      const media = (ficha.body as FichaDetalle).media;
      expect(media.map((item) => item.id)).toEqual([portadaId, segundaId]);
      expect(media[0].esPortada).toBe(true);

      const ajenoIntenta = await servidor
        .post('/media')
        .set('Authorization', auth(ajeno))
        .send({
          fichaId: lugarId,
          url: 'https://cdn.trekko.test/ola2/ajena.jpg',
        });
      expect(ajenoIntenta.status).toBe(403);
    });
  });

  describe('reseñas y check-in (E-31)', () => {
    it('el check-in es idempotente por opId', async () => {
      const opId = randomUUID();
      const primero = await servidor
        .post('/check-ins')
        .set('Authorization', auth(ajeno))
        .send({
          opId,
          fichaId: lugarId,
          metodo: 'gps',
          ubicacion: CENTRO,
          precisionM: 10,
          duracionMin: 90,
        });
      expect(primero.status).toBe(201);
      checkInId = (primero.body as CheckIn).id;

      const repetido = await servidor
        .post('/check-ins')
        .set('Authorization', auth(ajeno))
        .send({ opId, fichaId: lugarId, metodo: 'gps' });
      expect(repetido.status).toBe(200);
      expect((repetido.body as CheckIn).id).toBe(checkInId);
    });

    it('una semilla como explorador da 403 y verificada recalcula', async () => {
      const semilla = await servidor
        .post('/resenas')
        .set('Authorization', auth(ajeno))
        .send({
          fichaId: lugarId,
          calificacion: 5,
          origen: 'semilla',
        });
      expect(semilla.status).toBe(403);

      // OLA-4-B1: una reseña verificada sin check-in usa un código propio.
      const sinCheckIn = await servidor
        .post('/resenas')
        .set('Authorization', auth(ajeno))
        .send({
          fichaId: lugarId,
          calificacion: 4,
          origen: 'verificada',
        });
      expect(sinCheckIn.status).toBe(400);
      expect((sinCheckIn.body as { codigo: string }).codigo).toBe(
        'RESENA_SIN_CHECKIN',
      );

      const verificada = await servidor
        .post('/resenas')
        .set('Authorization', auth(ajeno))
        .send({
          fichaId: lugarId,
          checkInId,
          calificacion: 5,
          origen: 'verificada',
          texto: 'Muy buen lugar',
          criterios: [{ criterioSlug: 'precio', valor: 4 }],
        });
      expect(verificada.status).toBe(201);
      resenaId = (verificada.body as Resena).id;

      const ficha = await dataSource.query<
        Array<{
          calificacion: string | null;
          calificacion_ponderada: string | null;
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
        [lugarId],
      );
      expect(ficha[0].num_resenas).toBe(1);
      expect(ficha[0].calificacion).toBe('5.00');
      expect(Number(ficha[0].calificacion_ponderada)).toBeGreaterThanOrEqual(
        1,
      );
      expect(Number(ficha[0].calificacion_ponderada)).toBeLessThanOrEqual(5);

      const duplicada = await servidor
        .post('/resenas')
        .set('Authorization', auth(ajeno))
        .send({
          fichaId: lugarId,
          checkInId,
          calificacion: 4,
          origen: 'verificada',
        });
      expect(duplicada.status).toBe(409);
    });

    it('solo el admin crea reseñas semilla', async () => {
      const semilla = await servidor
        .post('/resenas')
        .set('Authorization', auth(admin))
        .send({
          fichaId: lugarId,
          calificacion: 3,
          origen: 'semilla',
        });
      expect(semilla.status).toBe(201);
      fichaSemillaId = (semilla.body as Resena).id;
      expect((semilla.body as Resena).origen).toBe('semilla');
      expect((semilla.body as Resena).checkInId).toBeNull();
    });

    it('GET /fichas/:id/resenas lista visibles (incluida semilla) y excluye ocultas', async () => {
      const oculta = await servidor
        .post('/resenas')
        .set('Authorization', auth(admin))
        .send({
          fichaId: lugarId,
          calificacion: 2,
          origen: 'semilla',
        });
      expect(oculta.status).toBe(201);
      const ocultaId = (oculta.body as Resena).id;
      const ocultada = await servidor
        .patch(`/admin/resenas/${ocultaId}`)
        .set('Authorization', auth(admin))
        .send({ oculta: true });
      expect(ocultada.status).toBe(200);

      const pagina = await servidor.get(
        `/fichas/${lugarId}/resenas?page=1&limit=10`,
      );
      expect(pagina.status).toBe(200);
      const cuerpo = pagina.body as RespuestaPaginada<ResenaFicha>;
      const ids = cuerpo.data.map((resena) => resena.id);
      expect(ids).toContain(resenaId);
      expect(ids).toContain(fichaSemillaId);
      expect(ids).not.toContain(ocultaId);
      expect(cuerpo.meta.total).toBe(2);

      const verificada = cuerpo.data.find(
        (resena) => resena.id === resenaId,
      );
      expect(verificada).toMatchObject({
        origen: 'verificada',
        calificacion: 5,
        autor: { nombre: `${prefijo} ajeno` },
      });

      const semilla = cuerpo.data.find(
        (resena) => resena.id === fichaSemillaId,
      );
      expect(semilla).toMatchObject({
        origen: 'semilla',
        autor: { nombre: `${prefijo} admin` },
      });
    });
  });

  describe('aportes y moderación (E-52 / E-57)', () => {
    it('crea un aporte pendiente y lo modera el admin', async () => {
      const creado = await servidor
        .post('/aportes')
        .set('Authorization', auth(ajeno))
        .send({
          fichaId: lugarId,
          tipo: 'duracion',
          texto: 'Conviene llegar temprano',
          duracionMin: 95,
        });
      expect(creado.status).toBe(201);
      aporteId = (creado.body as Aporte).id;
      expect((creado.body as Aporte).estado).toBe('pendiente');

      const publico = await servidor.get(`/fichas/${lugarId}/aportes`);
      expect(publico.status).toBe(200);
      expect((publico.body as Aporte[]).map((item) => item.id)).not.toContain(
        aporteId,
      );

      const propio = await servidor
        .get(`/fichas/${lugarId}/aportes`)
        .set('Authorization', auth(ajeno));
      expect((propio.body as Aporte[]).map((item) => item.id)).toContain(
        aporteId,
      );

      const listaAdmin = await servidor
        .get('/admin/aportes')
        .set('Authorization', auth(admin));
      expect(listaAdmin.status).toBe(200);
      expect(
        (listaAdmin.body as RespuestaPaginada<Aporte>).data.map(
          (item) => item.id,
        ),
      ).toContain(aporteId);

      const moderado = await servidor
        .post(`/admin/aportes/${aporteId}/moderar`)
        .set('Authorization', auth(admin))
        .send({ estado: 'aprobado' });
      expect(moderado.status).toBe(200);
      expect((moderado.body as Aporte).estado).toBe('aprobado');

      const publico2 = await servidor.get(`/fichas/${lugarId}/aportes`);
      expect((publico2.body as Aporte[]).map((item) => item.id)).toContain(
        aporteId,
      );

      const duracion = await servidor.get(`/fichas/${lugarId}/duracion`);
      expect(duracion.status).toBe(200);
      const observada = duracion.body as DuracionObservada;
      expect(observada.declaracion.duracionMin).toBe(90);
      const fuenteAporte = observada.fuentes.find(
        (fuente) => fuente.fuente === 'aporte',
      );
      expect(fuenteAporte).toMatchObject({ p50Min: 95, p90Min: 95, n: 1 });
    });

    it('un explorador no accede al panel de aportes', async () => {
      const respuesta = await servidor
        .get('/admin/aportes')
        .set('Authorization', auth(ajeno));
      expect(respuesta.status).toBe(403);
    });
  });

  describe('favoritos (E-52)', () => {
    it('consulta, marca y desmarca sin duplicar', async () => {
      const antes = await servidor
        .get(`/fichas/${lugarId}/favorito`)
        .set('Authorization', auth(ajeno));
      expect(antes.status).toBe(200);
      expect((antes.body as EstadoFavoritoConsulta).esFavorito).toBe(false);

      const agrega = await servidor
        .post(`/fichas/${lugarId}/favorito`)
        .set('Authorization', auth(ajeno));
      expect(agrega.status).toBe(201);
      expect((agrega.body as EstadoFavorito).favorito).toBe(true);

      const despues = await servidor
        .get(`/fichas/${lugarId}/favorito`)
        .set('Authorization', auth(ajeno));
      expect((despues.body as EstadoFavoritoConsulta).esFavorito).toBe(true);

      const repite = await servidor
        .post(`/fichas/${lugarId}/favorito`)
        .set('Authorization', auth(ajeno));
      expect(repite.status).toBe(201);

      const quita = await servidor
        .delete(`/fichas/${lugarId}/favorito`)
        .set('Authorization', auth(ajeno));
      expect(quita.status).toBe(200);
      expect((quita.body as EstadoFavorito).favorito).toBe(false);

      const final = await servidor
        .get(`/fichas/${lugarId}/favorito`)
        .set('Authorization', auth(ajeno));
      expect((final.body as EstadoFavoritoConsulta).esFavorito).toBe(false);
    });
  });

  describe('derivar ruta (E-53)', () => {
    it('crea una ruta nueva con atribución sin tocar la original', async () => {
      const creada = await servidor
        .post('/rutas')
        .set('Authorization', auth(admin))
        .send({
          titulo: `${prefijo} Ruta original`,
          municipioId,
          paradas: [
            { poiId: lugarId, orden: 1, duracionVisitaMin: 30 },
            { poiId: lugar2Id, orden: 2, duracionVisitaMin: 45 },
          ],
        });
      expect(creada.status).toBe(201);
      rutaId = (creada.body as Ruta).id;

      const publicada = await servidor
        .post(`/rutas/${rutaId}/publicar`)
        .set('Authorization', auth(admin));
      expect(publicada.status).toBe(200);

      await dataSource.query(
        `UPDATE ruta SET usos = 7, guardados = 3 WHERE id = $1::uuid`,
        [rutaId],
      );

      const derivada = await servidor
        .post(`/rutas/${rutaId}/derivar`)
        .set('Authorization', auth(ajeno))
        .send({ titulo: `${prefijo} Mi versión` });
      expect(derivada.status).toBe(201);
      const cuerpo = derivada.body as RutaDerivada;
      expect(cuerpo.rutaOrigenId).toBe(rutaId);
      expect(cuerpo.esDerivada).toBe(true);
      expect(cuerpo.version).toBe(2);
      expect(cuerpo.titulo).toBe(`${prefijo} Mi versión`);
      expect(cuerpo.atribucion).toContain(`${prefijo} Ruta original`);

      const original = await dataSource.query<
        Array<{ usos: number; guardados: number; titulo: string }>
      >(
        'SELECT usos, guardados, titulo FROM ruta WHERE id = $1::uuid',
        [rutaId],
      );
      expect(original[0]).toEqual({
        usos: 7,
        guardados: 3,
        titulo: `${prefijo} Ruta original`,
      });
    });
  });

  describe('soporte del panel admin', () => {
    it('lista fichas, prestadores y modera reseñas; no-admin recibe 403', async () => {
      const fichas = await servidor
        .get('/admin/fichas?tipo=servicio&esEjemplo=false')
        .set('Authorization', auth(admin));
      expect(fichas.status).toBe(200);
      const paginaFichas = fichas.body as RespuestaPaginada<FichaAdmin>;
      expect(paginaFichas.data.map((ficha) => ficha.id)).toContain(
        servicioGuiaId,
      );

      const noAdminFichas = await servidor
        .get('/admin/fichas')
        .set('Authorization', auth(ajeno));
      expect(noAdminFichas.status).toBe(403);

      const prestadores = await servidor
        .get('/admin/prestadores')
        .set('Authorization', auth(admin));
      expect(prestadores.status).toBe(200);
      expect(
        (prestadores.body as RespuestaPaginada<PrestadorPropio>).data.map(
          (item) => item.id,
        ),
      ).toContain(prestadorId);

      const noAdminPrestador = await servidor
        .patch(`/admin/prestadores/${prestadorId}`)
        .set('Authorization', auth(ajeno))
        .send({ verificado: true });
      expect(noAdminPrestador.status).toBe(403);

      const suspende = await servidor
        .patch(`/admin/prestadores/${prestadorId}`)
        .set('Authorization', auth(admin))
        .send({ verificado: true, estado: 'suspendido' });
      expect(suspende.status).toBe(200);
      expect((suspende.body as PrestadorPropio).verificado).toBe(true);

      const publico = await servidor.get(`/prestadores/${prestadorId}`);
      const detalle = publico.body as PrestadorDetalle;
      expect(detalle.estado).toBe('suspendido');
      expect(detalle.telefono).toBeNull();
      expect(detalle.servicios).toEqual([]);

      const reactiva = await servidor
        .patch(`/admin/prestadores/${prestadorId}`)
        .set('Authorization', auth(admin))
        .send({ estado: 'activo' });
      expect(reactiva.status).toBe(200);

      const oculta = await servidor
        .patch(`/admin/resenas/${resenaId}`)
        .set('Authorization', auth(admin))
        .send({ oculta: true });
      expect(oculta.status).toBe(200);
      expect((oculta.body as Resena).oculta).toBe(true);

      // La semilla también se puede moderar (no entra en el promedio).
      const semilla = await dataSource.query<Array<{ origen: string }>>(
        'SELECT origen FROM resena WHERE id = $1::uuid',
        [fichaSemillaId],
      );
      expect(semilla[0].origen).toBe('semilla');
    });
  });
});
