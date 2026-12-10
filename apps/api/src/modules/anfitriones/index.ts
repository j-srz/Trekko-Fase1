/**
 * API pública del módulo anfitriones (01 §2.2 R1).
 * Otros módulos usan únicamente estos servicios y eventos; nunca
 * repositories, entities ni dto internos.
 */
export { AnfitrionesModule } from './anfitriones.module';
export { AnfitrionesService } from './services/anfitriones.service';
export { PrestadoresService } from './services/prestadores.service';
export { FichasService } from './services/fichas.service';
export {
  resolverContactoHeredado,
  type CampoContactoHeredado,
  type NivelContactoHeredado,
  type NivelesContactoHeredado,
  type OrigenContactoHeredado,
  type ResultadoContactoHeredado,
} from './services/contacto-heredado';
export {
  EVENTO_SUSCRIPCION_ACTIVADA,
  SuscripcionActivadaEvent,
} from './events/suscripcion-activada.event';
export {
  EVENTO_SUSCRIPCION_VENCIDA,
  SuscripcionVencidaEvent,
} from './events/suscripcion-vencida.event';
