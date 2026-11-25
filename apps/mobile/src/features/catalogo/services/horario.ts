/**
 * Horario de atención en el cliente (FRONT-04 tarea 3).
 *
 * Replica INTENCIONALMENTE la lógica de `HorarioService` del API (BACK-03,
 * CONTRATO_API_REST §4.2) para que la app pueda decir "Abierto ahora" sin red:
 * zona America/Mexico_City, intervalos [abre, cierra), `24:00`, cruce de
 * medianoche y excepciones por fecha local. Cualquier cambio de reglas debe
 * hacerse en ambos lados.
 */
import type { Horario, RangoHorario } from '@trekko/contracts';

export const ZONA_HORARIA_CATALOGO = 'America/Mexico_City';

export type DiaSemana = 'lun' | 'mar' | 'mie' | 'jue' | 'vie' | 'sab' | 'dom';

export type EstadoHorario = 'abierto' | 'cerrado' | 'desconocido';

/** Orden de presentación del horario semanal. */
export const ORDEN_DIAS: readonly DiaSemana[] = [
  'lun',
  'mar',
  'mie',
  'jue',
  'vie',
  'sab',
  'dom',
];

/** Índice de `Date#getUTCDay()` → clave del contrato. */
const DIAS_SEMANA: readonly DiaSemana[] = [
  'dom',
  'lun',
  'mar',
  'mie',
  'jue',
  'vie',
  'sab',
];

const FORMATOS = new Map<string, Intl.DateTimeFormat>();

function formateador(zona: string): Intl.DateTimeFormat {
  const existente = FORMATOS.get(zona);
  if (existente) {
    return existente;
  }

  const nuevo = new Intl.DateTimeFormat('en-CA', {
    timeZone: zona,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  FORMATOS.set(zona, nuevo);
  return nuevo;
}

function dosDigitos(valor: number): string {
  return String(valor).padStart(2, '0');
}

function diaDeFecha(fecha: string): DiaSemana {
  const [anho, mes, dia] = fecha.split('-').map(Number);
  const indice = new Date(Date.UTC(anho ?? 1970, (mes ?? 1) - 1, dia ?? 1)).getUTCDay();
  return DIAS_SEMANA[indice] ?? 'dom';
}

function fechaAnterior(fecha: string): string {
  const [anho, mes, dia] = fecha.split('-').map(Number);
  const anterior = new Date(Date.UTC(anho ?? 1970, (mes ?? 1) - 1, (dia ?? 1) - 1));
  return anterior.toISOString().slice(0, 10);
}

function minutosDeHora(hora: string): number | null {
  if (hora === '24:00') {
    return 24 * 60;
  }
  const coincidencia = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hora);
  if (!coincidencia) {
    return null;
  }
  return Number(coincidencia[1]) * 60 + Number(coincidencia[2]);
}

interface ContextoLocal {
  fecha: string;
  dia: DiaSemana;
  minutos: number;
}

function contextoLocal(fechaHora: Date, zona: string): ContextoLocal | null {
  if (!(fechaHora instanceof Date) || Number.isNaN(fechaHora.getTime())) {
    return null;
  }

  let partes: Intl.DateTimeFormatPart[];
  try {
    partes = formateador(zona).formatToParts(fechaHora);
  } catch {
    return null;
  }

  const valores: Record<string, string> = {};
  for (const parte of partes) {
    if (parte.type !== 'literal') {
      valores[parte.type] = parte.value;
    }
  }

  const anho = Number(valores.year);
  const mes = Number(valores.month);
  const dia = Number(valores.day);
  const hora = Number(valores.hour);
  const minuto = Number(valores.minute);

  if ([anho, mes, dia, hora, minuto].some((valor) => Number.isNaN(valor))) {
    return null;
  }

  const fecha = `${anho}-${dosDigitos(mes)}-${dosDigitos(dia)}`;
  return {
    fecha,
    dia: diaDeFecha(fecha),
    minutos: hora * 60 + minuto,
  };
}

/** `true` si el horario tiene al menos un día o una excepción declarados. */
export function esHorarioConocido(
  horario: Horario | null | undefined,
): horario is Horario {
  if (!horario || typeof horario !== 'object' || Array.isArray(horario)) {
    return false;
  }

  const tieneDia = DIAS_SEMANA.some((dia) => Array.isArray(horario[dia]));
  const tieneExcepcion =
    horario.excepciones !== undefined &&
    horario.excepciones !== null &&
    Object.keys(horario.excepciones).length > 0;

  return tieneDia || tieneExcepcion;
}

function tieneExcepcion(horario: Horario, fecha: string): boolean {
  return (
    horario.excepciones !== undefined &&
    horario.excepciones !== null &&
    Object.prototype.hasOwnProperty.call(horario.excepciones, fecha)
  );
}

function intervalosDe(
  horario: Horario,
  fecha: string,
  dia: DiaSemana,
): RangoHorario[] | undefined {
  if (tieneExcepcion(horario, fecha)) {
    return horario.excepciones?.[fecha];
  }
  return horario[dia];
}

/** `true` si `minutos` cae en `[abre, cierra)` del mismo día. */
function contiene(intervalos: RangoHorario[] | undefined, minutos: number): boolean {
  if (!Array.isArray(intervalos)) {
    return false;
  }

  for (const rango of intervalos) {
    if (!Array.isArray(rango) || rango.length !== 2) {
      continue;
    }

    const abre = minutosDeHora(rango[0]);
    const cierra = minutosDeHora(rango[1]);
    if (abre === null || cierra === null) {
      continue;
    }

    if (cierra > abre && minutos >= abre && minutos < cierra) {
      return true;
    }

    if (cierra < abre && minutos >= abre) {
      return true;
    }
  }

  return false;
}

/** Parte de madrugada de un intervalo que cruza medianoche. */
function contieneMadrugada(
  intervalos: RangoHorario[] | undefined,
  minutosAbsolutos: number,
): boolean {
  if (!Array.isArray(intervalos)) {
    return false;
  }

  for (const rango of intervalos) {
    if (!Array.isArray(rango) || rango.length !== 2) {
      continue;
    }

    const abre = minutosDeHora(rango[0]);
    const cierra = minutosDeHora(rango[1]);
    if (abre === null || cierra === null || cierra >= abre) {
      continue;
    }

    if (minutosAbsolutos >= abre && minutosAbsolutos < cierra + 24 * 60) {
      return true;
    }
  }

  return false;
}

/**
 * `true`/`false` si el POI está abierto/cerrado en `fechaHora`; `null` si el
 * horario es desconocido o la fecha es inválida.
 */
export function estaAbierto(
  horario: Horario | null | undefined,
  fechaHora: Date,
  zona: string = ZONA_HORARIA_CATALOGO,
): boolean | null {
  if (!esHorarioConocido(horario)) {
    return null;
  }

  const contexto = contextoLocal(fechaHora, zona);
  if (!contexto) {
    return null;
  }

  if (tieneExcepcion(horario, contexto.fecha)) {
    return contiene(horario.excepciones?.[contexto.fecha], contexto.minutos);
  }

  if (contiene(horario[contexto.dia], contexto.minutos)) {
    return true;
  }

  const ayer = fechaAnterior(contexto.fecha);
  const intervalosAyer = intervalosDe(horario, ayer, diaDeFecha(ayer));
  return contieneMadrugada(intervalosAyer, contexto.minutos + 24 * 60);
}

/** Estado listo para la UI: abierto, cerrado o sin horario conocido. */
export function estadoDeHorario(
  horario: Horario | null | undefined,
  fechaHora: Date = new Date(),
): EstadoHorario {
  const abierto = estaAbierto(horario, fechaHora);
  if (abierto === null) {
    return 'desconocido';
  }
  return abierto ? 'abierto' : 'cerrado';
}

/** Intervalos del día (sin excepciones); `undefined` = horario desconocido. */
export function rangosDelDia(
  horario: Horario | null | undefined,
  dia: DiaSemana,
): RangoHorario[] | null {
  if (!esHorarioConocido(horario)) {
    return null;
  }
  return horario[dia] ?? [];
}

/** Excepciones declaradas, ordenadas por fecha. */
export function excepcionesDe(
  horario: Horario | null | undefined,
): [string, RangoHorario[]][] {
  if (!horario?.excepciones) {
    return [];
  }
  return Object.entries(horario.excepciones).sort(([a], [b]) => a.localeCompare(b));
}
