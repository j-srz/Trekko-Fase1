/**
 * API pública de `@trekko/itinerario-core` (BACK-04).
 * Lógica pura compartida por el API y la app móvil; sin I/O ni dependencias
 * de Node, Nest, React o Expo.
 */
export { generarItinerario } from './generar-itinerario';
export {
  CONFIG_ITINERARIO_POR_DEFECTO,
  ITINERARIO_BUFFER_PARADA_MIN_POR_DEFECTO,
  ITINERARIO_FACTOR_DURACION_RUTEO_POR_DEFECTO,
  ITINERARIO_FACTOR_RUTA_POR_DEFECTO,
  ITINERARIO_FACTOR_SINUOSIDAD_POR_DEFECTO,
  ITINERARIO_TARIFA_KM_POR_DEFECTO,
  ITINERARIO_VELOCIDAD_KMH_POR_DEFECTO,
  MEDIA_GLOBAL_C_POR_DEFECTO,
  PESOS_POR_DEFECTO,
} from './config';
export { haversineKm, haversineMetros, RADIO_TIERRA_M } from './distancia';
export type { PuntoGeografico } from './distancia';
export {
  abreEnFecha,
  cabeVisita,
  diaSemanaDeFecha,
  diasAbiertos,
  diasCompatibles,
  DIAS_SEMANA,
  fechaSiguiente,
  horaDeMinutos,
  intervalosDeFecha,
  minutosDeHora,
  tieneHorarioConocido,
} from './horario';
export type { DiaSemana } from './horario';
export { calcularPuntuacion, compararPorPuntuacion } from './puntuacion';
export type {
  ConfigItinerario,
  EntradaGenerador,
  ItinerarioPropuestaNucleo,
  ModoTramo,
  ObtenerTramo,
  ParametrosGenerados,
  PesosItinerario,
  PoiCandidato,
  PreferenciasItinerario,
  TramoRuteo,
} from './tipos';
