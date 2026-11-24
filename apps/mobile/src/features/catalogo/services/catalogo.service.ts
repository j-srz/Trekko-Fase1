/**
 * Servicio del catálogo (capa `features/catalogo/services`, 01 §2.2.5).
 *
 * Es la única vía por la que las pantallas de catálogo (FRONT-04) leerán el
 * directorio offline y dispararán la sincronización. La UI lee primero de
 * local: `obtenerPois()` nunca espera red.
 */
import { PoiLocalRepo } from '@/core/db/repositorios';
import { syncService } from '@/core/sync';

import type { Poi } from '@/core/db/modelos';

export class CatalogoService {
  private readonly poiRepo = new PoiLocalRepo();

  /** POIs activos desde la caché local (offline-first). */
  async obtenerPois(): Promise<Poi[]> {
    return this.poiRepo.obtenerPoisActivos();
  }

  /** POI individual desde la caché local. */
  async obtenerPoi(id: string): Promise<Poi | null> {
    return this.poiRepo.obtenerPoi(id);
  }

  /** Dispara la sincronización pull + push (idempotente, con candado). */
  async sincronizar(): Promise<void> {
    await syncService.sincronizar();
  }
}

export const catalogoService = new CatalogoService();
