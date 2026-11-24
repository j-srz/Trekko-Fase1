/**
 * Fechas y horas (01 §4): `timestamptz` en UTC e ISO 8601 en JSON;
 * fechas de calendario `YYYY-MM-DD` y horas `HH:mm`.
 */

/** Serializa a ISO 8601 en UTC. */
export function aIso(fecha: Date): string {
  return fecha.toISOString();
}

/** Parsea ISO 8601; lanza TypeError si la fecha es inválida. */
export function desdeIso(iso: string): Date {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) {
    throw new TypeError(`Fecha ISO 8601 inválida: "${iso}"`);
  }
  return fecha;
}

/** Valida una fecha de calendario YYYY-MM-DD (también semánticamente). */
export function esFechaCalendario(valor: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    return false;
  }
  const [anho, mes, dia] = valor.split('-').map(Number);
  const fecha = new Date(Date.UTC(anho, mes - 1, dia));
  return (
    fecha.getUTCFullYear() === anho &&
    fecha.getUTCMonth() === mes - 1 &&
    fecha.getUTCDate() === dia
  );
}

/**
 * Valida una hora HH:mm de reloj de 24 h. El contrato de Horario admite
 * "24:00" exclusivamente como hora de CIERRE de medianoche.
 */
export function esHora(valor: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(valor) || valor === '24:00';
}
