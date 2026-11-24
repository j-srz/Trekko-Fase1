import type { INestApplication } from '@nestjs/common';
import { Controller, Get, Type } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { EstadoCuenta, Rol, type RespuestaAuth } from '@trekko/contracts';
import { DataSource } from 'typeorm';
import { Roles } from '../src/common/decorators/roles.decorator';
import type { AppConfig } from '../src/config/configuration';
import { AuthService } from '../src/modules/auth';
import { cliente, crearAppPruebas } from './crear-app';

/**
 * Controlador efímero para probar la jerarquía de RolesGuard de punta a punta
 * (BACK-02 t7/t11). Nunca se registra en src (precedente B0101-19).
 */
@Controller('prueba-roles')
class PruebaRolesController {
  @Get('creador')
  @Roles(Rol.Creador)
  soloCreador(): { ok: true } {
    return { ok: true };
  }
}

const PASSWORD = 'Trekko-2026';
const PREFIJO_CORREO = 'auth-e2e-';

function crearCorreo(etiqueta: string): string {
  return `${PREFIJO_CORREO}${etiqueta}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}@trekko.test`;
}

function expectSinHash(cuerpo: unknown): void {
  const serializado = JSON.stringify(cuerpo);
  expect(serializado).not.toContain('hashPassword');
  expect(serializado).not.toContain('hash_password');
  expect(serializado).not.toContain('$2b$');
}

describe('Auth y perfiles (BACK-02)', () => {
  let app: INestApplication;
  let dataSource: DataSource | undefined;
  let contador = 0;

  async function registrar(
    servidor: ReturnType<typeof cliente>,
    correo = crearCorreo(`u${(contador += 1)}`),
  ): Promise<{
    cuerpo: RespuestaAuth;
    correo: string;
  }> {
    const respuesta = await servidor.post('/auth/register').send({
      nombre: 'Ana E2E',
      correo,
      password: PASSWORD,
      aceptaAviso: true,
    });

    expect(respuesta.status).toBe(201);
    return { cuerpo: respuesta.body as RespuestaAuth, correo };
  }

  beforeAll(async () => {
    app = await crearAppPruebas([
      PruebaRolesController as Type<unknown>,
    ]);
    dataSource = app.get(DataSource);
  });

  afterAll(async () => {
    if (dataSource) {
      await dataSource.query('DELETE FROM usuario WHERE correo LIKE $1', [
        `${PREFIJO_CORREO}%@trekko.test`,
      ]);
    }
    await app.close();
  });

  it('registro feliz: 201 con usuario y tokens, nunca el hash', async () => {
    const servidor = cliente(app);
    const correo = crearCorreo('feliz');
    const { cuerpo } = await registrar(servidor, correo);

    expect(cuerpo.usuario).toMatchObject({
      nombre: 'Ana E2E',
      correo,
      roles: [Rol.Explorador],
      modoActivo: Rol.Explorador,
      perfilVerificado: false,
    });
    expect(typeof cuerpo.usuario.id).toBe('string');
    expect(cuerpo.tokens.accessToken.split('.')).toHaveLength(3);
    expect(cuerpo.tokens.refreshToken).toHaveLength(43);
    expect(Number.isNaN(Date.parse(cuerpo.tokens.accessExpiraEn))).toBe(false);
    expectSinHash(cuerpo);
  });

  it('correo repetido (aunque cambie la caja) → 409 CORREO_EN_USO genérico', async () => {
    const servidor = cliente(app);
    const { correo } = await registrar(servidor);

    const repetido = await servidor.post('/auth/register').send({
      nombre: 'Otra Persona',
      correo: correo.toUpperCase(),
      password: PASSWORD,
      aceptaAviso: true,
    });

    expect(repetido.status).toBe(409);
    expect(repetido.body.codigo).toBe('CORREO_EN_USO');
    expect(repetido.body.mensaje).toBe(
      'No fue posible completar el registro.',
    );
    expect(String(repetido.body.mensaje)).not.toContain(correo);
    expectSinHash(repetido.body);
  });

  it('rechaza contraseñas de 7 caracteres y de 73 bytes con 400', async () => {
    const servidor = cliente(app);

    const corta = await servidor.post('/auth/register').send({
      nombre: 'Corta',
      correo: crearCorreo('corta'),
      password: 'a'.repeat(7),
      aceptaAviso: true,
    });
    const larga = await servidor.post('/auth/register').send({
      nombre: 'Larga',
      correo: crearCorreo('larga'),
      password: 'a'.repeat(73),
      aceptaAviso: true,
    });

    for (const respuesta of [corta, larga]) {
      expect(respuesta.status).toBe(400);
      expect(respuesta.body.codigo).toBe('DATOS_INVALIDOS');
      expect(respuesta.body.detalles).toEqual(
        expect.arrayContaining([expect.objectContaining({ campo: 'password' })]),
      );
    }
  });

  it('login correcto: 200 con usuario y tokens nuevos', async () => {
    const servidor = cliente(app);
    const { correo } = await registrar(servidor);

    const login = await servidor
      .post('/auth/login')
      .send({ correo, password: PASSWORD });

    expect(login.status).toBe(200);
    expect(login.body.usuario.correo).toBe(correo);
    expect(typeof login.body.tokens.accessToken).toBe('string');
    expectSinHash(login.body);
  });

  it('credenciales inválidas: mismo 401 y mensaje para correo inexistente y contraseña mala', async () => {
    const servidor = cliente(app);
    const { correo } = await registrar(servidor);

    const inexistente = await servidor
      .post('/auth/login')
      .send({ correo: crearCorreo('noexiste'), password: PASSWORD });
    const mala = await servidor
      .post('/auth/login')
      .send({ correo, password: 'incorrecta' });

    expect(inexistente.status).toBe(401);
    expect(mala.status).toBe(401);
    expect(inexistente.body.codigo).toBe('CREDENCIALES_INVALIDAS');
    expect(mala.body).toMatchObject({
      codigo: inexistente.body.codigo,
      mensaje: inexistente.body.mensaje,
    });
    expectSinHash(inexistente.body);
  });

  it('6 intentos de login en un minuto para la misma IP+correo → 429', async () => {
    const servidor = cliente(app);
    const correo = crearCorreo('bloqueo');
    const estados: number[] = [];

    for (let intento = 0; intento < 6; intento += 1) {
      const respuesta = await servidor
        .post('/auth/login')
        .send({ correo, password: 'incorrecta' });
      estados.push(respuesta.status);

      if (intento === 5) {
        expect(respuesta.body.codigo).toBe('DEMASIADAS_PETICIONES');
      }
    }

    expect(estados.slice(0, 5)).toEqual([401, 401, 401, 401, 401]);
    expect(estados[5]).toBe(429);
  });

  it('access expirado → 401 TOKEN_EXPIRADO; token basura → 401 NO_AUTENTICADO', async () => {
    const servidor = cliente(app);
    const { cuerpo } = await registrar(servidor);

    const config = app.get(ConfigService) as ConfigService<AppConfig, true>;
    const jwt = new JwtService({
      secret: config.get('jwt.accessSecret', { infer: true }),
    });
    const expirado = await jwt.signAsync(
      {
        sub: cuerpo.usuario.id,
        roles: cuerpo.usuario.roles,
        modo: cuerpo.usuario.modoActivo,
      },
      { expiresIn: -10 },
    );

    const conExpirado = await servidor
      .get('/perfil')
      .set('Authorization', `Bearer ${expirado}`);
    const conBasura = await servidor
      .get('/perfil')
      .set('Authorization', 'Bearer no-es-un-jwt');

    expect(conExpirado.status).toBe(401);
    expect(conExpirado.body.codigo).toBe('TOKEN_EXPIRADO');
    expect(conBasura.status).toBe(401);
    expect(conBasura.body.codigo).toBe('NO_AUTENTICADO');
  });

  it('refresh reutilizado → 401 y familia completa revocada', async () => {
    const servidor = cliente(app);
    const { cuerpo } = await registrar(servidor);

    const primerRefresh = await servidor
      .post('/auth/refresh')
      .send({ refreshToken: cuerpo.tokens.refreshToken });
    expect(primerRefresh.status).toBe(200);
    const nuevo = primerRefresh.body as RespuestaAuth;
    expect(nuevo.tokens.refreshToken).not.toBe(cuerpo.tokens.refreshToken);

    const reutilizado = await servidor
      .post('/auth/refresh')
      .send({ refreshToken: cuerpo.tokens.refreshToken });
    expect(reutilizado.status).toBe(401);
    expect(reutilizado.body.codigo).toBe('NO_AUTENTICADO');

    const anterior = await servidor
      .post('/auth/refresh')
      .send({ refreshToken: nuevo.tokens.refreshToken });
    expect(anterior.status).toBe(401);

    const filas = (await dataSource?.query(
      'SELECT revocado_en FROM refresh_token WHERE usuario_id = $1',
      [cuerpo.usuario.id],
    )) as Array<{ revocado_en: Date | null }>;
    expect(filas.length).toBeGreaterThanOrEqual(2);
    expect(filas.every((fila) => fila.revocado_en !== null)).toBe(true);
  });

  it('logout requiere access, es idempotente y deja el refresh inservible', async () => {
    const servidor = cliente(app);
    const { cuerpo } = await registrar(servidor);
    const autorizacion = `Bearer ${cuerpo.tokens.accessToken}`;

    const sinToken = await servidor
      .post('/auth/logout')
      .send({ refreshToken: cuerpo.tokens.refreshToken });
    expect(sinToken.status).toBe(401);

    const primero = await servidor
      .post('/auth/logout')
      .set('Authorization', autorizacion)
      .send({ refreshToken: cuerpo.tokens.refreshToken });
    const segundo = await servidor
      .post('/auth/logout')
      .set('Authorization', autorizacion)
      .send({ refreshToken: cuerpo.tokens.refreshToken });

    expect(primero.status).toBe(204);
    expect(segundo.status).toBe(204);

    const refresh = await servidor
      .post('/auth/refresh')
      .send({ refreshToken: cuerpo.tokens.refreshToken });
    expect(refresh.status).toBe(401);
  });

  it('perfil: GET autenticado y PATCH solo del nombre', async () => {
    const servidor = cliente(app);
    const { cuerpo, correo } = await registrar(servidor);
    const autorizacion = `Bearer ${cuerpo.tokens.accessToken}`;

    const perfil = await servidor
      .get('/perfil')
      .set('Authorization', autorizacion);
    expect(perfil.status).toBe(200);
    expect(perfil.body).toMatchObject({ correo, nombre: 'Ana E2E' });
    expectSinHash(perfil.body);

    const actualizado = await servidor
      .patch('/perfil')
      .set('Authorization', autorizacion)
      .send({ nombre: '  Nombre Nuevo  ' });
    expect(actualizado.status).toBe(200);
    expect(actualizado.body.nombre).toBe('Nombre Nuevo');

    const invalido = await servidor
      .patch('/perfil')
      .set('Authorization', autorizacion)
      .send({ nombre: 'A' });
    expect(invalido.status).toBe(400);
    expect(invalido.body.codigo).toBe('DATOS_INVALIDOS');
  });

  it('POST /perfil/modo a un rol no poseído → 403 SIN_PERMISO', async () => {
    const servidor = cliente(app);
    const { cuerpo } = await registrar(servidor);
    const autorizacion = `Bearer ${cuerpo.tokens.accessToken}`;

    const ajeno = await servidor
      .post('/perfil/modo')
      .set('Authorization', autorizacion)
      .send({ modo: Rol.Creador });
    expect(ajeno.status).toBe(403);
    expect(ajeno.body.codigo).toBe('SIN_PERMISO');

    const propio = await servidor
      .post('/perfil/modo')
      .set('Authorization', autorizacion)
      .send({ modo: Rol.Explorador });
    expect(propio.status).toBe(200);
    expect(propio.body.modoActivo).toBe(Rol.Explorador);
  });

  it('jerarquía real: creador accede tras otorgarRol y se revoca al retirarlo', async () => {
    const servidor = cliente(app);
    const auth = app.get(AuthService);
    const { cuerpo } = await registrar(servidor);
    const autorizacion = `Bearer ${cuerpo.tokens.accessToken}`;

    const antes = await servidor
      .get('/prueba-roles/creador')
      .set('Authorization', autorizacion);
    expect(antes.status).toBe(403);

    const conCreador = await auth.otorgarRol(cuerpo.usuario.id, Rol.Creador);
    expect(conCreador.roles).toEqual(
      expect.arrayContaining([Rol.Explorador, Rol.Creador]),
    );

    // El mismo access token funciona: la estrategia lee roles actuales de BD.
    const despues = await servidor
      .get('/prueba-roles/creador')
      .set('Authorization', autorizacion);
    expect(despues.status).toBe(200);

    await auth.retirarRol(cuerpo.usuario.id, Rol.Creador);
    const revocado = await servidor
      .get('/prueba-roles/creador')
      .set('Authorization', autorizacion);
    expect(revocado.status).toBe(403);

    await expect(
      auth.otorgarRol(cuerpo.usuario.id, Rol.Admin),
    ).rejects.toMatchObject({ response: { codigo: 'SIN_PERMISO' } });
    await expect(
      auth.retirarRol(cuerpo.usuario.id, Rol.Explorador),
    ).rejects.toMatchObject({ response: { codigo: 'ESTADO_INVALIDO' } });
  });

  it('cuenta suspendida: 403 solo con la contraseña correcta', async () => {
    const servidor = cliente(app);
    const { cuerpo, correo } = await registrar(servidor);
    const autorizacion = `Bearer ${cuerpo.tokens.accessToken}`;

    await dataSource?.query(
      `UPDATE usuario SET estado = $1 WHERE id = $2`,
      [EstadoCuenta.Suspendida, cuerpo.usuario.id],
    );

    const mala = await servidor
      .post('/auth/login')
      .send({ correo, password: 'incorrecta' });
    const correcta = await servidor
      .post('/auth/login')
      .send({ correo, password: PASSWORD });
    const conToken = await servidor
      .get('/perfil')
      .set('Authorization', autorizacion);

    expect(mala.status).toBe(401);
    expect(mala.body.codigo).toBe('CREDENCIALES_INVALIDAS');
    expect(correcta.status).toBe(403);
    expect(correcta.body.codigo).toBe('CUENTA_SUSPENDIDA');
    expect(conToken.status).toBe(403);
    expect(conToken.body.codigo).toBe('CUENTA_SUSPENDIDA');
  });

  it('Swagger documenta E-01…E-07 con los esquemas de auth', () => {
    const documento = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().setTitle('Trekko API').setVersion('0.1.0').build(),
    );

    for (const ruta of [
      '/auth/register',
      '/auth/login',
      '/auth/refresh',
      '/auth/logout',
      '/perfil',
      '/perfil/modo',
    ]) {
      expect(documento.paths[ruta]).toBeDefined();
    }

    expect(documento.paths['/auth/register']?.post).toBeDefined();
    expect(documento.paths['/auth/login']?.post).toBeDefined();
    expect(documento.paths['/auth/refresh']?.post).toBeDefined();
    expect(documento.paths['/auth/logout']?.post).toBeDefined();
    expect(documento.paths['/perfil']?.get).toBeDefined();
    expect(documento.paths['/perfil']?.patch).toBeDefined();
    expect(documento.paths['/perfil/modo']?.post).toBeDefined();
    expect(documento.components?.schemas?.RespuestaAuthDto).toBeDefined();
    expect(documento.components?.schemas?.UsuarioPublicoDto).toBeDefined();
  });
});
