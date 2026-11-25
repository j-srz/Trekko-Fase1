/**
 * Formato de textos del catálogo (FRONT-04). Todo lo visible sale de
 * `core/i18n/es.ts`; aquí solo se combinan valores y etiquetas.
 */
import type { RangoHorario } from '@trekko/contracts';

import { t, type ClaveCadena } from '@/core/i18n/es';

import type { DiaSemana, EstadoHorario } from './services/horario';
import type { PoiVista } from './types';

const CLAVES_DIA: Record<DiaSemana, ClaveCadena> = {
  lun: 'catalogo.dias.lun',
  mar: 'catalogo.dias.mar',
  mie: 'catalogo.dias.mie',
  jue: 'catalogo.dias.jue',
  vie: 'catalogo.dias.vie',
  sab: 'catalogo.dias.sab',
  dom: 'catalogo.dias.dom',
};

export function etiquetaEstado(estado: EstadoHorario): string {
  switch (estado) {
    case 'abierto':
      return t('catalogo.estado.abierto');
    case 'cerrado':
      return t('catalogo.estado.cerrado');
    default:
      return t('catalogo.estado.desconocido');
  }
}

export function formatearCosto(monto: number): string {
  if (!Number.isFinite(monto) || monto <= 0) {
    return t('catalogo.sinCosto');
  }
  const valor = Number.isInteger(monto) ? String(monto) : monto.toFixed(2);
  return `${valor} ${t('catalogo.pesos')}`;
}

function formatearNumero(valor: number): string {
  return Number.isInteger(valor) ? String(valor) : valor.toFixed(1);
}

/** Puntuación visible SIEMPRE acompañada del número de reseñas. */
export function textoResenas(
  puntuacion: number | null,
  numResenas: number,
): string {
  if (numResenas <= 0) {
    return t('catalogo.sinResenas');
  }

  const conteo =
    numResenas === 1 ? t('catalogo.unaResena') : `${numResenas} ${t('catalogo.resenas')}`;

  if (puntuacion === null) {
    return conteo;
  }

  return `${formatearNumero(puntuacion)} ${t('catalogo.deCinco')} · ${conteo}`;
}

/** Etiqueta completa de la tarjeta: un solo elemento accesible y sin color. */
export function etiquetaAccesibleTarjeta(poi: PoiVista, estado: EstadoHorario): string {
  const partes = [poi.nombre, poi.categoria.nombre];
  if (poi.destacado) {
    partes.push(t('catalogo.destacado'));
  }
  partes.push(etiquetaEstado(estado), formatearCosto(poi.costoPromedio));
  return partes.join(', ');
}

/**
 * Fecha del último sync en formato corto local. `null` si no hay marca; un ISO
 * inválido también devuelve `null` (la UI muestra "aún no sincronizado").
 */
export function formatearFechaSincronizacion(iso: string | null): string | null {
  if (iso === null) {
    return null;
  }
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) {
    return null;
  }

  try {
    return new Intl.DateTimeFormat('es-MX', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(fecha);
  } catch {
    return `${iso.slice(0, 10)} ${iso.slice(11, 16)}`.trim();
  }
}

export function textoRangos(rangos: RangoHorario[] | null): string {
  if (rangos === null) {
    return t('catalogo.horarioNoDisponible');
  }
  if (rangos.length === 0) {
    return t('catalogo.cerrado');
  }
  if (rangos.length === 1 && rangos[0]?.[0] === '00:00' && rangos[0]?.[1] === '24:00') {
    return t('catalogo.todoElDia');
  }
  return rangos.map(([abre, cierra]) => `${abre}–${cierra}`).join(', ');
}

export function etiquetaDia(dia: DiaSemana): string {
  return t(CLAVES_DIA[dia]);
}

/** Fecha `YYYY-MM-DD` legible (excepciones de horario). */
export function formatearFechaCorta(fecha: string): string {
  const instante = new Date(`${fecha}T00:00:00Z`);
  if (Number.isNaN(instante.getTime())) {
    return fecha;
  }
  try {
    return new Intl.DateTimeFormat('es-MX', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(instante);
  } catch {
    return fecha;
  }
}

export function textoDuracion(minutos: number): string {
  return `${minutos} ${t('catalogo.minutos')}`;
}
