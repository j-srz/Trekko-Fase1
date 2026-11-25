import { Injectable, type INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type {
  ItinerarioPropuesta,
  OperacionSync,
  RespuestaAuth,
  ResultadoSync,
} from '@trekko/contracts';
import { randomUUID } from 'node:crypto';
import { DataSource } from 'typeorm';
import {
  SyncHandler,
  type ContratoSyncHandler,
  type ResultadoHandlerSync,
} from '../src/common/sync';
import { cliente, crearAppPruebas } from './crear-app';

/**
 * BACK-06 — sincronización offline (`POST /sync`).
 * Datos propios con prefijo `[E2E-SYNC-<runId>]`; limpieza en `afterAll`.
 */

const PASSWORD = 'Clave-E2E-Sync-123';

const ABIERTO_24H = {
  lun: [['00:00', '24:00']],
  mar: [['00:00', '24:00']],
  mie: [['00:00', '24:00']],
  jue: [['00:00', '24:00']],
  vie: [['00:00', '24:00']],
  sab: [['00:00', '24:00']],
  dom: [['00:00', '24:00']],
};

/** Handlers efímeros: demuestran que un módulo nuevo no toca `common/sync`. */
@Injectable()
@SyncHandler('e2e.eco')
class HandlerEco implements ContratoSyncHandler {
  async ejecutar(
    _usuarioId: string,
    datos: Record<string, unknown>,
  ): Promise<ResultadoHandlerSync> {
    return { eco: datos.valor ?? null };
  }
}

@Injectable()
@SyncHandler('e2e.falla')
class HandlerFalla implements ContratoSyncHandler {
  async ejecutar(): Promise<ResultadoHandlerSync> {
    throw new Error('fallo deliberado del handler de prueba');
  }
}

interface UsuarioE2e {
  id: string;
  autorizacion: string;
}

describe('BACK-06 — sincronización offline', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let servidor: ReturnType<typeof cliente>;

  const runId = String(Date.now());
  const prefijo = `[E2E-SYNC-${runId}]`;
  const correoPrefijo = `sync-e2e-${runId}-`;
  const clavePrefijo = `e2e-sync-${runId}`;
  const slugCategoria = `${clavePrefijo}-cat`;

  let titular: UsuarioE2e;
  let otro: UsuarioE2e;
  let limitador: UsuarioE2e;

  let municipioId = 0;
  let poiId = '';
  let propuesta: ItinerarioPropuesta;

  const opIdsLoteValido: string[] = [];
  let resultadoLoteValido: ResultadoSync[] = [];

  function fechaFutura(): string {
    const ahora = new Date();
    ahora.setUTCDate(ahora.getUTCDate() + 10);
    return ahora.toISOString().slice(0, 10);
  }

  function operacion(
    tipo: string,
    datos: Record<string, unknown>,
    opId: string = randomUUID(),
    ocurridoEn: string = new Date().toISOString(),
  ): OperacionSync {
    return { opId, tipo, datos, ocurridoEn };
  }

  function operacionGuardar(
    opId: string = randomUUID(),
    sobre: Partial<ItinerarioPropuesta> = {},
  ): OperacionSync {
    return operacion('itinerario.guardar', {
      titulo: `${prefijo} guardado`,
      propuesta: { ...propuesta, ...sobre },
    }, opId);
  }

  async function registrar(etiqueta: string): Promise<UsuarioE2e> {
    const respuesta = await servidor.post('/auth/register').send({
      nombre: `E2E Sync ${etiqueta}`,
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

  function postSync(
    usuario: UsuarioE2e,
    operaciones: OperacionSync[],
  ): ReturnType<ReturnType<typeof cliente>['post']> {
    return servidor
      .post('/sync')
      .set(cabecera(usuario))
      .send({ operaciones });
  }

  function cabecera(usuario: UsuarioE2e): Record<string, string> {
    return { Authorization: usuario.autorizacion };
  }

  async function contar(sql: string, parametros: unknown[] = []): Promise<number> {
    const filas = await dataSource.query<Array<{ total: number }>>(
      sql,
      parametros,
    );
    return filas[0]?.total ?? 0;
  }

  async function limpiar(): Promise<void> {
    const usuarios = `SELECT id FROM usuario WHERE correo LIKE $1`;
    await dataSource.query(
      `DELETE FROM itinerario WHERE usuario_id IN (${usuarios})`,
      [`${correoPrefijo}%`],
    );
    await dataSource.query(
      `DELETE FROM sync_operacion WHERE usuario_id IN (${usuarios})`,
      [`${correoPrefijo}%`],
    );
    await dataSource.query('DELETE FROM usuario WHERE correo LIKE $1', [
      `${correoPrefijo}%`,
    ]);
    await dataSource.query('DELETE FROM poi WHERE nombre LIKE $1', [
      `${prefijo}%`,
    ]);
    await dataSource.query('DELETE FROM municipio WHERE clave LIKE $1', [
      `${clavePrefijo}%`,
    ]);
    await dataSource.query('DELETE FROM categoria WHERE slug LIKE $1', [
      `${clavePrefijo}%`,
    ]);
  }

  beforeAll(async () => {
    app = await crearAppPruebas([], [HandlerEco, HandlerFalla]);
    dataSource = app.get(DataSource);
    await dataSource.runMigrations();
    servidor = cliente(app);

    titular = await registrar('titular');
    otro = await registrar('otro');
    limitador = await registrar('limitador');

    const categorias = await dataSource.query<Array<{ id: number }>>(
      `
        INSERT INTO categoria (slug, nombre, tipo_gasto)
        VALUES ($1, $2, 'comida')
        RETURNING id
      `,
      [slugCategoria, `${prefijo} categoría`],
    );
    const categoriaId = categorias[0].id;

    const municipios = await dataSource.query<Array<{ id: number }>>(
      `
        INSERT INTO municipio (clave, nombre, es_pueblo_magico, centroide)
        VALUES ($1, $2, false, ST_SetSRID(ST_MakePoint(-102.3, 21.88), 4326))
        RETURNING id
      `,
      [`${clavePrefijo}-mun`, `${prefijo} municipio`],
    );
    municipioId = municipios[0].id;

    const pois = await dataSource.query<Array<{ id: string }>>(
      `
        INSERT INTO poi (
          nombre, categoria_id, municipio_id, ubicacion, costo_promedio,
          duracion_visita_min, horario, contacto, puntuacion_visible, activo
        )
        VALUES (
          $1, $2::smallint, $3::smallint,
          ST_SetSRID(ST_MakePoint(-102.3, 21.88), 4326),
          50, 60::smallint, $4::jsonb, '{}'::jsonb, 4, true
        )
        RETURNING id
      `,
      [`${prefijo} POI`, categoriaId, municipioId, JSON.stringify(ABIERTO_24H)],
    );
    poiId = pois[0].id;

    const fecha = fechaFutura();
    propuesta = {
      parametros: {
        municipioId,
        fecha,
        duracionHoras: 1,
        presupuestoMxn: 500,
        intereses: [],
        incluirHospedaje: false,
        permitirDividirDias: false,
        horaInicio: '09:00',
      },
      dias: [
        {
          dia: 1,
          fecha,
          paradas: [
            {
              orden: 1,
              poiId,
              nombre: `${prefijo} POI`,
              categoriaSlug: slugCategoria,
              horaLlegada: '09:00',
              duracionVisitaMin: 60,
              costoMxn: 50,
              traslado: null,
            },
          ],
        },
      ],
      costoTotalMxn: 50,
      duracionTotalMin: 60,
      desglose: {
        accesos: 0,
        comida: 50,
        compras: 0,
        hospedaje: 0,
        traslados: 0,
      },
      dentroDePresupuesto: true,
      advertencias: [],
      sugerencias: [],
      origen: 'local',
    };
  });

  afterAll(async () => {
    await limpiar();
    if (app) {
      await app.close();
    }
  });

  it('procesa 3 operaciones válidas en orden y las persiste', async () => {
    const operaciones = [operacionGuardar(), operacionGuardar(), operacionGuardar()];
    opIdsLoteValido.push(...operaciones.map((op) => op.opId));

    const respuesta = await postSync(titular, operaciones);

    expect(respuesta.status).toBe(200);
    const resultados = (respuesta.body as { resultados: ResultadoSync[] })
      .resultados;
    expect(resultados.map((r) => r.opId)).toEqual(opIdsLoteValido);
    expect(resultados.every((r) => r.estado === 'ok')).toBe(true);
    expect(resultados.every((r) => typeof r.resultado?.itinerarioId === 'string')).toBe(
      true,
    );
    resultadoLoteValido = resultados;

    expect(
      await contar(
        'SELECT count(*)::int AS total FROM itinerario WHERE usuario_id = $1 AND op_id = ANY($2::uuid[])',
        [titular.id, opIdsLoteValido],
      ),
    ).toBe(3);
    expect(
      await contar(
        'SELECT count(*)::int AS total FROM sync_operacion WHERE usuario_id = $1 AND op_id = ANY($2::uuid[]) AND estado = $3',
        [titular.id, opIdsLoteValido, 'ok'],
      ),
    ).toBe(3);
  });

  it('reenvía el mismo lote como duplicada sin filas nuevas', async () => {
    const respuesta = await postSync(
      titular,
      opIdsLoteValido.map((opId) => operacionGuardar(opId)),
    );

    expect(respuesta.status).toBe(200);
    const resultados = (respuesta.body as { resultados: ResultadoSync[] })
      .resultados;
    expect(resultados.map((r) => r.estado)).toEqual([
      'duplicada',
      'duplicada',
      'duplicada',
    ]);
    expect(resultados.map((r) => r.resultado?.itinerarioId)).toEqual(
      resultadoLoteValido.map((r) => r.resultado?.itinerarioId),
    );
    expect(
      await contar(
        'SELECT count(*)::int AS total FROM itinerario WHERE usuario_id = $1 AND op_id = ANY($2::uuid[])',
        [titular.id, opIdsLoteValido],
      ),
    ).toBe(3);
  });

  it('en un lote mixto solo persiste la operación válida', async () => {
    const valida = operacionGuardar();
    const desconocida = operacion('tipo.inexistente', { x: 1 });
    const invalida = operacion('itinerario.guardar', {
      propuesta: { parametros: {} },
    });

    const respuesta = await postSync(titular, [valida, desconocida, invalida]);
    expect(respuesta.status).toBe(200);
    const resultados = (respuesta.body as { resultados: ResultadoSync[] })
      .resultados;

    expect(resultados.map((r) => r.estado)).toEqual([
      'ok',
      'rechazada',
      'rechazada',
    ]);
    expect(resultados[1].motivo).toBe('TIPO_DESCONOCIDO');
    expect(resultados[2].motivo).toBe('DATOS_INVALIDOS');

    expect(
      await contar(
        'SELECT count(*)::int AS total FROM itinerario WHERE op_id = $1::uuid',
        [valida.opId],
      ),
    ).toBe(1);
    expect(
      await contar(
        'SELECT count(*)::int AS total FROM itinerario WHERE op_id IN ($1::uuid, $2::uuid)',
        [desconocida.opId, invalida.opId],
      ),
    ).toBe(0);

    // Los rechazos también quedan registrados y se reenvían como duplicada.
    const reenvio = await postSync(titular, [desconocida, invalida]);
    const repetidos = (reenvio.body as { resultados: ResultadoSync[] })
      .resultados;
    expect(repetidos.map((r) => r.estado)).toEqual(['duplicada', 'duplicada']);
    expect(repetidos.map((r) => r.motivo)).toEqual([
      'TIPO_DESCONOCIDO',
      'DATOS_INVALIDOS',
    ]);
  });

  it('rechaza un opId ya usado por otro usuario', async () => {
    const original = operacionGuardar();
    const primera = await postSync(titular, [original]);
    expect(primera.status).toBe(200);
    expect(
      (primera.body as { resultados: ResultadoSync[] }).resultados[0].estado,
    ).toBe('ok');

    const ajena = await postSync(otro, [operacionGuardar(original.opId)]);
    const resultado = (ajena.body as { resultados: ResultadoSync[] })
      .resultados[0];
    expect(resultado.estado).toBe('rechazada');
    expect(resultado.motivo).toBe('DATOS_INVALIDOS');
    expect(
      await contar(
        'SELECT count(*)::int AS total FROM itinerario WHERE usuario_id = $1',
        [otro.id],
      ),
    ).toBe(0);
  });

  it('rechaza lotes de más de 100 operaciones', async () => {
    const operaciones = Array.from({ length: 101 }, () => operacionGuardar());
    const respuesta = await postSync(titular, operaciones);
    expect(respuesta.status).toBe(400);
    expect(respuesta.body.codigo).toBe('DATOS_INVALIDOS');
  });

  it('una excepción inesperada hace rollback y no afecta a las siguientes', async () => {
    const antes = operacionGuardar();
    const rompe = operacionGuardar(randomUUID(), {
      parametros: { ...propuesta.parametros, municipioId: 32000 },
    });
    const despues = operacionGuardar();

    const respuesta = await postSync(titular, [antes, rompe, despues]);
    expect(respuesta.status).toBe(200);
    const resultados = (respuesta.body as { resultados: ResultadoSync[] })
      .resultados;

    expect(resultados.map((r) => r.estado)).toEqual([
      'ok',
      'rechazada',
      'ok',
    ]);
    expect(resultados[1].motivo).toBe('ERROR_INTERNO');
    // El alta fallida no dejó rastro (misma transacción que el reclamo).
    expect(
      await contar(
        'SELECT count(*)::int AS total FROM itinerario WHERE op_id = $1::uuid',
        [rompe.opId],
      ),
    ).toBe(0);
    expect(
      await contar(
        'SELECT count(*)::int AS total FROM sync_operacion WHERE op_id = $1::uuid AND estado = $2 AND motivo_rechazo = $3',
        [rompe.opId, 'rechazada', 'ERROR_INTERNO'],
      ),
    ).toBe(1);
  });

  it('resuelve la concurrencia del mismo opId con una ok y una duplicada', async () => {
    const operacionConcurrente = operacionGuardar();

    const [a, b] = await Promise.all([
      postSync(titular, [operacionConcurrente]),
      postSync(titular, [operacionConcurrente]),
    ]);
    expect(a.status).toBe(200);
    expect(b.status).toBe(200);

    const estados = [
      (a.body as { resultados: ResultadoSync[] }).resultados[0].estado,
      (b.body as { resultados: ResultadoSync[] }).resultados[0].estado,
    ].sort();
    expect(estados).toEqual(['duplicada', 'ok']);
    expect(
      await contar(
        'SELECT count(*)::int AS total FROM itinerario WHERE op_id = $1::uuid',
        [operacionConcurrente.opId],
      ),
    ).toBe(1);
    expect(
      await contar(
        'SELECT count(*)::int AS total FROM sync_operacion WHERE op_id = $1::uuid',
        [operacionConcurrente.opId],
      ),
    ).toBe(1);
  });

  it('rechaza un ocurridoEn a más de 5 minutos en el futuro', async () => {
    const futura = operacionGuardar();
    futura.ocurridoEn = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    const respuesta = await postSync(titular, [futura]);
    const resultado = (respuesta.body as { resultados: ResultadoSync[] })
      .resultados[0];
    expect(resultado.estado).toBe('rechazada');
    expect(resultado.motivo).toBe('DATOS_INVALIDOS');
    expect(
      await contar(
        'SELECT count(*)::int AS total FROM itinerario WHERE op_id = $1::uuid',
        [futura.opId],
      ),
    ).toBe(0);
  });

  it('elimina itinerarios por sync y respeta la propiedad', async () => {
    const crear = await postSync(titular, [operacionGuardar()]);
    const creada = (crear.body as { resultados: ResultadoSync[] }).resultados[0];
    const itinerarioId = creada.resultado?.itinerarioId as string;
    expect(itinerarioId).toBeDefined();

    const eliminar = operacion('itinerario.eliminar', { itinerarioId });
    const primera = await postSync(titular, [eliminar]);
    expect(
      (primera.body as { resultados: ResultadoSync[] }).resultados[0].estado,
    ).toBe('ok');

    const consulta = await servidor
      .get(`/itinerarios/${itinerarioId}`)
      .set(cabecera(titular));
    expect(consulta.status).toBe(404);

    const repetida = await postSync(titular, [eliminar]);
    expect(
      (repetida.body as { resultados: ResultadoSync[] }).resultados[0].estado,
    ).toBe('duplicada');

    // Un tercero no puede eliminar un itinerario ajeno.
    const ajenaCreacion = await servidor
      .post('/itinerarios')
      .set(cabecera(titular))
      .send({ opId: randomUUID(), propuesta });
    expect(ajenaCreacion.status).toBe(201);
    const ajeno = operacion('itinerario.eliminar', {
      itinerarioId: ajenaCreacion.body.id,
    });
    const intento = await postSync(otro, [ajeno]);
    const resultado = (intento.body as { resultados: ResultadoSync[] })
      .resultados[0];
    expect(resultado.estado).toBe('rechazada');
    expect(resultado.motivo).toBe('NO_ENCONTRADO');
    expect(
      (
        await servidor
          .get(`/itinerarios/${String(ajenaCreacion.body.id)}`)
          .set(cabecera(titular))
      ).status,
    ).toBe(200);
  });

  it('descubre handlers nuevos sin tocar common/sync', async () => {
    const eco = operacion('e2e.eco', { valor: 42 });
    const falla = operacion('e2e.falla', {});
    const valida = operacionGuardar();

    const respuesta = await postSync(titular, [eco, falla, valida]);
    expect(respuesta.status).toBe(200);
    const resultados = (respuesta.body as { resultados: ResultadoSync[] })
      .resultados;

    expect(resultados.map((r) => r.estado)).toEqual([
      'ok',
      'rechazada',
      'ok',
    ]);
    expect(resultados[0].resultado).toEqual({ eco: 42 });
    expect(resultados[1].motivo).toBe('ERROR_INTERNO');
  });

  it('valida la forma del lote en el borde', async () => {
    const vacio = await postSync(titular, []);
    expect(vacio.status).toBe(400);

    const tipoLargo = await servidor
      .post('/sync')
      .set(cabecera(titular))
      .send({
        operaciones: [
          operacion('x'.repeat(61), {}),
        ],
      });
    expect(tipoLargo.status).toBe(400);

    const opIdInvalido = await postSync(
      titular,
      [operacion('itinerario.eliminar', { itinerarioId: randomUUID() }, 'no-es-uuid')],
    );
    expect(opIdInvalido.status).toBe(400);

    const sinOcurrido = await servidor
      .post('/sync')
      .set(cabecera(titular))
      .send({
        operaciones: [
          {
            opId: randomUUID(),
            tipo: 'itinerario.eliminar',
            datos: { itinerarioId: randomUUID() },
          },
        ],
      });
    expect(sinOcurrido.status).toBe(400);

    const datoNoObjeto = await servidor
      .post('/sync')
      .set(cabecera(titular))
      .send({
        operaciones: [
          {
            ...operacion('itinerario.eliminar', {}),
            datos: ['no', 'es', 'objeto'],
          },
        ],
      });
    expect(datoNoObjeto.status).toBe(400);
  });

  it('exige autenticación', async () => {
    const respuesta = await servidor.post('/sync').send({ operaciones: [] });
    expect(respuesta.status).toBe(401);
    expect(respuesta.body.codigo).toBe('NO_AUTENTICADO');
  });

  it('aplica el throttle de 30 peticiones por minuto por usuario', async () => {
    let ultima = 0;
    for (let indice = 0; indice < 30; indice += 1) {
      const respuesta = await postSync(limitador, []);
      // El guard cuenta antes de la validación del DTO.
      expect(respuesta.status).toBe(400);
      ultima = respuesta.status;
    }
    expect(ultima).toBe(400);

    const bloqueada = await postSync(limitador, []);
    expect(bloqueada.status).toBe(429);
    expect(bloqueada.body.codigo).toBe('DEMASIADAS_PETICIONES');
  });

  it('documenta E-20 en Swagger', () => {
    const documento = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().addBearerAuth().build(),
    );
    expect(documento.paths['/sync']).toBeDefined();
    expect(documento.paths['/sync'].post?.security).toBeDefined();
    expect(documento.components?.schemas?.RespuestaSyncDto).toBeDefined();
  });
});
