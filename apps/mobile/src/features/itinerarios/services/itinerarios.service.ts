/**
 * Servicio de itinerarios (FRONT-06).
 *
 * Decide online/offline (E-12 o generador local), guarda SIEMPRE primero en
 * local y encola `itinerario.guardar` con un único `opId` (idempotencia).
 * La UI nunca toca la red ni WatermelonDB.
 */
import type {
  CategoriaPublica,
  ItinerarioPropuesta,
  MunicipioPublico,
  ParametrosItinerario,
} from '@trekko/contracts';

import { clienteApi } from '@/core/api';
import { esErrorDeRed } from '@/core/api/error-api';
import { CONFIG_ITINERARIO } from '@/core/config/itinerario';
import {
  CatalogoLocalRepo,
  ColaSyncRepo,
  ItinerarioLocalRepo,
  MetaSyncRepo,
  PoiLocalRepo,
} from '@/core/db/repositorios';
import type { NuevoItinerarioLocal } from '@/core/db/repositorios';
import { CLAVE_META_ULTIMO_SYNC, syncService } from '@/core/sync';

import { generarLocal, type PoiLocalCandidato } from './generador-local.service';
import type {
  EstadoSyncItinerario,
  ItinerarioVista,
  ResultadoGeneracion,
} from '../types';

/** Cliente HTTP mínimo (facilita las pruebas). */
export interface PuertoClienteItinerarios {
  get<T>(ruta: string): Promise<T>;
  post<T>(ruta: string, cuerpo?: unknown): Promise<T>;
}

export interface PuertoPoiLocalItinerarios {
  obtenerPoisActivos(): Promise<PoiLocalCandidato[]>;
}

export interface PuertoCatalogoItinerarios {
  obtenerCategorias(): Promise<CategoriaPublica[]>;
  obtenerMunicipios(): Promise<MunicipioPublico[]>;
}

/** Fila local tal como la entrega WatermelonDB (estado_sync es texto). */
export interface ItinerarioFila {
  id: string;
  titulo: string | null;
  propuestaJson: ItinerarioPropuesta;
  creadoEn: number;
  opId: string | null;
  servidorId: string | null;
  estadoSync: string | null;
  motivoRechazo: string | null;
}

export interface PuertoItinerarioLocal {
  observarTodos(oyente: (filas: ItinerarioFila[]) => void): () => void;
  obtenerTodos(): Promise<ItinerarioFila[]>;
  obtener(id: string): Promise<ItinerarioFila | null>;
  crear(itinerario: NuevoItinerarioLocal): Promise<void>;
  eliminar(id: string): Promise<void>;
}

export interface PuertoColaItinerarios {
  encolar(tipo: string, datos: Record<string, unknown>): Promise<string>;
  cancelar(opId: string): Promise<void>;
}

export interface PuertoMetaItinerarios {
  obtener(clave: string): Promise<string | null>;
}

export interface DependenciasItinerarios {
  cliente: PuertoClienteItinerarios;
  poiRepo: PuertoPoiLocalItinerarios;
  catalogoRepo: PuertoCatalogoItinerarios;
  itinerarioRepo: PuertoItinerarioLocal;
  colaRepo: PuertoColaItinerarios;
  metaRepo: PuertoMetaItinerarios;
  dispararSync: () => Promise<void>;
}

/** Contrato que consumen los hooks (sustituible por un doble en pruebas). */
export interface ServicioItinerarios {
  generar(
    parametros: ParametrosItinerario,
    conectado: boolean | null,
  ): Promise<ResultadoGeneracion>;
  guardar(
    propuesta: ItinerarioPropuesta,
    titulo: string | undefined,
    conectado: boolean | null,
  ): Promise<ItinerarioVista>;
  registrarLocal(datos: NuevoItinerarioLocal): Promise<ItinerarioVista>;
  observarItinerarios(oyente: (itinerarios: ItinerarioVista[]) => void): () => void;
  obtenerItinerario(id: string): Promise<ItinerarioVista | null>;
  eliminarItinerario(id: string, conectado: boolean | null): Promise<void>;
  obtenerMunicipios(): Promise<MunicipioPublico[]>;
  obtenerCategorias(): Promise<CategoriaPublica[]>;
  /** Coordenadas de la caché local para dibujar el trazo sin red. */
  coordenadasPois(
    ids: readonly string[],
  ): Promise<Record<string, { lat: number; lng: number }>>;
  sincronizar(): Promise<void>;
  ultimaSincronizacion(): Promise<string | null>;
}

export const RUTA_GENERAR = '/itinerarios/generar';

function estadoNormalizado(estado: string | null): EstadoSyncItinerario {
  if (estado === 'pendiente' || estado === 'rechazada') {
    return estado;
  }
  return 'ok';
}

function aVista(fila: ItinerarioFila): ItinerarioVista {
  return {
    id: fila.id,
    opId: fila.opId,
    servidorId: fila.servidorId,
    titulo: fila.titulo,
    propuesta: fila.propuestaJson,
    creadoEn: fila.creadoEn,
    estadoSync: estadoNormalizado(fila.estadoSync),
    motivoRechazo: fila.motivoRechazo,
  };
}

export class ItinerariosService implements ServicioItinerarios {
  constructor(
    private readonly deps: DependenciasItinerarios = dependenciasPorDefecto,
  ) {}

  /**
   * E-12 con red; si NetInfo dice «sin conexión» o el POST falla por red,
   * genera con el núcleo local (decisión F0606-13).
   */
  async generar(
    parametros: ParametrosItinerario,
    conectado: boolean | null,
  ): Promise<ResultadoGeneracion> {
    if (conectado !== false) {
      try {
        const propuesta = await this.deps.cliente.post<ItinerarioPropuesta>(
          RUTA_GENERAR,
          parametros,
        );
        return {
          propuesta: {
            ...propuesta,
            origen: propuesta.origen ?? 'servidor',
          },
          candidatos: 0,
          omitidos: 0,
        };
      } catch (error) {
        if (!esErrorDeRed(error)) {
          throw error;
        }
      }
    }
    return this.generarLocal(parametros);
  }

  /**
   * Guarda primero en local y encola `itinerario.guardar`. Con red dispara el
   * sync inmediato; sin red queda pendiente con el mismo `opId`.
   */
  async guardar(
    propuesta: ItinerarioPropuesta,
    titulo: string | undefined,
    conectado: boolean | null,
  ): Promise<ItinerarioVista> {
    const datos =
      titulo === undefined
        ? { propuesta }
        : { titulo, propuesta };
    const opId = await this.deps.colaRepo.encolar('itinerario.guardar', datos);

    try {
      const vista = await this.registrarLocal({
        id: opId,
        opId,
        servidorId: null,
        titulo: titulo ?? null,
        propuesta,
        creadoEn: Date.now(),
        estadoSync: 'pendiente',
        motivoRechazo: null,
      });
      if (conectado !== false) {
        this.dispararSync();
      }
      return vista;
    } catch (error) {
      await this.deps.colaRepo.cancelar(opId);
      throw error;
    }
  }

  /** Inserta en la caché local con el estado indicado (también lo usa E-19). */
  async registrarLocal(datos: NuevoItinerarioLocal): Promise<ItinerarioVista> {
    await this.deps.itinerarioRepo.crear(datos);
    return aVista({
      id: datos.id,
      titulo: datos.titulo,
      propuestaJson: datos.propuesta,
      creadoEn: datos.creadoEn,
      opId: datos.opId,
      servidorId: datos.servidorId,
      estadoSync: datos.estadoSync,
      motivoRechazo: datos.motivoRechazo,
    });
  }

  observarItinerarios(
    oyente: (itinerarios: ItinerarioVista[]) => void,
  ): () => void {
    return this.deps.itinerarioRepo.observarTodos((filas) => {
      oyente(filas.map(aVista));
    });
  }

  async obtenerItinerario(id: string): Promise<ItinerarioVista | null> {
    const fila = await this.deps.itinerarioRepo.obtener(id);
    return fila === null ? null : aVista(fila);
  }

  /**
   * Elimina en local y encola `itinerario.eliminar` si ya existe en el
   * servidor. Si aún no se sincronizó, cancela el `guardar` pendiente para que
   * no se cree después del borrado.
   */
  async eliminarItinerario(
    id: string,
    conectado: boolean | null,
  ): Promise<void> {
    const fila = await this.deps.itinerarioRepo.obtener(id);
    if (fila === null) {
      return;
    }

    if (fila.servidorId !== null) {
      await this.deps.colaRepo.encolar('itinerario.eliminar', {
        itinerarioId: fila.servidorId,
      });
      await this.deps.itinerarioRepo.eliminar(id);
      if (conectado !== false) {
        this.dispararSync();
      }
      return;
    }

    await this.deps.itinerarioRepo.eliminar(id);
    await this.deps.colaRepo.cancelar(fila.opId ?? id);
  }

  async obtenerMunicipios(): Promise<MunicipioPublico[]> {
    return this.deps.catalogoRepo.obtenerMunicipios();
  }

  async obtenerCategorias(): Promise<CategoriaPublica[]> {
    return this.deps.catalogoRepo.obtenerCategorias();
  }

  /**
   * Coordenadas locales de los POIs del itinerario. Solo lee WatermelonDB: el
   * detalle de un itinerario guardado se dibuja sin red (OLA-3-B3 móvil).
   */
  async coordenadasPois(
    ids: readonly string[],
  ): Promise<Record<string, { lat: number; lng: number }>> {
    if (ids.length === 0) {
      return {};
    }
    const buscados = new Set(ids);
    const pois = await this.deps.poiRepo.obtenerPoisActivos();
    const coordenadas: Record<string, { lat: number; lng: number }> = {};
    for (const poi of pois) {
      if (!buscados.has(poi.id)) {
        continue;
      }
      if (
        Number.isFinite(poi.ubicacionLat) &&
        Number.isFinite(poi.ubicacionLng)
      ) {
        coordenadas[poi.id] = {
          lat: poi.ubicacionLat,
          lng: poi.ubicacionLng,
        };
      }
    }
    return coordenadas;
  }

  async sincronizar(): Promise<void> {
    await this.deps.dispararSync();
  }

  async ultimaSincronizacion(): Promise<string | null> {
    return this.deps.metaRepo.obtener(CLAVE_META_ULTIMO_SYNC);
  }

  private async generarLocal(
    parametros: ParametrosItinerario,
  ): Promise<ResultadoGeneracion> {
    const [pois, categorias, datosActualizadosA] = await Promise.all([
      this.deps.poiRepo.obtenerPoisActivos(),
      this.deps.catalogoRepo.obtenerCategorias(),
      this.deps.metaRepo.obtener(CLAVE_META_ULTIMO_SYNC),
    ]);

    const salida = generarLocal({
      parametros,
      pois,
      categorias,
      datosActualizadosA,
      config: CONFIG_ITINERARIO,
    });

    return {
      propuesta: salida.propuesta,
      candidatos: salida.candidatos,
      omitidos: salida.omitidos,
    };
  }

  private dispararSync(): void {
    void this.deps.dispararSync().catch(() => undefined);
  }
}

const dependenciasPorDefecto: DependenciasItinerarios = {
  cliente: clienteApi,
  poiRepo: new PoiLocalRepo(),
  catalogoRepo: new CatalogoLocalRepo(),
  itinerarioRepo: new ItinerarioLocalRepo(),
  colaRepo: new ColaSyncRepo(),
  metaRepo: new MetaSyncRepo(),
  dispararSync: () => syncService.sincronizar(),
};

export const itinerariosService = new ItinerariosService();
