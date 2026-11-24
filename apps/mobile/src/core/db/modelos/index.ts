import { Municipio } from './municipio';
import { Categoria } from './categoria';
import { Poi } from './poi';
import { Ruta } from './ruta';
import { RutaParada } from './ruta-parada';
import { Itinerario } from './itinerario';
import { ItinerarioParada } from './itinerario-parada';
import { ColaSync } from './cola-sync';
import { MetaSync } from './meta-sync';

export { Municipio, Categoria, Poi, Ruta, RutaParada, Itinerario, ItinerarioParada, ColaSync, MetaSync };
export type { EstadoColaSync } from './cola-sync';

/** Clases de modelo registradas en `Database` (para `database.get<T>()`). */
export const modelos = [
  Municipio,
  Categoria,
  Poi,
  Ruta,
  RutaParada,
  Itinerario,
  ItinerarioParada,
  ColaSync,
  MetaSync,
];
