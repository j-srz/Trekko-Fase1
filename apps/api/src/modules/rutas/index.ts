/**
 * API pública del módulo rutas (01 §2.2 R1).
 * Otros módulos usan únicamente estos servicios, los handlers de sync y los
 * eventos; nunca repositories, entities ni dto internos.
 */
export { RutasModule } from './rutas.module';
export { RutasService, type RutaDerivada } from './services/rutas.service';
export { ItinerariosService } from './services/itinerarios.service';
export {
  ItinerarioSyncHandler,
  type DatosItinerarioEliminarSync,
  type DatosItinerarioGuardarSync,
} from './sync/itinerario.sync-handler';
export {
  EVENTO_RUTA_PUBLICADA,
  RutaPublicadaEvent,
} from './events/ruta-publicada.event';
export {
  EVENTO_RUTA_USADA,
  RutaUsadaEvent,
} from './events/ruta-usada.event';
