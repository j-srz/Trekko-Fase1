/**
 * Servicio del catálogo (capa `features/catalogo/services`, 01 §2.2.5).
 *
 * Es la única vía por la que las pantallas de catálogo (FRONT-04) leen el
 * directorio offline, cachean la ficha y disparan la sincronización. La UI lee
 * primero de local: `observarPois` nunca espera red; `actualizarPoi` refresca
 * el detalle en segundo plano cuando hay conexión.
 */
import type { CategoriaPublica, MunicipioPublico, PoiDetalle } from '@trekko/contracts';

import { clienteApi } from '@/core/api';
import { CatalogoLocalRepo, MetaSyncRepo, PoiLocalRepo } from '@/core/db/repositorios';
import { CLAVE_META_ULTIMO_SYNC, syncService } from '@/core/sync';

import type { PoiVista } from '../types';

/** Puerto del repositorio local que usa este servicio. */
export interface PuertoPoiLocal {
  observarPoisActivos(oyente: (pois: PoiWatermelon[]) => void): () => void;
  obtenerPoi(id: string): Promise<PoiWatermelon | null>;
  guardarDetalle(detalle: PoiDetalle): Promise<void>;
}

type PoiWatermelon = import('@/core/db/modelos').Poi;

export interface PuertoCatalogoLocal {
  obtenerCategorias(): Promise<CategoriaPublica[]>;
  obtenerMunicipios(): Promise<MunicipioPublico[]>;
}

export interface PuertoMetaLocal {
  obtener(clave: string): Promise<string | null>;
}

export interface PuertoClienteCatalogo {
  get<T>(ruta: string): Promise<T>;
}

export interface DependenciasCatalogo {
  poiRepo: PuertoPoiLocal;
  catalogoRepo: PuertoCatalogoLocal;
  metaRepo: PuertoMetaLocal;
  cliente: PuertoClienteCatalogo;
  sincronizar: () => Promise<void>;
}

/** Lo que consumen los hooks: un doble puede sustituir a `CatalogoService`. */
export interface ServicioCatalogo {
  observarPois(oyente: (pois: PoiVista[]) => void): () => void;
  obtenerCategorias(): Promise<CategoriaPublica[]>;
  obtenerMunicipios(): Promise<MunicipioPublico[]>;
  obtenerPoi(id: string): Promise<PoiVista | null>;
  actualizarPoi(id: string): Promise<PoiVista | null>;
  sincronizar(): Promise<void>;
  obtenerUltimaSincronizacion(): Promise<string | null>;
}

export const RUTA_POI_DETALLE = '/pois';

export class CatalogoService implements ServicioCatalogo {
  constructor(private readonly deps: DependenciasCatalogo = dependenciasPorDefecto) {}

  /** Observa la caché local (emite de inmediato y en cada cambio relevante). */
  observarPois(oyente: (pois: PoiVista[]) => void): () => void {
    return this.deps.poiRepo.observarPoisActivos((pois) => {
      oyente(pois.map((poi) => this.aVista(poi)));
    });
  }

  async obtenerCategorias(): Promise<CategoriaPublica[]> {
    return this.deps.catalogoRepo.obtenerCategorias();
  }

  async obtenerMunicipios(): Promise<MunicipioPublico[]> {
    return this.deps.catalogoRepo.obtenerMunicipios();
  }

  async obtenerPoi(id: string): Promise<PoiVista | null> {
    const poi = await this.deps.poiRepo.obtenerPoi(id);
    return poi === null ? null : this.aVista(poi);
  }

  /**
   * Refresca `GET /pois/:id` y guarda el detalle en la caché local. Devuelve la
   * copia local actualizada (o `null` si el POI ya no está en el directorio).
   */
  async actualizarPoi(id: string): Promise<PoiVista | null> {
    const detalle = await this.deps.cliente.get<PoiDetalle>(
      `${RUTA_POI_DETALLE}/${encodeURIComponent(id)}`,
    );
    await this.deps.poiRepo.guardarDetalle(detalle);
    return this.obtenerPoi(id);
  }

  /** Dispara la sincronización pull + push (idempotente, con candado). */
  async sincronizar(): Promise<void> {
    await this.deps.sincronizar();
  }

  /** Marca del último sync correcto, para el banner sin conexión. */
  async obtenerUltimaSincronizacion(): Promise<string | null> {
    return this.deps.metaRepo.obtener(CLAVE_META_ULTIMO_SYNC);
  }

  private aVista(poi: PoiWatermelon): PoiVista {
    return {
      id: poi.id,
      nombre: poi.nombre,
      categoria: {
        id: poi.categoriaId,
        slug: poi.categoriaSlug,
        nombre: poi.categoriaNombre,
      },
      municipioId: poi.municipioId,
      destinoId: poi.destinoId ?? null,
      ubicacion: { lat: poi.ubicacionLat, lng: poi.ubicacionLng },
      costoPromedio: poi.costoPromedio,
      destacado: poi.destacado,
      esEjemplo: poi.esEjemplo ?? false,
      puntuacionVisible: poi.puntuacionVisible ?? null,
      numResenas: poi.numResenas,
      enlaces: poi.enlacesJson ?? {},
      descripcion: poi.descripcion ?? null,
      direccion: poi.direccion ?? null,
      horario: poi.horarioJson ?? null,
      contacto: poi.contactoJson ?? null,
      contactoOrigen: poi.contactoOrigen ?? null,
      fotos: poi.fotosJson ?? [],
      duracionVisitaMin: poi.duracionVisitaMin ?? null,
      puntoSeguro: poi.puntoSeguro ?? null,
      negocio: poi.negocioJson ?? null,
    };
  }
}

const dependenciasPorDefecto: DependenciasCatalogo = {
  poiRepo: new PoiLocalRepo(),
  catalogoRepo: new CatalogoLocalRepo(),
  metaRepo: new MetaSyncRepo(),
  cliente: clienteApi,
  sincronizar: () => syncService.sincronizar(),
};

export const catalogoService = new CatalogoService();
