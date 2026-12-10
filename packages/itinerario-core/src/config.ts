import type { ConfigItinerario, PesosItinerario } from './tipos';

/**
 * Valores por defecto (BACK-04 §5.2 + OLA-3-B3).
 *
 * En el servidor llegan por `config_generador` (con respaldo en `ConfigService`
 * y en esta constante); la app móvil los usa mientras no exista un endpoint de
 * configuración (FRONT-06).
 *
 * `factorRuta` se conserva como alias legacy y GANA cuando está presente, para
 * no cambiar la paridad ni los tests que pasan `factorRuta: 1`. El API de Ola 3
 * no lo fija y deja actuar a `factorSinuosidad` (1.35 en `config_generador`).
 * `bufferParadaMin` y `factorDuracionRuteo` valen 0/1 por defecto para que el
 * generador local anterior siga dando las mismas cifras.
 */
export const PESOS_POR_DEFECTO: PesosItinerario = {
  interes: 0.4,
  calificacion: 0.4,
  costo: 0.2,
};

export const ITINERARIO_TARIFA_KM_POR_DEFECTO = 5;
export const ITINERARIO_VELOCIDAD_KMH_POR_DEFECTO = 40;
export const ITINERARIO_FACTOR_RUTA_POR_DEFECTO = 1.3;
export const ITINERARIO_FACTOR_SINUOSIDAD_POR_DEFECTO = 1.35;
export const ITINERARIO_FACTOR_DURACION_RUTEO_POR_DEFECTO = 1;
export const ITINERARIO_BUFFER_PARADA_MIN_POR_DEFECTO = 0;

/** Fallback de §5.2 cuando ningún candidato tiene puntuación visible. */
export const MEDIA_GLOBAL_C_POR_DEFECTO = 4;

export const CONFIG_ITINERARIO_POR_DEFECTO: ConfigItinerario = {
  tarifaKm: ITINERARIO_TARIFA_KM_POR_DEFECTO,
  velocidadKmh: ITINERARIO_VELOCIDAD_KMH_POR_DEFECTO,
  factorRuta: ITINERARIO_FACTOR_RUTA_POR_DEFECTO,
  factorSinuosidad: ITINERARIO_FACTOR_SINUOSIDAD_POR_DEFECTO,
  factorDuracionRuteo: ITINERARIO_FACTOR_DURACION_RUTEO_POR_DEFECTO,
  bufferParadaMin: ITINERARIO_BUFFER_PARADA_MIN_POR_DEFECTO,
  pesos: { ...PESOS_POR_DEFECTO },
  mediaGlobalC: MEDIA_GLOBAL_C_POR_DEFECTO,
};
