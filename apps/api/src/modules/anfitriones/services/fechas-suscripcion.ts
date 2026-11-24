/** Zona de referencia para fechas de calendario de suscripciones. */
export const ZONA_HORARIA_ANFITRIONES = 'America/Mexico_City';

/**
 * Fecha de hoy (`YYYY-MM-DD`) en la zona de Aguascalientes. Se usa en lugar de
 * `CURRENT_DATE` para que el corte diario no dependa de la zona del servidor
 * de PostgreSQL (UTC). Decisión B0105-06.
 */
export function fechaHoy(
  zona: string = ZONA_HORARIA_ANFITRIONES,
  ahora: Date = new Date(),
): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: zona,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(ahora);
}
