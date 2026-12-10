/**
 * Validación local del formulario de itinerarios (FRONT-06 tarea 1). Se aplica
 * antes de llamar al API o al generador local; los mensajes salen de i18n.
 */
import type { ParametrosItinerario } from '@trekko/contracts';

import { t } from '@/core/i18n/es';
import { HORA_INICIO_POR_DEFECTO } from '@/core/config/itinerario';

import type { ErroresFormulario, ValoresFormulario } from './types';

export const VALORES_INICIALES: ValoresFormulario = {
  municipioId: null,
  fecha: '',
  duracionHoras: '4',
  presupuestoMxn: '1000',
  intereses: [],
  ambiente: 'combinado',
  medioTransporte: 'auto',
  incluirHospedaje: false,
  permitirDividirDias: false,
};

/** Fecha de hoy en el calendario local del dispositivo (`YYYY-MM-DD`). */
export function fechaLocalHoy(ahora: Date = new Date()): string {
  const anio = ahora.getFullYear();
  const mes = String(ahora.getMonth() + 1).padStart(2, '0');
  const dia = String(ahora.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

/** Valida formato y existencia real de una fecha `YYYY-MM-DD`. */
export function esFechaCalendario(fecha: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    return false;
  }
  const instante = new Date(`${fecha}T00:00:00Z`);
  if (Number.isNaN(instante.getTime())) {
    return false;
  }
  return instante.toISOString().slice(0, 10) === fecha;
}

/** Convierte un texto de entrada en número (coma decimal incluida). */
export function parsearNumero(texto: string): number | null {
  const limpio = texto.trim().replace(',', '.');
  if (limpio.length === 0) {
    return null;
  }
  const valor = Number(limpio);
  return Number.isFinite(valor) ? valor : null;
}

export function validarFormulario(
  valores: ValoresFormulario,
  hoy: string = fechaLocalHoy(),
): ErroresFormulario {
  const errores: ErroresFormulario = {};

  if (valores.municipioId === null) {
    errores.municipioId = t('itinerarios.validacion.municipio');
  }

  const fecha = valores.fecha.trim();
  if (fecha.length === 0) {
    errores.fecha = t('itinerarios.validacion.fechaRequerida');
  } else if (!esFechaCalendario(fecha)) {
    errores.fecha = t('itinerarios.validacion.fechaInvalida');
  } else if (fecha < hoy) {
    errores.fecha = t('itinerarios.validacion.fechaPasada');
  }

  const duracion = parsearNumero(valores.duracionHoras);
  if (duracion === null || !Number.isInteger(duracion) || duracion < 1 || duracion > 14) {
    errores.duracionHoras = t('itinerarios.validacion.duracion');
  }

  const presupuesto = parsearNumero(valores.presupuestoMxn);
  if (presupuesto === null || presupuesto <= 0) {
    errores.presupuestoMxn = t('itinerarios.validacion.presupuesto');
  }

  return errores;
}

/** Construye el payload de E-12 a partir de un formulario ya validado. */
export function construirParametros(
  valores: ValoresFormulario,
): ParametrosItinerario {
  const municipioId = valores.municipioId;
  const duracion = parsearNumero(valores.duracionHoras);
  const presupuesto = parsearNumero(valores.presupuestoMxn);

  if (municipioId === null || duracion === null || presupuesto === null) {
    throw new Error('Formulario de itinerario incompleto.');
  }

  return {
    municipioId,
    fecha: valores.fecha.trim(),
    duracionHoras: duracion,
    presupuestoMxn: presupuesto,
    intereses: valores.intereses.filter((slug) => slug.length > 0),
    ambiente: valores.ambiente,
    medioTransporte: valores.medioTransporte,
    incluirHospedaje: valores.incluirHospedaje,
    permitirDividirDias: valores.permitirDividirDias,
    horaInicio: HORA_INICIO_POR_DEFECTO,
  };
}
