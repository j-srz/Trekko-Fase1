import type { INestApplication } from '@nestjs/common';
import { UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Rol, type NegocioAdmin, type RespuestaAuth } from '@trekko/contracts';
import { createHash } from 'node:crypto';
import { firstValueFrom, of, throwError } from 'rxjs';
import { DataSource } from 'typeorm';
import { AuditoriaInterceptor } from '../src/common/interceptors/auditoria.interceptor';
import { redactarSecretos } from '../src/common/logging/typeorm-logger';
import type { AppConfig } from '../src/config/configuration';
import { MercadoPagoAdapter } from '../src/modules/anfitriones/pasarela/mercadopago.adapter';
import { crearPasarela } from '../src/modules/anfitriones/pasarela/pasarela.factory';
import { cliente, crearAppPruebas } from './crear-app';

/**
 * BACK-07 — revisión OWASP Top 10 (QA-01 H2). Cada prueba es automatizable y
 * se referencia desde qa/reporte-owasp-2026-11-24.md.
 *
 * Datos propios con prefijo `[E2E-SEG-<runId>]` y limpieza en afterAll.
 */

const PASSWORD = 'Seguridad-E2E-2026';
const SECRETO_WEBHOOK = 'secreto-webhook-e2e-seguridad';
const HORARIO = {
  lun: [['09:00', '18:00']],
  mar: [['09:00', '18:00']],
  mie: [['09:00', '18:00']],
  jue: [['09:00', '18:00']],
  vie: [['09:00', '18:00']],
  sab: [['09:00', '18:00']],
  dom: [],
};

process.env.PASARELA = 'stub';
process.env.PASARELA_WEBHOOK_SECRET = SECRETO_WEBHOOK;

interface PeticionSimulada {
  method: string;
  originalUrl: string;
  headers: Record<string, string>;
  id?: string;
  ip?: string;
  body?: Record<string, unknown>;
  user?: { id: string };
  res?: { statusCode: number };
  log?: { info: jest.Mock; warn: jest.Mock };
}

function contextoCon(peticion: PeticionSimulada): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => peticion }),
  } as unknown as ExecutionContext;
}

describe('BACK-07 — seguridad transversal (OWASP Top 10)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let servidor: ReturnType<typeof cliente>;
  let config: ConfigService<AppConfig, true>;

  const runId = String(Date.now());
  const prefijo = `[E2E-SEG-${runId}]`;
  const slugCategoria = `e2e-seg-${runId}`;
  const claveMunicipio = `e2e-seg-mun-${runId}`;
  const centro = { lat: 21.88, lng: -102.3 };

  let municipioId = 0;
  let negocioId = '';
  let poiId = '';

  let admin: { id: string; correo: string; autorizacion: string };
  let anfitrion: { id: string; correo: string; autorizacion: string };
  let otroAnfitrion: { id: string; correo: string; autorizacion: string };
  let explorador: { id: string; correo: string; autorizacion: string };

  async function registrar(
    etiqueta: string,
    roles: Rol[],
    modo: Rol,
  ): Promise<{ id: string; correo: string; autorizacion: string }> {
    const correo = `seguridad-e2e-${runId}-${etiqueta}@trekko.test`;
    const respuesta = await servidor.post('/auth/register').send({
      nombre: `E2E Seguridad ${etiqueta}`,
      correo,
      password: PASSWORD,
      aceptaAviso: true,
    });
    expect(respuesta.status).toBe(201);
    const cuerpo = respuesta.body as RespuestaAuth;

    await dataSource.query(
      'UPDATE usuario SET roles = $2::rol_usuario[], modo_activo = $3::rol_usuario WHERE id = $1::uuid',
      [cuerpo.usuario.id, roles, modo],
    );

    // El JWT emitido en el registro lleva los roles previos; se usa el de un
    // login posterior para que refleje la elevación de privilegios.
    const login = await servidor
      .post('/auth/login')
      .send({ correo, password: PASSWORD });
    expect(login.status).toBe(200);
    const sesion = login.body as RespuestaAuth;

    return {
      id: sesion.usuario.id,
      correo,
      autorizacion: `Bearer ${sesion.tokens.accessToken}`,
    };
  }

  async function crearNegocio(nombre: string): Promise<NegocioAdmin> {
    const respuesta = await servidor
      .post('/admin/negocios')
      .set('Authorization', admin.autorizacion)
      .send({
        nombre,
        categoriaSlug: slugCategoria,
        contacto: { telefono: '+524491234567' },
        propietarioId: anfitrion.id,
      });
    expect(respuesta.status).toBe(201);
    return respuesta.body as NegocioAdmin;
  }

  async function crearPoi(nombre: string): Promise<string> {
    const respuesta = await servidor
      .post('/admin/pois')
      .set('Authorization', admin.autorizacion)
      .send({
        nombre,
        descripcion: `POI de seguridad ${runId}.`,
        categoriaSlug: slugCategoria,
        municipioId,
        lat: centro.lat,
        lng: centro.lng,
        costoPromedio: 0,
        duracionVisitaMin: 60,
        horario: HORARIO,
      });
    expect(respuesta.status).toBe(201);
    return (respuesta.body as { id: string }).id;
  }

  async function limpiar(): Promise<void> {
    await dataSource.query('DELETE FROM refresh_token WHERE usuario_id IN (SELECT id FROM usuario WHERE correo LIKE $1)', [
      `seguridad-e2e-${runId}-%@trekko.test`,
    ]);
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
    await dataSource.query('DELETE FROM usuario WHERE correo LIKE $1', [
      `seguridad-e2e-${runId}-%@trekko.test`,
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
    config = app.get(ConfigService) as ConfigService<AppConfig, true>;
    await dataSource.runMigrations();
    servidor = cliente(app);

    await limpiar();

    const categoria = await dataSource.query<Array<{ id: number }>>(
      `INSERT INTO categoria (slug, nombre, tipo_gasto) VALUES ($1, $2, 'otro') RETURNING id`,
      [slugCategoria, `${prefijo} Categoría`],
    );
    expect(categoria[0].id).toBeGreaterThan(0);

    const municipio = await dataSource.query<Array<{ id: number }>>(
      `
        INSERT INTO municipio (clave, nombre, es_pueblo_magico, centroide)
        VALUES ($1, $2, false, ST_SetSRID(ST_MakePoint($3, $4), 4326))
        RETURNING id
      `,
      [claveMunicipio, `${prefijo} Municipio`, centro.lng, centro.lat],
    );
    municipioId = municipio[0].id;

    admin = await registrar('admin', [Rol.Admin], Rol.Admin);
    anfitrion = await registrar(
      'anfitrion',
      [Rol.Anfitrion, Rol.Explorador],
      Rol.Anfitrion,
    );
    otroAnfitrion = await registrar(
      'otro-anfitrion',
      [Rol.Anfitrion, Rol.Explorador],
      Rol.Anfitrion,
    );
    explorador = await registrar('explorador', [Rol.Explorador], Rol.Explorador);

    const negocio = await crearNegocio(`${prefijo} Negocio`);
    negocioId = negocio.id;
    poiId = await crearPoi(`${prefijo} POI`);
  });

  afterAll(async () => {
    if (dataSource) {
      await limpiar();
    }
    if (app) {
      await app.close();
    }
  });

  describe('A01 — control de acceso', () => {
    it('un explorador recibe 403 en todos los endpoints /admin/*', async () => {
      const idFalso = '00000000-0000-4000-8000-000000000000';
      const peticiones = [
        servidor
          .post('/admin/negocios')
          .set('Authorization', explorador.autorizacion)
          .send({ nombre: 'No permitido', categoriaSlug: slugCategoria }),
        servidor
          .post('/admin/pois')
          .set('Authorization', explorador.autorizacion)
          .send({}),
        servidor
          .patch(`/admin/negocios/${negocioId}`)
          .set('Authorization', explorador.autorizacion)
          .send({ nombre: 'No permitido' }),
        servidor
          .patch(`/admin/pois/${poiId}`)
          .set('Authorization', explorador.autorizacion)
          .send({ nombre: 'No permitido' }),
        servidor
          .delete(`/admin/pois/${poiId}`)
          .set('Authorization', explorador.autorizacion),
        servidor
          .post(`/admin/negocios/${negocioId}/suscripciones`)
          .set('Authorization', explorador.autorizacion)
          .send({}),
        servidor
          .post(`/admin/suscripciones/${idFalso}/activar`)
          .set('Authorization', explorador.autorizacion),
        servidor
          .post(`/admin/suscripciones/${idFalso}/cancelar`)
          .set('Authorization', explorador.autorizacion),
      ];

      for (const respuesta of await Promise.all(peticiones)) {
        expect(respuesta.status).toBe(403);
        expect(respuesta.body.codigo).toBe('SIN_PERMISO');
      }
    });

    it('sin token los endpoints protegidos responden 401', async () => {
      const sinToken = await servidor
        .post('/admin/negocios')
        .send({ nombre: 'No permitido', categoriaSlug: slugCategoria });
      const perfil = await servidor.get('/perfil');

      expect(sinToken.status).toBe(401);
      expect(sinToken.body.codigo).toBe('NO_AUTENTICADO');
      expect(perfil.status).toBe(401);
      expect(perfil.body.codigo).toBe('NO_AUTENTICADO');
    });

    it('solo los @Publico() listados son accesibles sin JWT', async () => {
      const health = await servidor.get('/health');
      const cercanosSin = await servidor
        .get('/pois/cercanos')
        .query({ lat: centro.lat, lng: centro.lng });
      const cercanosCon = await servidor
        .get('/pois/cercanos')
        .set('Authorization', explorador.autorizacion)
        .query({ lat: centro.lat, lng: centro.lng });
      const categorias = await servidor
        .get('/categorias')
        .set('Authorization', explorador.autorizacion);
      const municipios = await servidor
        .get('/municipios')
        .set('Authorization', explorador.autorizacion);
      const login = await servidor
        .post('/auth/login')
        .send({ correo: 'nadie@trekko.test', password: PASSWORD });

      expect(health.status).toBe(200);
      // El catálogo exige JWT (decisión de BACK-03); no es @Publico().
      expect(cercanosSin.status).toBe(401);
      expect(cercanosCon.status).toBe(200);
      expect(categorias.status).toBe(200);
      expect(municipios.status).toBe(200);
      // Público, pero sin credenciales válidas: 401 de negocio, no de guard.
      expect(login.status).toBe(401);
      expect(login.body.codigo).toBe('CREDENCIALES_INVALIDAS');
    });

    it('un anfitrión no puede modificar el negocio de otro (404)', async () => {
      const respuesta = await servidor
        .patch(`/negocios/${negocioId}`)
        .set('Authorization', otroAnfitrion.autorizacion)
        .send({ nombre: `${prefijo} intruso` });

      expect(respuesta.status).toBe(404);
      expect(respuesta.body.codigo).toBe('NO_ENCONTRADO');

      const propio = await servidor
        .patch(`/negocios/${negocioId}`)
        .set('Authorization', anfitrion.autorizacion)
        .send({ nombre: `${prefijo} Negocio` });
      expect(propio.status).toBe(200);
    });

    it('cada usuario solo ve su propio perfil', async () => {
      const respuesta = await servidor
        .get('/perfil')
        .set('Authorization', explorador.autorizacion);
      expect(respuesta.status).toBe(200);
      expect(respuesta.body.id).toBe(explorador.id);
      expect(respuesta.body.id).not.toBe(anfitrion.id);
    });
  });

  describe('A02 — fallas criptográficas', () => {
    it('las contraseñas usan bcrypt con costo 12 y nunca salen por la API', async () => {
      const filas = await dataSource.query<Array<{ hash_password: string }>>(
        'SELECT hash_password FROM usuario WHERE id = $1::uuid',
        [explorador.id],
      );
      expect(filas[0].hash_password).toMatch(/^\$2[aby]\$12\$/);

      const respuesta = await servidor
        .get('/perfil')
        .set('Authorization', explorador.autorizacion);
      expect(JSON.stringify(respuesta.body)).not.toContain('$2');
      expect(JSON.stringify(respuesta.body)).not.toContain('hash');
    });

    it('el refresh token se guarda solo como sha256', async () => {
      const login = await servidor
        .post('/auth/login')
        .send({ correo: explorador.correo, password: PASSWORD });
      const cuerpo = login.body as RespuestaAuth;

      const filas = await dataSource.query<Array<{ token_hash: string }>>(
        'SELECT token_hash FROM refresh_token WHERE usuario_id = $1::uuid ORDER BY creado_en DESC LIMIT 1',
        [explorador.id],
      );

      expect(filas[0].token_hash).toMatch(/^[0-9a-f]{64}$/);
      expect(filas[0].token_hash).not.toBe(cuerpo.tokens.refreshToken);
    });

    it('el login no devuelve hash ni parámetros internos', async () => {
      const respuesta = await servidor
        .post('/auth/login')
        .send({ correo: anfitrion.correo, password: PASSWORD });
      const serializado = JSON.stringify(respuesta.body);
      expect(serializado).not.toContain('hashPassword');
      expect(serializado).not.toContain('hash_password');
      expect(serializado).not.toContain('$2b$');
    });
  });

  describe('A03 — inyección', () => {
    it('payloads SQL en filtros y orden → 400 sin efecto', async () => {
      const categoria = await servidor
        .get('/pois')
        .set('Authorization', explorador.autorizacion)
        .query({ categoria: "restaurante'; DROP TABLE poi;--" });
      const orden = await servidor
        .get('/pois/cercanos')
        .set('Authorization', explorador.autorizacion)
        .query({ lat: centro.lat, lng: centro.lng, orden: "distancia';--" });
      const lat = await servidor
        .get('/pois/cercanos')
        .set('Authorization', explorador.autorizacion)
        .query({ lat: '21;DROP TABLE poi', lng: centro.lng });
      const municipio = await servidor
        .get('/pois')
        .set('Authorization', explorador.autorizacion)
        .query({ municipioId: '1;DROP TABLE poi' });

      for (const respuesta of [categoria, orden, lat, municipio]) {
        expect(respuesta.status).toBe(400);
        expect(respuesta.body.codigo).toBe('DATOS_INVALIDOS');
      }

      const tabla = await dataSource.query<Array<{ existe: string | null }>>(
        "SELECT to_regclass('public.poi')::text AS existe",
      );
      expect(tabla[0].existe).toBe('poi');
    });

    it('un texto de búsqueda con comillas se parametriza y no altera datos', async () => {
      const respuesta = await servidor
        .get('/pois')
        .set('Authorization', explorador.autorizacion)
        .query({ q: "' OR 1=1--" });
      expect(respuesta.status).toBe(200);
      expect(Array.isArray(respuesta.body.data)).toBe(true);

      const conteo = await dataSource.query<Array<{ total: string }>>(
        `SELECT count(*)::text AS total FROM poi WHERE nombre = '[E2E-SEG-NO-EXISTE]'`,
      );
      expect(conteo[0].total).toBe('0');
    });
  });

  describe('A04 — diseño inseguro (límites)', () => {
    it('rechaza radio, latitud y paginación fuera de rango', async () => {
      const radio = await servidor
        .get('/pois/cercanos')
        .set('Authorization', explorador.autorizacion)
        .query({ lat: centro.lat, lng: centro.lng, radioM: 99 });
      const latitud = await servidor
        .get('/pois/cercanos')
        .set('Authorization', explorador.autorizacion)
        .query({ lat: 91, lng: centro.lng });
      const limite = await servidor
        .get('/pois')
        .set('Authorization', explorador.autorizacion)
        .query({ limit: 51 });

      for (const respuesta of [radio, latitud, limite]) {
        expect(respuesta.status).toBe(400);
        expect(respuesta.body.codigo).toBe('DATOS_INVALIDOS');
      }
    });

    it('el 6.º intento de login del mismo IP+correo responde 429', async () => {
      const correo = `seguridad-e2e-${runId}-throttle@trekko.test`;
      const estados: number[] = [];
      for (let intento = 0; intento < 6; intento += 1) {
        const respuesta = await servidor
          .post('/auth/login')
          .send({ correo, password: 'Clave-Incorrecta-2026' });
        estados.push(respuesta.status);
      }

      expect(estados.slice(0, 5)).toEqual([401, 401, 401, 401, 401]);
      expect(estados[5]).toBe(429);
    });
  });

  describe('A05 — configuración incorrecta', () => {
    it('helmet envía las cabeceras de seguridad y oculta x-powered-by', async () => {
      const respuesta = await servidor.get('/health');
      expect(respuesta.headers['x-content-type-options']).toBe('nosniff');
      expect(respuesta.headers['x-frame-options']).toBeDefined();
      expect(respuesta.headers['referrer-policy']).toBeDefined();
      expect(respuesta.headers['x-powered-by']).toBeUndefined();
      // HSTS y CSP los añade Nginx en el borde; se evidencian en qa/. La API
      // no los duplica (evita cabeceras repetidas).
    });

    it('CORS solo refleja los orígenes permitidos', async () => {
      const permitido = config.get('corsOrigenes', { infer: true })[0];
      const bueno = await servidor
        .options('/health')
        .set('Origin', permitido)
        .set('Access-Control-Request-Method', 'GET');
      const malo = await servidor
        .options('/health')
        .set('Origin', 'https://evil.example')
        .set('Access-Control-Request-Method', 'GET');

      expect(bueno.headers['access-control-allow-origin']).toBe(permitido);
      expect(malo.headers['access-control-allow-origin']).toBeUndefined();
    });

    it('los errores no exponen stack ni detalles internos', async () => {
      const respuesta = await servidor.get('/ruta-que-no-existe');
      expect(respuesta.status).toBe(404);
      expect(respuesta.body.codigo).toBe('NO_ENCONTRADO');
      expect(respuesta.body.stack).toBeUndefined();
      expect(JSON.stringify(respuesta.body)).not.toContain('node_modules');
    });

    it('devuelve x-request-id y lo propaga al cuerpo de error', async () => {
      const respuesta = await servidor
        .get('/ruta-que-no-existe')
        .set('x-request-id', 'seguridad-request-id-1');
      expect(respuesta.headers['x-request-id']).toBe('seguridad-request-id-1');
      expect(respuesta.body.requestId).toBe('seguridad-request-id-1');
    });
  });

  describe('A07 — fallas de autenticación', () => {
    it('correo inexistente y contraseña incorrecta devuelven el mismo 401', async () => {
      const inexistente = await servidor
        .post('/auth/login')
        .send({
          correo: `seguridad-e2e-${runId}-nadie@trekko.test`,
          password: PASSWORD,
        });
      const malaClave = await servidor
        .post('/auth/login')
        .send({ correo: anfitrion.correo, password: 'Clave-Mala-2026' });

      expect(inexistente.status).toBe(401);
      expect(malaClave.status).toBe(401);
      expect(inexistente.body.codigo).toBe('CREDENCIALES_INVALIDAS');
      expect(malaClave.body.codigo).toBe('CREDENCIALES_INVALIDAS');
      expect(inexistente.body.mensaje).toBe(malaClave.body.mensaje);
    });

    it('un access token expirado → 401 TOKEN_EXPIRADO', async () => {
      const jwt = new JwtService({
        secret: config.get('jwt.accessSecret', { infer: true }),
      });
      const expirado = await jwt.signAsync(
        {
          sub: explorador.id,
          roles: [Rol.Explorador],
          modo: Rol.Explorador,
        },
        { expiresIn: -10 },
      );

      const respuesta = await servidor
        .get('/perfil')
        .set('Authorization', `Bearer ${expirado}`);
      expect(respuesta.status).toBe(401);
      expect(respuesta.body.codigo).toBe('TOKEN_EXPIRADO');
    });
  });

  describe('A08 — integridad (webhook y migraciones)', () => {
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

    it('una firma inválida no procesa nada (401)', async () => {
      const sinFirma = await enviarWebhook({
        referenciaPasarela: `${prefijo}-sin-firma`,
        estadoPago: 'aprobado',
      });
      const firmaMala = await enviarWebhook(
        {
          referenciaPasarela: `${prefijo}-firma-mala`,
          estadoPago: 'aprobado',
        },
        `sha256=${'0'.repeat(64)}`,
      );

      expect(sinFirma.status).toBe(401);
      expect(firmaMala.status).toBe(401);

      const filas = await dataSource.query<Array<{ total: string }>>(
        'SELECT count(*)::text AS total FROM suscripcion WHERE referencia_pasarela LIKE $1',
        [`${prefijo}-%`],
      );
      expect(filas[0].total).toBe('0');
    });

    it('las migraciones están versionadas en la tabla migrations', async () => {
      const filas = await dataSource.query<Array<{ total: string }>>(
        'SELECT count(*)::text AS total FROM migrations',
      );
      expect(Number(filas[0].total)).toBeGreaterThanOrEqual(2);
    });
  });

  describe('A09 — registro y monitoreo', () => {
    const interceptor = new AuditoriaInterceptor();

    it('un login fallido se registra con requestId y hash del correo, sin secretos', async () => {
      const warn = jest.fn();
      const peticion: PeticionSimulada = {
        method: 'POST',
        originalUrl: '/auth/login',
        headers: {},
        id: 'rid-login-1',
        ip: '127.0.0.1',
        body: { correo: 'Persona@Trekko.Test', password: 'no-debe-salir' },
        log: { info: jest.fn(), warn },
      };

      await expect(
        firstValueFrom(
          interceptor.intercept(contextoCon(peticion), {
            handle: () =>
              throwError(
                () =>
                  new UnauthorizedException({
                    codigo: 'CREDENCIALES_INVALIDAS',
                  }),
              ),
          }),
        ),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      expect(warn).toHaveBeenCalledTimes(1);
      const evento = warn.mock.calls[0][0] as Record<string, unknown>;
      expect(evento).toMatchObject({
        evento: 'auth.login_fallido',
        requestId: 'rid-login-1',
        ruta: '/auth/login',
        statusCode: 401,
        correoHash: createHash('sha256')
          .update('persona@trekko.test')
          .digest('hex')
          .slice(0, 16),
      });
      expect(JSON.stringify(evento)).not.toContain('Persona@Trekko.Test');
      expect(JSON.stringify(evento)).not.toContain('no-debe-salir');
    });

    it('las acciones /admin/* se registran con usuarioId y requestId', async () => {
      const info = jest.fn();
      const peticion: PeticionSimulada = {
        method: 'POST',
        originalUrl: `/admin/negocios?secreto=no`,
        headers: {},
        id: 'rid-admin-1',
        user: { id: 'usuario-admin-1' },
        res: { statusCode: 201 },
        log: { info, warn: jest.fn() },
      };

      await firstValueFrom(
        interceptor.intercept(contextoCon(peticion), {
          handle: () => of({ ok: true }),
        }),
      );

      expect(info).toHaveBeenCalledTimes(1);
      const evento = info.mock.calls[0][0] as Record<string, unknown>;
      expect(evento).toMatchObject({
        evento: 'admin.accion',
        requestId: 'rid-admin-1',
        usuarioId: 'usuario-admin-1',
        ruta: '/admin/negocios',
        statusCode: 201,
      });
      expect(JSON.stringify(evento)).not.toContain('secreto');
    });

    it('el logger de TypeORM redacta un hash bcrypt en el mensaje', () => {
      const hash = `$2b$12$${'a'.repeat(53)}`;
      const mensaje = redactarSecretos(
        `duplicate key value violates unique constraint "${hash}"`,
      );
      expect(mensaje).not.toContain(hash);
      expect(mensaje).toContain('[HASH_REDACTADO]');
    });

    it('una acción /admin/* fallida se registra con su status', async () => {
      const warn = jest.fn();
      const peticion: PeticionSimulada = {
        method: 'PATCH',
        originalUrl: '/admin/negocios/123',
        headers: {},
        id: 'rid-admin-2',
        user: { id: 'usuario-admin-2' },
        res: { statusCode: 200 },
        log: { info: jest.fn(), warn },
      };

      await expect(
        firstValueFrom(
          interceptor.intercept(contextoCon(peticion), {
            handle: () =>
              throwError(
                () => new UnauthorizedException({ codigo: 'NO_AUTENTICADO' }),
              ),
          }),
        ),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn.mock.calls[0][0]).toMatchObject({
        evento: 'admin.accion_fallida',
        requestId: 'rid-admin-2',
        usuarioId: 'usuario-admin-2',
        statusCode: 401,
      });
    });
  });

  describe('A10 — SSRF', () => {
    it('un proveedor de pasarela desconocido no arranca', () => {
      const configFalsa = {
        get: () => ({
          proveedor: 'url-del-atacante.example',
          accessToken: undefined,
          webhookSecret: undefined,
        }),
      } as unknown as ConfigService<AppConfig, true>;

      expect(() => crearPasarela(configFalsa)).toThrow(/PASARELA desconocida/);
    });

    it('Mercado Pago sin token falla sin hacer ninguna petición', async () => {
      const adaptador = new MercadoPagoAdapter(undefined, SECRETO_WEBHOOK);
      await expect(
        adaptador.crearEnlacePago({
          suscripcionId: 'suscripcion-1',
          montoMxn: 200,
          descripcion: 'Suscripción Premium',
        }),
      ).rejects.toMatchObject({
        response: { codigo: 'SERVICIO_NO_DISPONIBLE' },
      });
    });
  });
});
