import type { ConfigItinerario, PoiCandidato, PreferenciasItinerario } from './tipos';

/**
 * Puntuación de un candidato (§3.9.2 paso 2):
 * `w_interes·1 + w_calificacion·(puntuación/5 o C/5) + w_costo·(1 − min(costo/presupuesto, 1))`.
 */
export function calcularPuntuacion(
  candidato: PoiCandidato,
  prefs: PreferenciasItinerario,
  config: ConfigItinerario,
): number {
  const coincideInteres =
    prefs.intereses.length === 0 ||
    prefs.intereses.includes(candidato.categoriaSlug);
  const interes = coincideInteres ? 1 : 0;

  const calificacion = candidato.puntuacionVisible ?? config.mediaGlobalC;
  const proporcionCosto =
    prefs.presupuestoMxn > 0
      ? Math.min(candidato.costo / prefs.presupuestoMxn, 1)
      : 1;

  return (
    config.pesos.interes * interes +
    config.pesos.calificacion * (calificacion / 5) +
    config.pesos.costo * (1 - proporcionCosto)
  );
}

/** Comparador determinista: mayor puntuación, luego id ascendente. */
export function compararPorPuntuacion(
  a: { id: string; puntuacion: number },
  b: { id: string; puntuacion: number },
): number {
  if (b.puntuacion !== a.puntuacion) {
    return b.puntuacion - a.puntuacion;
  }
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}
