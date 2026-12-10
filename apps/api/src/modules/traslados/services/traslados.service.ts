import { Injectable } from '@nestjs/common';
import type {
  Coordenada,
  ErrorTraslado,
  FilaMatriz,
  FilaTramo,
  ParTraslado,
  PerfilTraslado,
  ResultadoMatriz,
  ResultadoPolylines,
} from '../tipos';
import {
  clavePar,
  PERFIL_POLYLINE_POR_DEFECTO,
  PERFILES_TRASLADO,
} from '../tipos';
import type { TrasladoRepository } from '../repositories/traslado.repository';
import { agruparPares } from './agrupacion';
import { construirWktLineString } from './polyline';
import {
  ErrorValhalla,
  type ClienteValhalla,
} from './valhalla.client';

/**
 * Worker de traslados (OLA-3-B2). Corre FUERA de la petición del usuario; el
 * generador solo lee la tabla `traslado`.
 *
 * - Matriz: lee `v_traslados_faltantes` por perfil, pide `sources_to_targets`
 *   por bloques y escribe distancia/duración. Idempotente y reanudable: el
 *   upsert solo reescribe filas obsoletas o con otra `version_red`, y una fila
 *   vigente nunca vuelve a la cola. Si Valhalla devuelve una celda nula, el par
 *   se completa con `/route` (sin guardar el trazo).
 * - Trazos: calcula `polyline`/`ruta` solo para los pares consecutivos usados
 *   por `ruta_poi` e `itinerario_parada`, no para los ~269 100 pares.
 */

export interface OpcionesTraslados {
  /** Versión del extracto OSM (`VALHALLA_VERSION_RED`). */
  versionRed: string;
  /** Pares por bloque de matriz. */
  tamanoLote?: number;
  /** Orígenes/destinos máximos por petición de matriz. */
  ladoMaximo?: number;
}

export interface OpcionesMatriz {
  perfiles?: readonly PerfilTraslado[];
  /** Tope total de pares resueltos por perfil en esta corrida. */
  limite?: number;
}

export interface OpcionesPolylines {
  perfil?: PerfilTraslado;
  limite?: number;
}

export const TAMANO_LOTE_POR_DEFECTO = 50;
export const LADO_MAXIMO_MATRIZ = 50;
/** Tope de filas leídas de la vista por vuelta. */
const LECTURA_MAXIMA_POR_VUELTA = 5_000;

interface ResultadoBloque {
  resueltos: number;
  insertados: number;
  actualizados: number;
  fallidos: ParTraslado[];
}

@Injectable()
export class TrasladosService {
  private readonly tamanoLote: number;
  private readonly ladoMaximo: number;

  constructor(
    private readonly repositorio: TrasladoRepository,
    private readonly valhalla: ClienteValhalla,
    private readonly opciones: OpcionesTraslados,
  ) {
    this.tamanoLote = opciones.tamanoLote ?? TAMANO_LOTE_POR_DEFECTO;
    this.ladoMaximo = opciones.ladoMaximo ?? LADO_MAXIMO_MATRIZ;
  }

  /** Cobertura por perfil (calculados / esperados / pendientes). */
  async resumenCobertura() {
    return this.repositorio.cobertura();
  }

  /** Fila vigente de un par; `null` si falta o está obsoleta. */
  async obtener(
    origenId: string,
    destinoId: string,
    perfil: PerfilTraslado,
  ): Promise<FilaMatriz | null> {
    return this.repositorio.obtener(origenId, destinoId, perfil);
  }

  /** Parámetros editables del generador (`config_generador`). */
  async obtenerConfiguracion(): Promise<Record<string, number>> {
    return this.repositorio.obtenerConfiguracion();
  }

  /**
   * Matriz del perfil para los candidatos de una generación. Una sola consulta
   * indexada; el generador recibe un `Map` y nunca consulta par por par.
   */
  async obtenerMatriz(
    ids: readonly string[],
    perfil: PerfilTraslado,
  ): Promise<Map<string, FilaTramo>> {
    const filas = await this.repositorio.listarMatriz(ids, perfil);
    return new Map(
      filas.map((fila) => [
        claveTramo(fila.origenId, fila.destinoId),
        fila,
      ]),
    );
  }

  /** Trazos de pares concretos; vacío si el worker aún no los calculó. */
  async obtenerTramosDePares(
    pares: readonly { origenId: string; destinoId: string }[],
    perfil: PerfilTraslado,
  ): Promise<Map<string, FilaTramo>> {
    const filas = await this.repositorio.listarTramosDePares(pares, perfil);
    return new Map(
      filas.map((fila) => [
        claveTramo(fila.origenId, fila.destinoId),
        fila,
      ]),
    );
  }

  /**
   * Procesa la matriz de los perfiles pedidos. Devuelve cuántos pares escribió
   * y los errores por par/bloque; el CLI usa `errores.length > 0` para salir
   * con código distinto de cero.
   */
  async procesarMatriz(
    opciones: OpcionesMatriz = {},
  ): Promise<ResultadoMatriz> {
    const perfiles = opciones.perfiles ?? PERFILES_TRASLADO;
    const errores: ErrorTraslado[] = [];
    let escritos = 0;

    for (const perfil of perfiles) {
      const resultado = await this.procesarPerfil(perfil, opciones.limite);
      escritos += resultado.escritos;
      errores.push(...resultado.errores);
    }

    return { perfiles: [...perfiles], escritos, errores };
  }

  /**
   * Calcula los trazos de los pares consecutivos ya usados. No escribe
   * distancia ni duración: eso es de la matriz.
   */
  async procesarPolylines(
    opciones: OpcionesPolylines = {},
  ): Promise<ResultadoPolylines> {
    const perfil = opciones.perfil ?? PERFIL_POLYLINE_POR_DEFECTO;
    const limite = opciones.limite ?? Number.POSITIVE_INFINITY;
    const errores: ErrorTraslado[] = [];
    let trazos = 0;

    for (;;) {
      if (trazos >= limite) {
        break;
      }
      const pares = await this.repositorio.listarParesSinTrazo(
        perfil,
        Math.min(limite - trazos, LECTURA_MAXIMA_POR_VUELTA),
      );
      if (pares.length === 0) {
        break;
      }

      let progreso = 0;
      for (const par of pares) {
        if (trazos >= limite) {
          break;
        }
        const puntos = await this.repositorio.obtenerPuntosRuteo([
          par.origenId,
          par.destinoId,
        ]);
        const origen = puntos.get(par.origenId);
        const destino = puntos.get(par.destinoId);
        if (!origen || !destino) {
          errores.push({
            perfil,
            origenId: par.origenId,
            destinoId: par.destinoId,
            mensaje: 'El POI no tiene ubicación para el trazo.',
          });
          continue;
        }

        try {
          const ruta = await this.valhalla.ruta({ perfil, origen, destino });
          const wkt = construirWktLineString(ruta.coordenadas);
          if (!wkt) {
            errores.push({
              perfil,
              origenId: par.origenId,
              destinoId: par.destinoId,
              mensaje: 'La ruta no trajo un trazo con al menos dos puntos.',
            });
            continue;
          }
          await this.repositorio.guardarTrazo({
            origenId: par.origenId,
            destinoId: par.destinoId,
            perfil,
            polyline: ruta.polyline,
            wkt,
          });
          trazos += 1;
          progreso += 1;
        } catch (error) {
          errores.push({
            perfil,
            origenId: par.origenId,
            destinoId: par.destinoId,
            mensaje: mensajeDeError(error),
          });
        }
      }

      if (progreso === 0) {
        break;
      }
    }

    return {
      perfil,
      trazos,
      pendientes: await this.repositorio.contarParesSinTrazo(perfil),
      errores,
    };
  }

  private async procesarPerfil(
    perfil: PerfilTraslado,
    limite?: number,
  ): Promise<{ escritos: number; errores: ErrorTraslado[] }> {
    const tope = limite ?? Number.POSITIVE_INFINITY;
    const errores: ErrorTraslado[] = [];
    const fallidos = new Set<string>();
    let escritos = 0;

    for (;;) {
      const restantes = tope - escritos;
      if (restantes <= 0) {
        break;
      }

      // Se piden de más para no quedarse atorado en pares que fallaron.
      const aLeer =
        Math.min(restantes, this.tamanoLote) + fallidos.size;
      const disponibles = await this.repositorio.listarFaltantes(perfil, aLeer);
      const pares = disponibles.filter(
        (par) => !fallidos.has(clavePar(par.origenId, par.destinoId, perfil)),
      );
      if (pares.length === 0) {
        break;
      }

      let progreso = 0;
      for (const bloque of agruparPares(pares, this.ladoMaximo)) {
        if (escritos >= tope) {
          break;
        }
        const resultado = await this.procesarBloque(perfil, bloque, errores);
        escritos += resultado.resueltos;
        progreso += resultado.resueltos;
        for (const par of resultado.fallidos) {
          fallidos.add(clavePar(par.origenId, par.destinoId, perfil));
        }
      }

      if (progreso === 0) {
        break;
      }
    }

    return { escritos, errores };
  }

  private async procesarBloque(
    perfil: PerfilTraslado,
    bloque: readonly ParTraslado[],
    errores: ErrorTraslado[],
  ): Promise<ResultadoBloque> {
    const fallidos: ParTraslado[] = [];
    const ids = [
      ...new Set(bloque.flatMap((par) => [par.origenId, par.destinoId])),
    ];
    const puntos = await this.repositorio.obtenerPuntosRuteo(ids);

    const conPunto = bloque.filter((par) => {
      const completo =
        (puntos.get(par.origenId) !== undefined &&
          puntos.get(par.destinoId) !== undefined);
      if (!completo) {
        fallidos.push(par);
        errores.push({
          perfil,
          origenId: par.origenId,
          destinoId: par.destinoId,
          mensaje: 'El POI no tiene ubicación para la matriz.',
        });
      }
      return completo;
    });

    if (conPunto.length === 0) {
      return { resueltos: 0, insertados: 0, actualizados: 0, fallidos };
    }

    const origenes = [...new Set(conPunto.map((par) => par.origenId))];
    const destinos = [...new Set(conPunto.map((par) => par.destinoId))];
    const porId = new Map<string, Coordenada>(puntos);

    const celdas = await this.valhalla
      .matriz({
        perfil,
        origenes: origenes.map((id) => porId.get(id) as Coordenada),
        destinos: destinos.map((id) => porId.get(id) as Coordenada),
      })
      .catch(async (error: unknown) => {
        // Un bloque puede fallar por un punto no enlazable; se reintenta origen
        // por origen para aislar cuál y no perder el resto del lote.
        if (!(error instanceof ErrorValhalla)) {
          throw error;
        }
        return this.reintentarPorOrigen(perfil, origenes, destinos, porId, {
          errores,
          fallidos,
          bloque: conPunto,
        });
      });

    const claveACelda = new Map(
      celdas.map((celda) => [
        `${origenes[celda.desde]}:${destinos[celda.hasta]}`,
        celda,
      ]),
    );

    const filas: FilaMatriz[] = [];
    const sinCelda: ParTraslado[] = [];
    for (const par of conPunto) {
      const celda = claveACelda.get(`${par.origenId}:${par.destinoId}`);
      if (!celda) {
        sinCelda.push(par);
        continue;
      }
      filas.push({
        origenId: par.origenId,
        destinoId: par.destinoId,
        perfil,
        distanciaM: celda.distanciaM,
        duracionS: celda.duracionS,
      });
    }

    // La matriz puede devolver `time`/`distance` en null para un par aunque
    // `/route` sí lo resuelva (Valhalla depende del conjunto de la petición).
    // Se completa par por par con `/route`; son pocos y nunca se piden trazos.
    for (const par of sinCelda) {
      const origen = porId.get(par.origenId);
      const destino = porId.get(par.destinoId);
      if (!origen || !destino) {
        fallidos.push(par);
        continue;
      }
      try {
        const ruta = await this.valhalla.ruta({ perfil, origen, destino });
        filas.push({
          origenId: par.origenId,
          destinoId: par.destinoId,
          perfil,
          distanciaM: ruta.distanciaM,
          duracionS: ruta.duracionS,
        });
      } catch (error) {
        fallidos.push(par);
        errores.push({
          perfil,
          origenId: par.origenId,
          destinoId: par.destinoId,
          mensaje: mensajeDeError(error),
        });
      }
    }

    if (filas.length === 0) {
      return { resueltos: 0, insertados: 0, actualizados: 0, fallidos };
    }

    const escritura = await this.repositorio.upsertMatriz(
      filas,
      this.opciones.versionRed,
    );
    return {
      resueltos: filas.length,
      insertados: escritura.insertados,
      actualizados: escritura.actualizados,
      fallidos,
    };
  }

  /**
   * Reintento por origen cuando un bloque completo falla. Devuelve las celdas
   * con índices remapeados a `origenes`/`destinos` del bloque original.
   */
  private async reintentarPorOrigen(
    perfil: PerfilTraslado,
    origenes: readonly string[],
    destinos: readonly string[],
    puntos: ReadonlyMap<string, Coordenada>,
    contexto: {
      errores: ErrorTraslado[];
      fallidos: ParTraslado[];
      bloque: readonly ParTraslado[];
    },
  ) {
    const celdas: Array<{
      desde: number;
      hasta: number;
      distanciaM: number;
      duracionS: number;
    }> = [];

    for (let indiceOrigen = 0; indiceOrigen < origenes.length; indiceOrigen += 1) {
      try {
        const respuesta = await this.valhalla.matriz({
          perfil,
          origenes: [puntos.get(origenes[indiceOrigen]) as Coordenada],
          destinos: destinos.map((id) => puntos.get(id) as Coordenada),
        });
        for (const celda of respuesta) {
          celdas.push({
            desde: indiceOrigen,
            hasta: celda.hasta,
            distanciaM: celda.distanciaM,
            duracionS: celda.duracionS,
          });
        }
      } catch (error) {
        const origenId = origenes[indiceOrigen];
        for (const par of contexto.bloque) {
          if (par.origenId === origenId) {
            contexto.fallidos.push(par);
            contexto.errores.push({
              perfil,
              origenId: par.origenId,
              destinoId: par.destinoId,
              mensaje: mensajeDeError(error),
            });
          }
        }
      }
    }

    return celdas;
  }
}

function mensajeDeError(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}

/** Clave de un par dirigido para los mapas que consume el generador. */
export function claveTramo(origenId: string, destinoId: string): string {
  return `${origenId}:${destinoId}`;
}
