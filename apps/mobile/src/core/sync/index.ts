/**
 * Motor de sync por defecto (FRONT-02 tarea 7), cableado al cliente y a los
 * repositorios reales. El disparo "arranque con sesión" y "recuperó señal" se
 * cablea desde el layout raíz en FRONT-03.
 */
import { clienteApi } from '@/core/api';
import {
  CatalogoLocalRepo,
  ColaSyncRepo,
  ContenidoLocalRepo,
  FichaLocalRepo,
  ItinerarioLocalRepo,
  MetaSyncRepo,
  PoiLocalRepo,
  RutaLocalRepo,
} from '@/core/db/repositorios';

import { SyncService } from './sync.service';

export const syncService = new SyncService({
  clienteApi,
  poiRepo: new PoiLocalRepo(),
  catalogoRepo: new CatalogoLocalRepo(),
  colaSyncRepo: new ColaSyncRepo(),
  metaRepo: new MetaSyncRepo(),
  fichaRepo: new FichaLocalRepo(),
  rutaRepo: new RutaLocalRepo(),
  itinerarioRepo: new ItinerarioLocalRepo(),
  contenidoRepo: new ContenidoLocalRepo(),
});

export { SyncService } from './sync.service';
export { CLAVE_META_POIS, CLAVE_META_ULTIMO_SYNC } from './sync.service';
export type { DependenciasSync } from './sync.service';
