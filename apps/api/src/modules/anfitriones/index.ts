/**
 * API pública del módulo anfitriones (01 §2.2 R1).
 * Otros módulos usan únicamente estos servicios y eventos; nunca
 * repositories, entities ni dto internos.
 */
export { AnfitrionesService } from './services/anfitriones.service';
export {
  EVENTO_SUSCRIPCION_ACTIVADA,
  SuscripcionActivadaEvent,
} from './events/suscripcion-activada.event';
export {
  EVENTO_SUSCRIPCION_VENCIDA,
  SuscripcionVencidaEvent,
} from './events/suscripcion-vencida.event';
