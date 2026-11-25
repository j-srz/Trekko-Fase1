/**
 * Configuración del generador de itinerarios en la app (FRONT-06, D-05).
 *
 * Hasta que exista un endpoint de configuración, la app usa los MISMOS valores
 * por defecto que `@trekko/itinerario-core` (tarifa, velocidad, factor, pesos y
 * media global). No se duplican números aquí: la fuente es el paquete puro
 * compartido con el API, de modo que la paridad servidor/cliente sea verificable.
 */
import { CONFIG_ITINERARIO_POR_DEFECTO } from '@trekko/itinerario-core';

import type { ConfigItinerario } from '@trekko/itinerario-core';

/** Copia defensiva: ningún consumidor debe mutar la constante del paquete. */
export const CONFIG_ITINERARIO: ConfigItinerario = {
  ...CONFIG_ITINERARIO_POR_DEFECTO,
  pesos: { ...CONFIG_ITINERARIO_POR_DEFECTO.pesos },
};

/** Hora de inicio por defecto del contrato E-12 (la spec no la pide en el formulario). */
export const HORA_INICIO_POR_DEFECTO = '09:00';
