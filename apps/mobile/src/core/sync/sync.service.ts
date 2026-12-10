/**
 * Motor de sincronización offline-first (FRONT-02 tarea 7).
 *
 * - Pull: `/municipios`, `/categorias` (reemplazo) y `/pois?actualizadoDesde=…`
 *   (delta paginado; `activo:false` borra local, se avanza la marca de sync).
 * - Push: toma `cola_sync` pendientes (≤ 100) y `POST /sync`; actualiza estados
 *   por `opId` (`ok`/`duplicada` → ok; `rechazada` → rechazada con motivo).
 * - Un solo sync a la vez (candado) y backoff exponencial (2 s … 5 min) ante
 *   errores de red. El `opId` se conserva en los reintentos.
 *
 * Depende de interfaces (puertos) para que las pruebas usen fakes en memoria.
 */
import type {
  Actividad,
  CategoriaPublica,
  MunicipioPublico,
  OperacionSync,
  PoiDelta,
  RespuestaPaginada,
  RespuestaSync,
  ResultadoSync,
  Ruta,
  Servicio,
} from '@trekko/contracts';

import { ErrorApi, esErrorDeRed } from '@/core/api/error-api';
import type { OperacionPendiente } from '@/core/db/repositorios/cola-sync.repo';

export const CLAVE_META_POIS = 'pois_actualizado_desde';
export const CLAVE_META_VERSION_POIS_GENERADOR = 'pois_generador_version';

/**
 * Marca del último sync correcto (FRONT-04). El banner de Inicio la muestra
 * como "datos actualizados al …"; no sustituye a `pois_actualizado_desde`,
 * que es la marca del delta del servidor.
 */
export const CLAVE_META_ULTIMO_SYNC = 'ultima_sincronizacion';

const LIMITE_PULL = 50;
const LIMITE_PUSH = 100;
const LIMITE_RUTAS = 50;
const MAX_PAGINAS_RUTAS = 10;
const VERSION_POIS_GENERADOR = '1';
const DESDE_BACKFILL_POIS = '1970-01-01T00:00:00.000Z';
const RETARDO_INICIAL_MS = 2000;
const RETARDO_MAXIMO_MS = 300_000; // 5 min

/** Puerto del cliente HTTP (lo implementa `ClienteApi`). */
export interface PuertoClienteSync {
  get<T>(ruta: string): Promise<T>;
  post<T>(ruta: string, cuerpo?: unknown): Promise<T>;
}

export interface PuertoPoiRepo {
  aplicarDeltas(deltas: PoiDelta[]): Promise<void>;
}

/** Caché v4 de fichas, servicios y actividades (OLA-4-B2). */
export interface PuertoFichaRepo {
  aplicarLugares(deltas: PoiDelta[]): Promise<void>;
  reemplazarServicios(servicios: Servicio[]): Promise<void>;
  reemplazarActividades(actividades: Actividad[]): Promise<void>;
}

export interface PuertoCatalogoRepo {
  reemplazarMunicipios(municipios: MunicipioPublico[]): Promise<void>;
  reemplazarCategorias(categorias: CategoriaPublica[]): Promise<void>;
}

/** Caché de rutas publicadas (FRONT-06). */
export interface PuertoRutaRepo {
  reemplazarRutas(rutas: Ruta[]): Promise<void>;
}

/**
 * Actualización del estado de sync de itinerarios locales (FRONT-06). El repo
 * ignora los `opId` que no corresponden a un itinerario.
 */
export interface PuertoItinerarioSync {
  aplicarResultadoSync(
    opId: string,
    estado: 'ok' | 'rechazada',
    servidorId?: string,
    motivo?: string,
  ): Promise<void>;
}

export interface PuertoColaSyncRepo {
  encolar(
    tipo: string,
    datos: Record<string, unknown>,
    opIdExistente?: string,
  ): Promise<string>;
  obtenerPendientes(limite: number): Promise<OperacionPendiente[]>;
  marcarEnviando(opIds: string[]): Promise<void>;
  marcarOk(opIds: string[]): Promise<void>;
  marcarRechazada(opId: string, motivo: string): Promise<void>;
  marcarErrorReintentar(opIds: string[], error: string): Promise<void>;
}

export interface PuertoMetaRepo {
  obtener(clave: string): Promise<string | null>;
  guardar(clave: string, valor: string): Promise<void>;
}

/** Estado de las reseñas/aportes locales tras el push (OLA-4-B2). */
export interface PuertoContenidoSync {
  marcarResena(opId: string, estado: 'ok' | 'rechazada'): Promise<void>;
  marcarAporte(opId: string, estado: 'ok' | 'rechazada'): Promise<void>;
}

export interface DependenciasSync {
  clienteApi: PuertoClienteSync;
  poiRepo: PuertoPoiRepo;
  catalogoRepo: PuertoCatalogoRepo;
  colaSyncRepo: PuertoColaSyncRepo;
  metaRepo: PuertoMetaRepo;
  /** Caché v4 de fichas, servicios y actividades (OLA-4-B2). */
  fichaRepo?: PuertoFichaRepo;
  /** Caché de rutas (FRONT-06). Opcional para no romper pruebas antiguas. */
  rutaRepo?: PuertoRutaRepo;
  /** Estado de sync de itinerarios (FRONT-06). */
  itinerarioRepo?: PuertoItinerarioSync;
  /** Estado local de reseñas/aportes (OLA-4-B2). */
  contenidoRepo?: PuertoContenidoSync;
  /** Solo para pruebas: sustituye el retardo del backoff. */
  retrasar?: (ms: number) => Promise<void>;
}

export class SyncService {
  private promesaEnCurso: Promise<void> | null = null;

  constructor(private readonly deps: DependenciasSync) {}

  /** Sincroniza pull + push. Un solo sync a la vez (candado). */
  sincronizar(): Promise<void> {
    if (this.promesaEnCurso) {
      return this.promesaEnCurso;
    }
    this.promesaEnCurso = this.bucleConReintento().finally(() => {
      this.promesaEnCurso = null;
    });
    return this.promesaEnCurso;
  }

  /**
   * Encola una operación y dispara un sync en segundo plano. Devuelve el
   * `opId`; si el llamador ya generó uno (reseñas/aportes), se reutiliza para
   * que la fila local y la cola compartan la misma clave de idempotencia.
   */
  async encolar(
    tipo: string,
    datos: Record<string, unknown>,
    opIdExistente?: string,
  ): Promise<string> {
    const opId = await this.deps.colaSyncRepo.encolar(tipo, datos, opIdExistente);
    void this.sincronizar();
    return opId;
  }

  private async bucleConReintento(): Promise<void> {
    let intentos = 0;
    for (;;) {
      try {
        await this.pullCatalogo();
        await this.pushCola();
        await this.deps.metaRepo.guardar(CLAVE_META_ULTIMO_SYNC, new Date().toISOString());
        return;
      } catch (error) {
        if (!esErrorDeRed(error)) {
          throw error;
        }
        intentos += 1;
        const retraso = Math.min(RETARDO_INICIAL_MS * 2 ** (intentos - 1), RETARDO_MAXIMO_MS);
        await this.esperar(retraso);
      }
    }
  }

  private async esperar(ms: number): Promise<void> {
    if (this.deps.retrasar) {
      await this.deps.retrasar(ms);
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, ms));
  }

  private async pullCatalogo(): Promise<void> {
    await this.pullMunicipios();
    await this.pullCategorias();
    await this.pullPois();
    await this.pullOfertas();
    await this.pullRutas();
  }

  private async pullMunicipios(): Promise<void> {
    const municipios = await this.deps.clienteApi.get<MunicipioPublico[]>('/municipios');
    await this.deps.catalogoRepo.reemplazarMunicipios(municipios);
  }

  private async pullCategorias(): Promise<void> {
    const categorias = await this.deps.clienteApi.get<CategoriaPublica[]>('/categorias');
    await this.deps.catalogoRepo.reemplazarCategorias(categorias);
  }

  private async pullPois(): Promise<void> {
    const versionCache = await this.deps.metaRepo.obtener(
      CLAVE_META_VERSION_POIS_GENERADOR,
    );
    const requiereBackfill = versionCache !== VERSION_POIS_GENERADOR;
    const desde = requiereBackfill
      ? DESDE_BACKFILL_POIS
      : await this.deps.metaRepo.obtener(CLAVE_META_POIS);
    let pagina = 1;
    let maxActualizadoEn: number | null = null;

    for (;;) {
      const ruta = this.rutaPois(desde, pagina);
      const respuesta = await this.deps.clienteApi.get<RespuestaPaginada<PoiDelta>>(ruta);

      await this.deps.poiRepo.aplicarDeltas(respuesta.data);
      await this.deps.fichaRepo?.aplicarLugares(respuesta.data);
      for (const delta of respuesta.data) {
        const ms = Date.parse(delta.actualizadoEn);
        if (maxActualizadoEn === null || ms > maxActualizadoEn) {
          maxActualizadoEn = ms;
        }
      }

      const { page, total } = respuesta.meta;
      if (respuesta.data.length === 0 || page * LIMITE_PULL >= total) {
        break;
      }
      pagina += 1;
    }

    if (maxActualizadoEn !== null) {
      await this.deps.metaRepo.guardar(CLAVE_META_POIS, new Date(maxActualizadoEn).toISOString());
    }
    if (requiereBackfill) {
      await this.deps.metaRepo.guardar(
        CLAVE_META_VERSION_POIS_GENERADOR,
        VERSION_POIS_GENERADOR,
      );
    }
  }

  private rutaPois(desde: string | null, pagina: number): string {
    const partes: string[] = [];
    if (desde) {
      partes.push(`actualizadoDesde=${encodeURIComponent(desde)}`);
    }
    partes.push(`page=${pagina}`, `limit=${LIMITE_PULL}`);
    return `/pois?${partes.join('&')}`;
  }

  /**
   * Pull de servicios y actividades (E-49/E-50). El API no expone delta para
   * estas ofertas; se reemplaza la caché completa con tope de 10 páginas.
   * Queda como pendiente de backend un delta por `actualizado_en`.
   */
  private async pullOfertas(): Promise<void> {
    if (!this.deps.fichaRepo) {
      return;
    }
    await this.pullOfertasTipo<Servicio>('/servicios', (items) =>
      this.deps.fichaRepo?.reemplazarServicios(items),
    );
    await this.pullOfertasTipo<Actividad>('/actividades', (items) =>
      this.deps.fichaRepo?.reemplazarActividades(items),
    );
  }

  private async pullOfertasTipo<T>(
    ruta: string,
    reemplazar: (items: T[]) => Promise<void> | undefined,
  ): Promise<void> {
    const items: T[] = [];
    for (let pagina = 1; pagina <= MAX_PAGINAS_RUTAS; pagina += 1) {
      const respuesta = await this.deps.clienteApi.get<RespuestaPaginada<T>>(
        `${ruta}?page=${pagina}&limit=${LIMITE_PULL}`,
      );
      items.push(...respuesta.data);
      const { page, limit, total } = respuesta.meta;
      if (respuesta.data.length === 0 || page * limit >= total) {
        break;
      }
    }
    await reemplazar(items);
  }

  /**
   * Pull de rutas publicadas (E-15). Se reemplaza la caché completa; el tope de
   * 10 páginas evita un bucle si el API crece fuera de lo previsto.
   */
  private async pullRutas(): Promise<void> {
    if (!this.deps.rutaRepo) {
      return;
    }

    const rutas: Ruta[] = [];
    for (let pagina = 1; pagina <= MAX_PAGINAS_RUTAS; pagina += 1) {
      const respuesta = await this.deps.clienteApi.get<RespuestaPaginada<Ruta>>(
        `/rutas?page=${pagina}&limit=${LIMITE_RUTAS}`,
      );
      rutas.push(...respuesta.data);

      const { page, limit, total } = respuesta.meta;
      if (respuesta.data.length === 0 || page * limit >= total) {
        break;
      }
    }

    await this.deps.rutaRepo.reemplazarRutas(rutas);
  }

  private async pushCola(): Promise<void> {
    const pendientes = await this.deps.colaSyncRepo.obtenerPendientes(LIMITE_PUSH);
    if (pendientes.length === 0) {
      return;
    }

    await this.deps.colaSyncRepo.marcarEnviando(pendientes.map((p) => p.opId));

    const contenido = pendientes.filter((p) => esContenido(p.tipo));
    const sync = pendientes.filter((p) => !esContenido(p.tipo));

    if (sync.length > 0) {
      try {
        const operaciones: OperacionSync[] = sync.map((p) => ({
          opId: p.opId,
          tipo: p.tipo,
          datos: p.datos,
          ocurridoEn: new Date(p.ocurridoEn).toISOString(),
        }));
        const respuesta = await this.deps.clienteApi.post<RespuestaSync>('/sync', {
          operaciones,
        });
        await this.aplicarResultados(respuesta.resultados);
      } catch (error) {
        if (esErrorDeRed(error)) {
          await this.deps.colaSyncRepo.marcarErrorReintentar(
            sync.map((p) => p.opId),
            mensajeDeError(error),
          );
        }
        throw error;
      }
    }

    // Reseñas y aportes se envían a su endpoint REST con el `opId` del cliente;
    // el servidor los deduplica y un reintento no duplica contenido.
    for (const operacion of contenido) {
      try {
        await this.enviarContenido(operacion);
        await this.marcarContenidoOk(operacion);
        await this.deps.colaSyncRepo.marcarOk([operacion.opId]);
      } catch (error) {
        if (esDuplicado(error)) {
          await this.marcarContenidoOk(operacion);
          await this.deps.colaSyncRepo.marcarOk([operacion.opId]);
          continue;
        }
        if (esErrorDeRed(error)) {
          await this.deps.colaSyncRepo.marcarErrorReintentar(
            [operacion.opId],
            mensajeDeError(error),
          );
          throw error;
        }
        await this.deps.colaSyncRepo.marcarRechazada(
          operacion.opId,
          mensajeDeError(error),
        );
        await this.marcarContenidoRechazado(operacion);
      }
    }
  }

  private enviarContenido(operacion: OperacionPendiente): Promise<unknown> {
    const cuerpo = { ...operacion.datos, opId: operacion.opId };
    return this.deps.clienteApi.post(
      operacion.tipo === 'resena.crear' ? '/resenas' : '/aportes',
      cuerpo,
    );
  }

  private async marcarContenidoOk(operacion: OperacionPendiente): Promise<void> {
    if (operacion.tipo === 'resena.crear') {
      await this.deps.contenidoRepo?.marcarResena(operacion.opId, 'ok');
    } else {
      await this.deps.contenidoRepo?.marcarAporte(operacion.opId, 'ok');
    }
  }

  private async marcarContenidoRechazado(
    operacion: OperacionPendiente,
  ): Promise<void> {
    if (operacion.tipo === 'resena.crear') {
      await this.deps.contenidoRepo?.marcarResena(operacion.opId, 'rechazada');
    } else {
      await this.deps.contenidoRepo?.marcarAporte(operacion.opId, 'rechazada');
    }
  }

  private async aplicarResultados(resultados: ResultadoSync[]): Promise<void> {
    const ok: string[] = [];
    for (const resultado of resultados) {
      if (resultado.estado === 'ok' || resultado.estado === 'duplicada') {
        ok.push(resultado.opId);
        const servidorId =
          typeof resultado.resultado?.itinerarioId === 'string'
            ? resultado.resultado.itinerarioId
            : undefined;
        await this.aplicarEstadoItinerario(
          resultado.opId,
          'ok',
          servidorId,
        );
      } else {
        const motivo = resultado.motivo ?? 'RECHAZADA';
        await this.deps.colaSyncRepo.marcarRechazada(resultado.opId, motivo);
        await this.aplicarEstadoItinerario(
          resultado.opId,
          'rechazada',
          undefined,
          motivo,
        );
      }
    }
    if (ok.length > 0) {
      await this.deps.colaSyncRepo.marcarOk(ok);
    }
  }

  /**
   * Actualiza el itinerario local sin bloquear el push: un fallo de escritura
   * local no debe reenviar una operación que el servidor ya aceptó.
   */
  private async aplicarEstadoItinerario(
    opId: string,
    estado: 'ok' | 'rechazada',
    servidorId?: string,
    motivo?: string,
  ): Promise<void> {
    try {
      if (motivo === undefined) {
        await this.deps.itinerarioRepo?.aplicarResultadoSync(
          opId,
          estado,
          servidorId,
        );
      } else {
        await this.deps.itinerarioRepo?.aplicarResultadoSync(
          opId,
          estado,
          servidorId,
          motivo,
        );
      }
    } catch {
      // La cola ya quedó en su estado final; se corregirá en el próximo sync.
    }
  }
}

function mensajeDeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** Tipos de contenido que se envían por REST con `opId` (OLA-4-B2). */
function esContenido(tipo: string): boolean {
  return tipo === 'resena.crear' || tipo === 'aporte.crear';
}

function esDuplicado(error: unknown): boolean {
  return error instanceof ErrorApi && error.statusCode === 409;
}
