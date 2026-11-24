import { Injectable } from '@nestjs/common';
import type { Horario, RangoHorario } from '@trekko/contracts';

/**
 * Zona horaria del catálogo (decisión B0103-02). Aguascalientes usa la zona
 * centro de México (UTC−6, sin horario de verano desde 2022). El `Horario`
 * del contrato no lleva zona: se interpreta siempre en esta.
 */
export const ZONA_HORARIA_CATALOGO = 'America/Mexico_City';

type DiaSemana = 'lun' | 'mar' | 'mie' | 'jue' | 'vie' | 'sab' | 'dom';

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

/** Día de la semana de una fecha local `YYYY-MM-DD` (sin usar la hora). */
function diaDeFecha(fecha: string): DiaSemana {
  const [anho, mes, dia] = fecha.split('-').map(Number);
  const indice = new Date(Date.UTC(anho, mes - 1, dia)).getUTCDay();
  return DIAS_SEMANA[indice] ?? 'dom';
}

function fechaAnterior(fecha: string): string {
  const [anho, mes, dia] = fecha.split('-').map(Number);
  const anterior = new Date(Date.UTC(anho, mes - 1, dia - 1));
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
function esHorarioConocido(horario: Horario | null | undefined): horario is Horario {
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

/**
 * `true` si `minutos` cae en `[abre, cierra)` del mismo día. Un intervalo con
 * `cierra < abre` cubre solo su parte del día (la madrugada se evalúa con el
 * día anterior en `estaAbierto`). `cierra === abre` es un intervalo vacío.
 */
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

/** Parte de madrugada de un intervalo que cruza medianoche (`minutos + 1440`). */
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
 * Horario de atención de un POI (BACK-03 t2, CONTRATO_API_REST §4.2).
 *
 * - `null` = horario desconocido (`{}`, sin días ni excepciones).
 * - `excepciones[fecha]` tiene prioridad sobre el día de la semana y, si
 *   existe, reemplaza el día completo (decisión B0103-10).
 * - Intervalos `[abre, cierra)`, `24:00` como cierre y cruce de medianoche
 *   cuando `cierra < abre` (la madrugada pertenece al día anterior).
 */
@Injectable()
export class HorarioService {
  estaAbierto(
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

    // Una excepción para la fecha local manda sobre el día de la semana.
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
}
