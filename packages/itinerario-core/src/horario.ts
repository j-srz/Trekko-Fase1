import type { Horario, RangoHorario } from '@trekko/contracts';

/**
 * Horarios puros del generador (BACK-04 §5.1).
 *
 * Replica el contrato de `HorarioService` (BACK-03) pero sin `Intl` ni zonas
 * horarias: el generador recibe una fecha de calendario `YYYY-MM-DD` y una hora
 * local `HH:mm`, que es justo lo que trae la propuesta del contrato.
 */

export type DiaSemana = 'lun' | 'mar' | 'mie' | 'jue' | 'vie' | 'sab' | 'dom';

export const DIAS_SEMANA: readonly DiaSemana[] = [
  'dom',
  'lun',
  'mar',
  'mie',
  'jue',
  'vie',
  'sab',
];

const DIAS_ORDENADOS: readonly DiaSemana[] = [
  'lun',
  'mar',
  'mie',
  'jue',
  'vie',
  'sab',
  'dom',
];

/** Día de la semana de una fecha local `YYYY-MM-DD` (sin hora). */
export function diaSemanaDeFecha(fecha: string): DiaSemana {
  const [anho, mes, dia] = fecha.split('-').map(Number);
  const indice = new Date(Date.UTC(anho, mes - 1, dia)).getUTCDay();
  return DIAS_SEMANA[indice] ?? 'dom';
}

/** Suma un día a una fecha `YYYY-MM-DD`. */
export function fechaSiguiente(fecha: string): string {
  const [anho, mes, dia] = fecha.split('-').map(Number);
  return new Date(Date.UTC(anho, mes - 1, dia + 1))
    .toISOString()
    .slice(0, 10);
}

/** Minutos desde medianoche; `24:00` solo se admite como cierre. */
export function minutosDeHora(hora: string): number | null {
  if (hora === '24:00') {
    return 24 * 60;
  }
  const coincidencia = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hora);
  if (!coincidencia) {
    return null;
  }
  return Number(coincidencia[1]) * 60 + Number(coincidencia[2]);
}

/** Formatea minutos como `HH:mm` (sin desbordar el día a propósito). */
export function horaDeMinutos(minutos: number): string {
  const normalizados = ((Math.round(minutos) % 1440) + 1440) % 1440;
  const horas = Math.floor(normalizados / 60);
  const resto = normalizados % 60;
  return `${String(horas).padStart(2, '0')}:${String(resto).padStart(2, '0')}`;
}

function tieneExcepcion(horario: Horario, fecha: string): boolean {
  return (
    horario.excepciones !== undefined &&
    horario.excepciones !== null &&
    Object.prototype.hasOwnProperty.call(horario.excepciones, fecha)
  );
}

/** Intervalos aplicables a una fecha (excepción > día de la semana). */
export function intervalosDeFecha(
  horario: Horario,
  fecha: string,
): RangoHorario[] | undefined {
  if (tieneExcepcion(horario, fecha)) {
    return horario.excepciones?.[fecha];
  }
  return horario[diaSemanaDeFecha(fecha)];
}

/** `true` si el horario declaró al menos un día o una excepción. */
export function tieneHorarioConocido(
  horario: Horario | null | undefined,
): horario is Horario {
  if (!horario || typeof horario !== 'object' || Array.isArray(horario)) {
    return false;
  }
  const tieneDia = DIAS_ORDENADOS.some((dia) => Array.isArray(horario[dia]));
  const tieneExcepcion =
    horario.excepciones !== undefined &&
    horario.excepciones !== null &&
    Object.keys(horario.excepciones).length > 0;
  return tieneDia || tieneExcepcion;
}

interface IntervaloAbsoluto {
  abre: number;
  cierra: number;
}

function intervalosAbsolutos(
  intervalos: RangoHorario[] | undefined,
): IntervaloAbsoluto[] {
  if (!Array.isArray(intervalos)) {
    return [];
  }

  const resultado: IntervaloAbsoluto[] = [];
  for (const rango of intervalos) {
    if (!Array.isArray(rango) || rango.length !== 2) {
      continue;
    }
    const abre = minutosDeHora(rango[0]);
    const cierra = minutosDeHora(rango[1]);
    if (abre === null || cierra === null || cierra === abre) {
      continue;
    }
    resultado.push({ abre, cierra: cierra < abre ? cierra + 1440 : cierra });
  }
  return resultado;
}

/**
 * `true` si el POI abre en esa fecha (sin importar la hora). Un horario
 * desconocido (`{}`) devuelve `true`: no se puede afirmar que esté cerrado.
 */
export function abreEnFecha(horario: Horario, fecha: string): boolean {
  if (!tieneHorarioConocido(horario)) {
    return true;
  }
  return intervalosAbsolutos(intervalosDeFecha(horario, fecha)).length > 0;
}

/**
 * `true` si una visita de `duracionMin` puede empezar en `llegadaMin` y
 * terminar dentro del mismo intervalo abierto `[abre, cierra)`.
 * Horario desconocido → `true` (no se descarta al candidato).
 */
export function cabeVisita(
  horario: Horario,
  fecha: string,
  llegadaMin: number,
  duracionMin: number,
): boolean {
  if (!tieneHorarioConocido(horario)) {
    return true;
  }

  const intervalos = intervalosAbsolutos(intervalosDeFecha(horario, fecha));
  return intervalos.some(
    (intervalo) =>
      llegadaMin >= intervalo.abre &&
      llegadaMin < intervalo.cierra &&
      llegadaMin + duracionMin <= intervalo.cierra,
  );
}

/**
 * Días de la semana con algún intervalo abierto. Se usa para validar que una
 * ruta tenga al menos un día en que todas sus paradas abran (BACK-04 §6.5).
 */
export function diasAbiertos(horario: Horario): Set<DiaSemana> {
  const abiertos = new Set<DiaSemana>();
  if (!tieneHorarioConocido(horario)) {
    for (const dia of DIAS_ORDENADOS) {
      abiertos.add(dia);
    }
    return abiertos;
  }

  for (const dia of DIAS_ORDENADOS) {
    const intervalos = intervalosAbsolutos(horario[dia]);
    if (intervalos.length > 0) {
      abiertos.add(dia);
    }
  }
  return abiertos;
}

/** Días en que TODAS las paradas abren; vacío = no hay día compatible. */
export function diasCompatibles(
  horarios: readonly Horario[],
): Set<DiaSemana> {
  const compatibles = new Set<DiaSemana>(DIAS_ORDENADOS);
  for (const horario of horarios) {
    if (!tieneHorarioConocido(horario)) {
      continue;
    }
    const abiertos = diasAbiertos(horario);
    for (const dia of [...compatibles]) {
      if (!abiertos.has(dia)) {
        compatibles.delete(dia);
      }
    }
  }
  return compatibles;
}
