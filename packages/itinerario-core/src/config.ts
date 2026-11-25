import type { ConfigItinerario, PesosItinerario } from './tipos';

/**
 * Valores por defecto de D-05 (BACK-04 §5.2).
 *
 * En el servidor llegan por `ConfigService` (`ITINERARIO_*`); la app móvil los
 * usa mientras no exista un endpoint de configuración (FRONT-06).
 */
export const PESOS_POR_DEFECTO: PesosItinerario = {
  interes: 0.4,
  calificacion: 0.4,
  costo: 0.2,
};

export const ITINERARIO_TARIFA_KM_POR_DEFECTO = 5;
export const ITINERARIO_VELOCIDAD_KMH_POR_DEFECTO = 40;
export const ITINERARIO_FACTOR_RUTA_POR_DEFECTO = 1.3;

/** Fallback de §5.2 cuando ningún candidato tiene puntuación visible. */
export const MEDIA_GLOBAL_C_POR_DEFECTO = 4;

export const CONFIG_ITINERARIO_POR_DEFECTO: ConfigItinerario = {
  tarifaKm: ITINERARIO_TARIFA_KM_POR_DEFECTO,
  velocidadKmh: ITINERARIO_VELOCIDAD_KMH_POR_DEFECTO,
  factorRuta: ITINERARIO_FACTOR_RUTA_POR_DEFECTO,
  pesos: { ...PESOS_POR_DEFECTO },
  mediaGlobalC: MEDIA_GLOBAL_C_POR_DEFECTO,
};
